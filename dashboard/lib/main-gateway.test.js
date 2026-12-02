import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import YAML from 'yaml';
import { createAiKeys } from './ai-keys.js';
import { createMainGateway, SHOP_API } from './main-gateway.js';
import { pickDefault, sortByPrice } from '../public/views/gateway.js';

const KEY = 'sk-shop-0123456789abcdefWXYZ';
const MODELS = ['eco-deepseek-v4.1-flash-1017', 'eco-glm-5.2', 'eco-gemini-3.1-flash-lite', 'eco-qwen3.8-max', 'eco-gpt-image-2'];
const CONFIG = `# cấu hình tay — giữ chú thích
model:
  provider: xingchi
  default: gpt-6.1-sol
  context_length: 256000
providers:
  xingchi:
    api: https://api.xingchiapi.com/v1
auxiliary:
  vision:
    provider: custom
    model: Stali/deepseek-v4.1-flash
    base_url: http://127.0.0.1:20128/v1
    api_key: sk-9router-old-000000
  compression:
    provider: custom
    model: x
    base_url: http://127.0.0.1:20128/v1
    key_env: NINEROUTER_API_KEY
  tts_audio_tags:
    model: gemini-flash
fallback_providers:
- provider: custom
  model: Stali/gpt-5.5
  base_url: http://127.0.0.1:20128/v1
  key_env: NINEROUTER_API_KEY
fallback_model:
  provider: custom
  model: Stali/gpt-5.5
  base_url: http://127.0.0.1:20128/v1
image_gen:
  provider: openai-codex
`;

const SHOP_GROUPS = [{ name: 'Trọn bộ', items: [
  { id: 'eco-deepseek-v4.1-flash-1017', context: 1000000 }, { id: 'eco-glm-5.2', context: 200000 },
  { id: 'eco-gemini-3.1-flash-lite', context: 1000000 }, { id: 'eco-qwen3.8-max', context: null }] }];

function setup(t, { status = 200, models = MODELS, shopPrices = { get: async () => ({ groups: SHOP_GROUPS }) } } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'gw-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const configFile = join(dir, 'config.yaml');
  const envFile = join(dir, '.env');
  writeFileSync(configFile, CONFIG);
  writeFileSync(envFile, 'ZALO_MODEL_DEFAULT=gpt-6.1-sol\nZALO_MODEL_CHOICES=gpt-6.1-sol\nCORE_API_KEY=core-abcdefghijklmnop\n');
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, auth: init?.headers?.Authorization });
    return { ok: status === 200, status, json: async () => ({ data: models.map((id) => ({ id })) }) };
  };
  const aiKeys = createAiKeys({ envFile, configFile, poolFile: join(dir, 'key-pool.json') });
  return { dir, configFile, envFile, calls, gw: createMainGateway({ configFile, envFile, aiKeys, shopPrices, fetchImpl }) };
}

test('cổng 2Anh: một khoá cho mọi tác vụ — model chính, việc phụ trỏ cổng riêng, dự phòng, vẽ ảnh, lệnh /model', async (t) => {
  const { configFile, envFile, calls, gw } = setup(t);
  assert.deepEqual(gw.view(), { url: SHOP_API, active: false, model: 'gpt-6.1-sol', keySet: false, backups: [] });
  const r = await gw.apply({ key: KEY, model: 'eco-deepseek-v4.1-flash-1017', backups: ['eco-glm-5.2', 'eco-gemini-3.1-flash-lite', 'eco-glm-5.2'] });
  assert.deepEqual(r, { model: 'eco-deepseek-v4.1-flash-1017', backups: ['eco-glm-5.2', 'eco-gemini-3.1-flash-lite'] });
  assert.deepEqual(calls[0], { url: `${SHOP_API}/models`, auth: `Bearer ${KEY}` });
  const text = readFileSync(configFile, 'utf8');
  assert.match(text, /^# cấu hình tay — giữ chú thích/, 'giữ chú thích');
  const c = YAML.parse(text);
  assert.deepEqual(c.model, { provider: 'custom', default: 'eco-deepseek-v4.1-flash-1017', context_length: 200000, base_url: SHOP_API, api_key: KEY },
    'ngữ cảnh = số nhỏ nhất của model chính + dự phòng theo bảng giá (glm 200.000)');
  assert.deepEqual(c.auxiliary.vision, { provider: 'custom', model: 'eco-deepseek-v4.1-flash-1017', base_url: SHOP_API, api_key: KEY });
  assert.deepEqual(c.auxiliary.compression, { provider: 'custom', model: 'eco-deepseek-v4.1-flash-1017', base_url: SHOP_API, key_env: 'SHOP_2ANH_API_KEY' });
  assert.deepEqual(c.auxiliary.tts_audio_tags, { model: 'gemini-flash' }, 'việc phụ không trỏ cổng riêng thì để nguyên');
  assert.deepEqual(c.fallback_providers.map((f) => [f.model, f.base_url, f.key_env]),
    [['eco-glm-5.2', SHOP_API, 'SHOP_2ANH_API_KEY'], ['eco-gemini-3.1-flash-lite', SHOP_API, 'SHOP_2ANH_API_KEY']]);
  assert.equal(c.fallback_model.model, 'eco-glm-5.2');
  assert.equal(c.image_gen.provider, '2anh', 'vẽ ảnh dùng nguồn 2Anh AI');
  const env = readFileSync(envFile, 'utf8');
  assert.match(env, new RegExp(`SHOP_2ANH_API_KEY=${KEY}`));
  assert.match(env, /ZALO_MODEL_DEFAULT=eco-deepseek-v4.1-flash-1017/);
  assert.match(env, /ZALO_MODEL_CHOICES=eco-deepseek-v4.1-flash-1017,eco-glm-5.2,eco-gemini-3.1-flash-lite/);
  assert.match(env, /CORE_API_KEY=core-abcdefghijklmnop/, 'khoá khác giữ nguyên');
  const v = gw.view();
  assert.deepEqual([v.active, v.model, v.keySet, v.backups], [true, 'eco-deepseek-v4.1-flash-1017', true, ['eco-glm-5.2', 'eco-gemini-3.1-flash-lite']]);
  assert.ok(!JSON.stringify(v).includes(KEY), 'không trả khoá');
  // Lần sau: để trống ô khoá = dùng khoá đã lưu; bỏ hết dự phòng.
  await gw.apply({ key: '', model: 'eco-qwen3.8-max', backups: [] });
  const c2 = YAML.parse(readFileSync(configFile, 'utf8'));
  assert.deepEqual([c2.model.default, c2.model.api_key, c2.fallback_providers, c2.fallback_model], ['eco-qwen3.8-max', KEY, [], {}]);
  assert.equal(c2.model.context_length, 128000, 'bảng giá không ghi ngữ cảnh → 128.000');
  await gw.apply({ key: '', model: 'eco-deepseek-v4.1-flash-1017', backups: ['eco-gemini-3.1-flash-lite'] });
  assert.equal(YAML.parse(readFileSync(configFile, 'utf8')).model.context_length, 256000, 'model 1 triệu token → trần 256.000');
});

test('cổng 2Anh: bảng giá shop lỗi vẫn áp dụng được, ngữ cảnh 128.000', async (t) => {
  const { gw, configFile } = setup(t, { shopPrices: { get: async () => { throw new Error('mạng'); } } });
  await gw.apply({ key: KEY, model: 'eco-glm-5.2' });
  assert.equal(YAML.parse(readFileSync(configFile, 'utf8')).model.context_length, 128000);
});

test('cổng 2Anh: kiểm hết rồi mới ghi — khoá sai/hết tiền, model ngoài danh sách, quá 3 dự phòng, chưa có khoá', async (t) => {
  const bad = setup(t, { status: 401 });
  await assert.rejects(bad.gw.apply({ key: KEY, model: 'eco-glm-5.2' }), (e) => e.statusCode === 400 && /Khoá không đúng/.test(e.message));
  assert.equal(readFileSync(bad.configFile, 'utf8'), CONFIG, 'không ghi gì');
  assert.doesNotMatch(readFileSync(bad.envFile, 'utf8'), /SHOP_2ANH/);
  const broke = setup(t, { status: 402 });
  await assert.rejects(broke.gw.check(KEY), /hết số dư/);
  const { gw, configFile } = setup(t);
  await assert.rejects(gw.apply({ key: KEY, model: 'claude-opus-5-5' }), /danh sách khoá này/);
  await assert.rejects(gw.apply({ key: KEY, model: 'eco-glm-5.2', backups: ['a', 'b', 'c', 'd'] }), /tối đa 3/);
  await assert.rejects(gw.apply({ key: KEY, model: 'eco-glm-5.2', backups: ['claude-opus-5-5'] }), /dự phòng/);
  await assert.rejects(gw.apply({ key: '', model: 'eco-glm-5.2' }), /Dán khoá/);
  await assert.rejects(gw.apply({ key: 'có khoảng trắng', model: 'eco-glm-5.2' }), /ký tự lạ/);
  assert.equal(readFileSync(configFile, 'utf8'), CONFIG);
  const empty = setup(t, { models: [] });
  await assert.rejects(empty.gw.check(KEY), /chưa gọi được model nào/);
});

test('cổng 2Anh (giao diện): model xếp rẻ trước; chọn sẵn model đang dùng nếu khoá gọi được, không thì model rẻ nhất', () => {
  const prices = { b: { unit: 'token', input: 100, output: 100 }, a: { unit: 'request', perRequest: 1 } };
  assert.deepEqual(sortByPrice(['z', 'b', 'a'], prices), ['a', 'b', 'z']);
  assert.equal(pickDefault(['z', 'b', 'a'], prices, 'b'), 'b');
  assert.equal(pickDefault(['z', 'b', 'a'], prices, 'gpt-6.1-sol'), 'a');
  assert.equal(pickDefault([], prices, 'x'), '');
});
