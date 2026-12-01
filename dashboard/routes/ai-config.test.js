import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createAgentConfig } from '../lib/agent-config.js';
import { createAiKeys } from '../lib/ai-keys.js';
import { createAiModels } from '../lib/ai-models.js';
import { createMediaEngines } from '../lib/media-engines.js';
import { loginAs, makeDeps, startApp } from '../test-helpers.js';

const SECRET = 'core-abcdefghijklmnop9876';

function withAi(t) {
  const deps = makeDeps(t);
  const envFile = join(deps.dir, '.env');
  const configFile = join(deps.dir, 'config.yaml');
  writeFileSync(envFile, `CORE_API_KEY=${SECRET}\n`);
  writeFileSync(configFile, 'model:\n  default: 2anhPRO\n  provider: custom\n  base_url: http://127.0.0.1:9/v1\n  api_key: sk-abcdefghijkl0000\ntts:\n  provider: gemini-9router\n  gemini:\n    voice: Leda\nimage_gen:\n  provider: openai-codex\n  model: gpt-image-2-medium\n');
  const fetchImpl = async (url) => {
    if (url.endsWith('/models')) return { ok: true, status: 200, json: async () => ({ data: [{ id: '2anhPRO' }, { id: 'ag/gemini-3.8-flash-low' }] }) };
    if (url.endsWith('/chat/completions')) return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'Xin chào, mình sẵn sàng.' } }] }) };
    return { ok: true, status: 200 };
  };
  deps.agentConfig = createAgentConfig({ configFile, fetchImpl });
  deps.aiKeys = createAiKeys({ envFile, configFile, fetchImpl, poolFile: join(deps.dir, 'key-pool.json') });
  deps.aiModels = createAiModels({ configFile, fetchImpl, ovConf: join(deps.dir, 'khong-co.conf') });
  return { deps, envFile, configFile };
}

test('Khoá API & Model: chỉ Quản trị; thẻ theo chức năng; đổi model chính, thử; thay khoá ghi Nhật ký chỉ tên', async (t) => {
  const { deps, envFile, configFile } = withAi(t);
  const { call } = await startApp(t, deps);
  const owner = await loginAs(t, deps, call, { username: 'khach', role: 'owner' });
  for (const p of ['/api/admin/ai/models', '/api/admin/ai/keys']) assert.equal((await call(p, { cookie: owner })).status, 403);
  const admin = await loginAs(t, deps, call);
  const m = (await call('/api/admin/ai/models', { cookie: admin })).json;
  assert.deepEqual(m.cards.map((c) => [c.id, c.model]), [['main', '2anhPRO'], ['tts', 'giọng Leda'], ['image', 'gpt-image-2-medium']]);
  assert.deepEqual(m.models, ['2anhPRO', 'ag/gemini-3.8-flash-low']);
  assert.ok(!JSON.stringify(m).includes('sk-abcdefghijkl'), 'không lộ khoá cổng AI');
  const changed = await call('/api/admin/ai/model', { method: 'PUT', cookie: admin, body: { model: 'ag/gemini-3.8-flash-low' } });
  assert.equal(changed.status, 200);
  assert.match(readFileSync(configFile, 'utf8'), /default: ag\/gemini-3.8-flash-low/);
  const tried = (await call('/api/admin/ai/test', { method: 'POST', cookie: admin, body: {} })).json;
  assert.deepEqual([tried.ok, tried.reply], [true, 'Xin chào, mình sẵn sàng.']);
  const keys = (await call('/api/admin/ai/keys', { cookie: admin })).json;
  assert.ok(!JSON.stringify(keys).includes(SECRET));
  const put = await call('/api/admin/ai/keys/CORE_API_KEY', { method: 'PUT', cookie: admin, body: { value: 'core-moi-1234567890abcd' } });
  assert.equal(put.status, 200);
  assert.match(readFileSync(envFile, 'utf8'), /CORE_API_KEY=core-moi-1234567890abcd/);
  assert.equal(deps.restartFlags.get().assistant, null, 'khoá công cụ có hiệu lực ngay, không cần khởi động lại');
  const log = deps.activity.list().filter((e) => e.action.startsWith('ai_key'));
  assert.deepEqual(log.map((e) => [e.action, e.detail]), [['ai_key_set', 'CORE_API_KEY']]);
  assert.ok(!JSON.stringify(deps.activity.list()).includes('core-moi'), 'Nhật ký không ghi giá trị khoá');
  assert.equal((await call('/api/admin/ai/keys/ZALO_ALLOWED_USERS', { method: 'PUT', cookie: admin, body: { value: 'abcdefgh12345678' } })).status, 400);
});

test('Khoá API: danh sách khoá dự phòng qua API — thêm, dùng khoá khác; đổi khoá công cụ không bật cờ khởi động lại', async (t) => {
  const { deps, envFile } = withAi(t);
  const { call } = await startApp(t, deps);
  const admin = await loginAs(t, deps, call);
  const B = 'core-backup-zzzzzzzzzzzz7777';
  const add = await call('/api/admin/ai/keys/CORE_API_KEY/pool', { method: 'POST', cookie: admin, body: { value: B, label: 'dự phòng' } });
  assert.equal(add.status, 200);
  const row = add.json.keys.find((k) => k.key === 'CORE_API_KEY');
  assert.deepEqual(row.pool.map((e) => [e.id, e.active]), [['k1', true], ['k2', false]]);
  assert.ok(!JSON.stringify(add.json).includes(B) && !JSON.stringify(add.json).includes(SECRET));
  assert.equal((await call('/api/admin/ai/keys/CORE_API_KEY/pool/k2/activate', { method: 'POST', cookie: admin })).status, 200);
  assert.match(readFileSync(envFile, 'utf8'), new RegExp(`CORE_API_KEY=${B}`));
  assert.equal(deps.restartFlags.get().assistant, null, 'khoá công cụ có hiệu lực ngay — không cần khởi động lại');
  assert.deepEqual(deps.activity.list().filter((e) => e.action.startsWith('ai_key')).map((e) => e.action).sort(), ['ai_key_activate', 'ai_key_add']);
  assert.ok(!JSON.stringify(deps.activity.list()).includes(B));
});

test('Tạo ảnh: chỉ Quản trị; lưu thứ tự nguồn → chọn bộ điều phối 2anh (không tạo video_gen), bật cờ khởi động lại; thử không vẽ', async (t) => {
  const { deps, envFile, configFile } = withAi(t);
  writeFileSync(envFile, 'SHOP_2ANH_API_KEY=sk-shop-0123456789abcdef\n');
  deps.mediaEngines = createMediaEngines({ hermesHome: deps.dir, configFile, envFile, fetchImpl: async (url, init) => {
    assert.equal(init.method, undefined, 'Thử chỉ GET danh sách model');
    return { ok: true, status: 200, json: async () => ({ data: [{ id: 'eco-gpt-image-2' }] }) };
  } });
  mkdirSync(join(deps.dir, 'zalo'), { recursive: true });
  const { call } = await startApp(t, deps);
  const owner = await loginAs(t, deps, call, { username: 'khach', role: 'owner' });
  assert.equal((await call('/api/admin/ai/media', { cookie: owner })).status, 403);
  const admin = await loginAs(t, deps, call);
  const v = (await call('/api/admin/ai/media', { cookie: admin })).json;
  assert.deepEqual(v.settings.image.engines.map((e) => e.id), ['2anh', '9router', 'codex']);
  assert.equal(v.ready['2anh'], true);
  assert.ok(!JSON.stringify(v).includes('sk-shop-0123'), 'không lộ khoá');
  const body = { settings: { image: { engines: [{ id: '9router', model: 'cx/gpt-image' }, { id: '2anh' }, { id: 'codex', enabled: false }] } } };
  const saved = (await call('/api/admin/ai/media', { method: 'PUT', cookie: admin, body })).json;
  assert.deepEqual(saved.settings.image.engines.map((e) => e.id), ['9router', '2anh', 'codex']);
  assert.match(readFileSync(configFile, 'utf8'), /provider: 2anh/);
  assert.doesNotMatch(readFileSync(configFile, 'utf8'), /video_gen/);
  assert.ok(deps.restartFlags.get().assistant, 'đổi nguồn → cần khởi động lại trợ lý');
  assert.equal((await call('/api/admin/ai/media', { method: 'PUT', cookie: admin, body: { settings: { image: { engines: [{ id: '9router', model: 'a b"c' }] } } } })).status, 400);
  const tried = (await call('/api/admin/ai/media/test', { method: 'POST', cookie: admin, body: { kind: 'image', engine: '2anh' } })).json;
  assert.equal((await call('/api/admin/ai/media/test', { method: 'POST', cookie: admin, body: { kind: 'video' } })).status, 400, 'không còn thử video');
  assert.equal(tried.result.ok, true);
  assert.deepEqual(deps.activity.list().filter((e) => e.action === 'media_engines').length, 1);
});

test('Bảng giá 2Anh AI: chỉ Quản trị; trả các gói + model cổng đang có; gắn giá shop vào model khớp tên khi cổng không trả giá', async (t) => {
  const { deps } = withAi(t);
  const groups = [{ name: 'Trọn bộ', note: '', isDefault: true, items: [
    { id: 'gemini-3.8-flash-low', price: { unit: 'token', currency: 'VND', input: 1100, output: 2400, min: 0 } },
    { id: '2anhPRO', price: { unit: 'request', currency: 'VND', perRequest: 9 } },
  ] }];
  deps.shopPrices = { get: async () => ({ groups, fetchedAt: 1, stale: false }) };
  const { call } = await startApp(t, deps);
  const owner = await loginAs(t, deps, call, { username: 'khach', role: 'owner' });
  assert.equal((await call('/api/admin/ai/shop-prices', { cookie: owner })).status, 403);
  const admin = await loginAs(t, deps, call);
  const s = (await call('/api/admin/ai/shop-prices', { cookie: admin })).json;
  assert.deepEqual([s.ok, s.groups.length, s.current, s.models, s.stale], [true, 1, '2anhPRO', ['2anhPRO', 'ag/gemini-3.8-flash-low'], false]);
  assert.match(s.url, /^https:\/\/shop\.2anhaieducation\.pro\.vn\//);
  const m = (await call('/api/admin/ai/models', { cookie: admin })).json;
  assert.deepEqual(Object.keys(m.prices), ['2anhPRO'], 'ag/… là nguồn khác cùng tên — không gắn giá shop');
  deps.shopPrices.get = async () => null;
  const none = (await call('/api/admin/ai/shop-prices', { cookie: admin })).json;
  assert.deepEqual([none.ok, none.groups], [true, []]);
});

test('Cổng AI 2Anh: chỉ Quản trị; kiểm khoá trả model + giá shop, không lộ khoá; chuyển cổng bật cờ khởi động lại, Nhật ký chỉ ghi model', async (t) => {
  const { deps } = withAi(t);
  const KEY = 'sk-shop-0123456789abcdefWXYZ';
  const applied = [];
  deps.mainGateway = {
    view: () => ({ url: 'https://api.2anhaieducation.pro.vn/v1', active: applied.length > 0, model: applied.at(-1)?.model || '2anhPRO', keySet: applied.length > 0, backups: [] }),
    check: async (key) => { if (key !== KEY) throw Object.assign(new Error('Khoá không đúng'), { statusCode: 400 }); return { models: ['eco-glm-5.2', 'eco-x'] }; },
    apply: async (body) => { applied.push(body); return { model: body.model, backups: body.backups || [] }; },
  };
  deps.shopPrices = { get: async () => ({ groups: [{ name: 'Trọn bộ', isDefault: true, items: [{ id: 'eco-glm-5.2', price: { unit: 'token', input: 700, output: 1400, min: 0 } }] }] }) };
  const { call } = await startApp(t, deps);
  const owner = await loginAs(t, deps, call, { username: 'khach', role: 'owner' });
  assert.equal((await call('/api/admin/ai/gateway', { cookie: owner })).status, 403);
  assert.equal((await call('/api/admin/ai/gateway', { method: 'PUT', cookie: owner, body: { key: KEY, model: 'eco-glm-5.2' } })).status, 403);
  const admin = await loginAs(t, deps, call);
  assert.equal((await call('/api/admin/ai/gateway/check', { method: 'POST', cookie: admin, body: { key: 'sai-0000000000' } })).status, 400);
  const ck = (await call('/api/admin/ai/gateway/check', { method: 'POST', cookie: admin, body: { key: KEY } })).json;
  assert.deepEqual([ck.models, Object.keys(ck.prices)], [['eco-glm-5.2', 'eco-x'], ['eco-glm-5.2']]);
  assert.ok(!JSON.stringify(ck).includes(KEY));
  const put = await call('/api/admin/ai/gateway', { method: 'PUT', cookie: admin, body: { key: KEY, model: 'eco-glm-5.2', backups: ['eco-x'] } });
  assert.equal(put.status, 200);
  assert.deepEqual([put.json.active, put.json.model], [true, 'eco-glm-5.2']);
  assert.ok(deps.restartFlags.get().assistant, 'cần khởi động lại trợ lý');
  const log = deps.activity.list().filter((e) => e.action === 'ai_gateway');
  assert.deepEqual(log.map((e) => e.detail), ['eco-glm-5.2, eco-x']);
  assert.ok(!JSON.stringify(deps.activity.list()).includes(KEY), 'Nhật ký không ghi khoá');
});
