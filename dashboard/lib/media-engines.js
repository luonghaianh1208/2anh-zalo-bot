/**
 * Tạo ảnh (trang Khoá API & Model, chỉ Quản trị). Ghi `<HERMES_HOME>/zalo/media-engines.json` — plugin
 * zalo_tools/media_engines.py đọc lại theo mtime nên đổi là áp dụng ngay: nguồn 2Anh AI / 9router / ChatGPT (Codex)
 * xếp ưu tiên, bật/tắt từng nguồn, model; lỗi thì sang nguồn bật kế. Bot không tạo video AI.
 * Lưu hoặc đặt khoá 2Anh AI thì config.yaml chọn `image_gen.provider: 2anh`.
 * Cài đặt cũ có nguồn `stali` (đã bỏ) được đổi thành `2anh` ở đúng vị trí, giữ bật/tắt.
 * "Thử" chỉ đọc danh sách model (không tốn tiền); "Vẽ thử" vẽ thật một ảnh. Khoá không bao giờ ra ngoài.
 */
import { join } from 'node:path';
import { readConfigYaml, editConfigYaml } from './config-yaml.js';
import { readJson, writeJsonAtomic } from './json-store.js';
import { readEnvAll } from './env-file.js';

export const SHOP_REF = 'https://shop.2anhaieducation.pro.vn';
export const IMAGE_ENGINES = ['2anh', '9router', 'codex'];
export const ENGINE_LABELS = { '2anh': '2Anh AI', '9router': '9router', codex: 'ChatGPT (Codex)' };
export const DEFAULT_MODELS = { '2anh': 'eco-gpt-image-2', '9router': 'ag/gemini-3.1-flash-image', codex: 'gpt-image-2-medium' };
const LEGACY_ENGINES = { stali: '2anh' };   // nguồn đã bỏ → nguồn thay ở đúng vị trí ưu tiên
export const IMAGE_PROVIDER = '2anh';
const SHOP_URL = 'https://api.2anhaieducation.pro.vn/v1';
const ROUTER_URL = 'http://127.0.0.1:20128/v1';
const MODEL_RE = /^[A-Za-z0-9._:/@+-]{1,120}$/;
const DRAW_PROMPT = 'Một bông hoa sen hồng trên mặt hồ buổi sáng, phong cách minh hoạ phẳng, màu tươi sáng';

const err = (statusCode, message) => Object.assign(new Error(message), { statusCode });

/** Cài đặt hợp lệ — cùng luật với media_engines.normalize (Python). `strict` → giá trị sai ném 400. */
export function normalizeMedia(raw, { strict = false } = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const engines = [];
  for (const e of Array.isArray(src.image?.engines) ? src.image.engines : []) {
    const legacy = Boolean(e && Object.hasOwn(LEGACY_ENGINES, e.id));
    const id = legacy ? LEGACY_ENGINES[e.id] : e?.id;
    if (!e || !IMAGE_ENGINES.includes(id) || engines.some((x) => x.id === id)) { if (strict && e && !IMAGE_ENGINES.includes(id)) throw err(400, 'Nguồn ảnh không hợp lệ.'); continue; }
    const model = legacy ? '' : String(e.model ?? '').trim();   // tên model Stali không dùng được ở 2Anh
    if (model && !MODEL_RE.test(model)) { if (strict) throw err(400, 'Tên model chỉ gồm chữ, số và . _ - / : @ +'); }
    engines.push({ id, enabled: e.enabled !== false, model: model && MODEL_RE.test(model) ? model : DEFAULT_MODELS[id] });
  }
  for (const id of IMAGE_ENGINES) if (!engines.some((x) => x.id === id)) engines.push({ id, enabled: true, model: DEFAULT_MODELS[id] });
  return { image: { engines } };
}

/** config.yaml dùng bộ điều phối ảnh của plugin. Trả true nếu vừa đổi (cần khởi động lại trợ lý). */
export function ensureMediaProviders(configFile) {
  const c = readConfigYaml(configFile);
  if (String(c?.image_gen?.provider ?? '') === IMAGE_PROVIDER) return false;
  editConfigYaml(configFile, [{ path: ['image_gen', 'provider'], value: IMAGE_PROVIDER }]);
  return true;
}

export function createMediaEngines({ hermesHome, configFile, envFile, fetchImpl = fetch }) {
  const file = join(hermesHome, 'zalo', 'media-engines.json');
  const statusFile = join(hermesHome, 'zalo', 'media-status.json');
  const env = () => readEnvAll(envFile);
  const modelConf = () => readConfigYaml(configFile)?.model || {};
  const shop = () => ({ base: String(env().SHOP_2ANH_BASE_URL || SHOP_URL).replace(/\/+$/, ''), key: String(env().SHOP_2ANH_API_KEY || '') });
  const router = () => {
    const e = env(); const m = modelConf();
    return { base: String(e.ZALO_STUDIO_IMAGE_URL || e.ANH_AI_URL || m.base_url || ROUTER_URL).replace(/\/+$/, ''), key: String(e.ANH_AI_KEY || m.api_key || '') };
  };
  function current() {
    const saved = readJson(file, null);
    const s = normalizeMedia(saved);
    if (!saved) {   // chưa lưu lần nào: 9router dùng model ảnh đang cấu hình cho Studio (giống plugin)
      const m = String(env().ZALO_STUDIO_IMAGE_MODEL || env().ANH_AI_MO_HINH || '');
      if (MODEL_RE.test(m)) s.image.engines.find((x) => x.id === '9router').model = m;
    }
    return s;
  }
  const codexReady = () => readJson(statusFile, null)?.codex === true;
  async function call(url, init, ms) {
    const t0 = Date.now();
    try {
      const res = await fetchImpl(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(ms) });
      let body = null;
      try { body = await res.json(); } catch { /* không phải JSON */ }
      return { res, body, ms: Date.now() - t0 };
    } catch { return { res: null, body: null, ms: Date.now() - t0 }; }
  }
  const why = (status) => (status === 401 || status === 403 ? 'Khoá sai hoặc đã bị thu hồi.' : status === 402 ? 'Hết số dư ví — nạp thêm.'
    : status === 429 ? 'Đang bị giới hạn lượt — thử lại sau.' : status === 404 ? 'Sai địa chỉ cổng.' : `Dịch vụ trả lỗi ${status}.`);
  function target(engine) {
    if (engine === '2anh') { const t = shop(); if (!t.key) throw err(409, 'Chưa đặt khoá 2Anh AI.'); return t; }
    if (engine === '9router') return router();
    throw err(400, 'Nguồn này không kiểm tra từ dashboard được.');
  }
  async function listModels(engine) {
    const t = target(engine);
    const { res, body, ms } = await call(`${t.base}/models`, { headers: t.key ? { Authorization: `Bearer ${t.key}` } : {} }, 10_000);
    if (!res) return { ok: false, ms, detail: 'Không gọi được dịch vụ (mạng hoặc dịch vụ đang lỗi).', ids: [] };
    if (!res.ok) return { ok: false, ms, detail: why(res.status), ids: [] };
    const ids = (Array.isArray(body?.data) ? body.data : []).map((m) => String(m?.id || '')).filter(Boolean);
    return { ok: true, ms, ids };
  }

  return {
    file,
    view() {
      const s = current();
      const c = readConfigYaml(configFile);
      return {
        settings: s, refLink: SHOP_REF,
        ready: { '2anh': Boolean(shop().key), '9router': Boolean(router().base), codex: codexReady() },
        active: { image: String(c?.image_gen?.provider ?? '') === IMAGE_PROVIDER },
      };
    },
    /** Lưu cài đặt (đầy đủ) → { changedProviders }. */
    save(input) {
      const s = normalizeMedia(input, { strict: true });
      writeJsonAtomic(file, s);
      return { changedProviders: ensureMediaProviders(configFile) };
    },
    /** Danh sách model của một nguồn (2Anh AI: chỉ model ảnh). */
    async models(engine) {
      const r = await listModels(engine);
      return engine === '2anh' ? r.ids.filter((id) => /image/i.test(id)) : r.ids;
    },
    /** "Thử": khoá còn dùng được + model có trong danh sách — không vẽ, không tốn tiền. */
    async test(kind, engine) {
      const s = current();
      if (kind !== 'image') throw err(400, 'Chỉ kiểm tra được nguồn vẽ ảnh.');
      if (engine === 'codex') {
        return codexReady() ? { ok: true, ms: 0, detail: 'Máy này đã đăng nhập ChatGPT (Codex).' }
          : { ok: false, ms: 0, detail: 'Máy này chưa đăng nhập ChatGPT (Codex) — đăng nhập bằng lệnh `hermes auth` trên máy chủ.' };
      }
      const e = s.image.engines.find((x) => x.id === engine);
      if (!e) throw err(400, 'Nguồn ảnh không hợp lệ.');
      const r = await listModels(engine);
      if (!r.ok) return r;
      return { ok: true, ms: r.ms, detail: r.ids.includes(e.model) ? `Khoá dùng được, có model ${e.model}.` : `Kết nối được, nhưng danh sách model chưa thấy ${e.model} — bấm "Vẽ thử" để chắc.` };
    },
    /** "Vẽ thử": vẽ thật một ảnh nhỏ bằng nguồn này → { ok, ms, image (data URL) | detail }. */
    async draw(engine) {
      const e = current().image.engines.find((x) => x.id === engine);
      if (!e) throw err(400, 'Nguồn ảnh không hợp lệ.');
      const t = target(engine);
      const headers = { 'Content-Type': 'application/json', ...(t.key ? { Authorization: `Bearer ${t.key}` } : {}) };
      const { res, body, ms } = await call(`${t.base}/images/generations`, { method: 'POST', headers, body: JSON.stringify({ model: e.model, prompt: DRAW_PROMPT, size: '1024x1024', n: 1 }) }, 240_000);
      if (!res) return { ok: false, ms, detail: 'Không gọi được dịch vụ hoặc vẽ quá lâu.' };
      if (!res.ok) return { ok: false, ms, detail: why(res.status) };
      const item = Array.isArray(body?.data) ? body.data[0] : null;
      if (item?.b64_json) return { ok: true, ms, detail: `Vẽ được bằng ${e.model}.`, image: `data:image/png;base64,${String(item.b64_json)}` };
      // Ảnh trả qua đường dẫn ngoài: trang chỉ hiện ảnh cùng nguồn/data: (CSP) — báo được, không xem trước.
      if (/^https:\/\//.test(String(item?.url || ''))) return { ok: true, ms, detail: `Vẽ được bằng ${e.model}.` };
      return { ok: false, ms, detail: 'Dịch vụ không trả ảnh.' };
    },
  };
}
