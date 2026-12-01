import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createMediaEngines, normalizeMedia, ensureMediaProviders, SHOP_REF } from './media-engines.js';
import { readConfigYaml } from './config-yaml.js';

const SHOP = 'sk-shop-0123456789abcdefXYZW';
const ROUTER = 'sk-9router-0123456789abcdef';
const SHOP_API = 'https://api.2anhaieducation.pro.vn/v1';

function setup(t, { fetchImpl, env = `SHOP_2ANH_API_KEY=${SHOP}\n` } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'zd-media-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'zalo'));
  const envFile = join(dir, '.env');
  const configFile = join(dir, 'config.yaml');
  writeFileSync(envFile, env);
  writeFileSync(configFile, `model:\n  default: hermes\n  base_url: http://127.0.0.1:20128/v1\n  api_key: ${ROUTER}\n`);
  return { dir, configFile, media: createMediaEngines({ hermesHome: dir, configFile, envFile, fetchImpl }) };
}

test('chuẩn hoá: đủ 3 nguồn theo thứ tự đã lưu, model lạ bị chặn khi lưu, không còn mục video', () => {
  const s = normalizeMedia({ image: { engines: [{ id: 'codex', enabled: false }, { id: '9router', model: 'cx/gpt-image' }] }, video: { model: 'veo-3.1', seconds: 7 } });
  assert.deepEqual(s.image.engines.map((e) => [e.id, e.enabled, e.model]), [['codex', false, 'gpt-image-2-medium'], ['9router', true, 'cx/gpt-image'], ['2anh', true, 'eco-gpt-image-2']]);
  assert.deepEqual(Object.keys(s), ['image'], 'video cũ bị bỏ');
  assert.throws(() => normalizeMedia({ image: { engines: [{ id: '9router', model: 'a b"c' }] } }, { strict: true }), (e) => e.statusCode === 400);
});

test('cài đặt cũ có nguồn stali → 2anh ở đúng vị trí, giữ bật/tắt, model về mặc định', () => {
  const s = normalizeMedia({ image: { engines: [{ id: '9router', enabled: true, model: 'x' }, { id: 'stali', enabled: false, model: 'req/gpt-image-2' }] } });
  assert.deepEqual(s.image.engines.map((e) => [e.id, e.enabled, e.model]), [['9router', true, 'x'], ['2anh', false, 'eco-gpt-image-2'], ['codex', true, 'gpt-image-2-medium']]);
  const dup = normalizeMedia({ image: { engines: [{ id: 'stali' }, { id: '2anh', model: 'khac' }] } });
  assert.equal(dup.image.engines.filter((e) => e.id === '2anh').length, 1);
  assert.doesNotThrow(() => normalizeMedia({ image: { engines: [{ id: 'stali' }] } }, { strict: true }));
});

test('ensureMediaProviders: chỉ đặt image_gen.provider 2anh, không tạo video_gen', (t) => {
  const { configFile } = setup(t);
  assert.equal(ensureMediaProviders(configFile), true);
  const c = readConfigYaml(configFile);
  assert.equal(c.image_gen.provider, '2anh');
  assert.equal(c.video_gen, undefined);
  assert.equal(ensureMediaProviders(configFile), false, 'đã đúng thì không đổi');
});

test('xem + lưu: ghi media-engines.json, chọn bộ điều phối ảnh 2anh trong config.yaml (một lần)', (t) => {
  const { dir, configFile, media } = setup(t, { env: `SHOP_2ANH_API_KEY=${SHOP}\nZALO_STUDIO_IMAGE_MODEL=ag/gemini-3-pro-image\n` });
  const v = media.view();
  assert.equal(v.settings.image.engines.find((e) => e.id === '9router').model, 'ag/gemini-3-pro-image', 'chưa lưu: theo model ảnh của Studio');
  assert.deepEqual(v.ready, { '2anh': true, '9router': true, codex: false });
  assert.equal(v.refLink, SHOP_REF);
  assert.equal(v.videoModels, undefined);
  assert.deepEqual(v.active, { image: false });
  assert.ok(!JSON.stringify(v).includes(SHOP) && !JSON.stringify(v).includes(ROUTER), 'không lộ khoá');
  const order = { image: { engines: [{ id: '9router', model: 'cx/gpt-image' }, { id: '2anh' }, { id: 'codex', enabled: false }] } };
  assert.equal(media.save(order).changedProviders, true);
  assert.equal(media.save(order).changedProviders, false, 'đã đúng thì không đổi config');
  const saved = JSON.parse(readFileSync(join(dir, 'zalo', 'media-engines.json'), 'utf8'));
  assert.deepEqual(saved.image.engines.map((e) => e.id), ['9router', '2anh', 'codex']);
  assert.equal(saved.video, undefined);
  assert.equal(readConfigYaml(configFile).image_gen.provider, '2anh');
  assert.equal(readConfigYaml(configFile).video_gen, undefined);
  writeFileSync(join(dir, 'zalo', 'media-status.json'), JSON.stringify({ codex: true }));
  assert.equal(media.view().ready.codex, true, 'plugin báo máy có ChatGPT');
});

test('thử nguồn: chỉ đọc danh sách model (không vẽ); báo khoá sai/hết tiền; codex theo trạng thái plugin; không thử video', async (t) => {
  const seen = [];
  const { media } = setup(t, { fetchImpl: async (url, init) => {
    seen.push([url, init.method || 'GET', init.headers?.Authorization]);
    if (url.startsWith(SHOP_API)) return { ok: true, status: 200, json: async () => ({ data: [{ id: 'eco-gpt-image-2' }, { id: 'claude-fable-5' }] }) };
    return { ok: false, status: 401, json: async () => ({}) };
  } });
  const r = await media.test('image', '2anh');
  assert.equal(r.ok, true);
  assert.match(r.detail, /có model eco-gpt-image-2/);
  assert.deepEqual(seen[0], [`${SHOP_API}/models`, 'GET', `Bearer ${SHOP}`]);
  await assert.rejects(media.test('video'), (e) => e.statusCode === 400);
  assert.deepEqual(await media.models('2anh'), ['eco-gpt-image-2']);
  const bad = await media.test('image', '9router');
  assert.deepEqual([bad.ok, bad.detail], [false, 'Khoá sai hoặc đã bị thu hồi.']);
  assert.equal(seen.at(-1)[2], `Bearer ${ROUTER}`, '9router dùng khoá cổng AI chính');
  assert.equal((await media.test('image', 'codex')).ok, false);
  assert.ok(seen.every(([, m]) => m === 'GET'), 'Thử không vẽ');
});

test('vẽ thử: một ảnh thật, trả ảnh để xem; thiếu khoá 2Anh AI báo rõ; ChatGPT không vẽ thử từ dashboard', async (t) => {
  const { media } = setup(t, { fetchImpl: async (url, init) => {
    assert.equal(url, `${SHOP_API}/images/generations`);
    assert.equal(JSON.parse(init.body).model, 'eco-gpt-image-2');
    return { ok: true, status: 200, json: async () => ({ data: [{ b64_json: 'iVBORw0KGgo=' }] }) };
  } });
  const r = await media.draw('2anh');
  assert.equal(r.ok, true);
  assert.equal(r.image, 'data:image/png;base64,iVBORw0KGgo=');
  await assert.rejects(media.draw('codex'), (e) => e.statusCode === 400);
  const empty = setup(t, { env: '' }).media;
  await assert.rejects(empty.draw('2anh'), /Chưa đặt khoá 2Anh AI/);
});
