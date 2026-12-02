/**
 * Cổng AI chính = API 2Anh AI (trang Khoá API & Model › Khoá API, chỉ Quản trị): dán MỘT khoá shop là cả bot dùng
 * https://api.2anhaieducation.pro.vn/v1 cho mọi tác vụ —
 *   - trò chuyện: model.provider custom + base_url + api_key + default (model chọn trong danh sách khoá gọi được);
 *   - việc phụ (tóm tắt hội thoại, đọc ảnh, đặt tiêu đề…): mục `auxiliary.*` nào đang trỏ cổng riêng (base_url) được
 *     chuyển sang cùng cổng và model; mục không trỏ cổng thì vốn đi theo model chính;
 *   - dự phòng: tối đa 3 model của cùng khoá (`fallback_providers`), đọc khoá qua SHOP_2ANH_API_KEY;
 *   - vẽ ảnh: cùng khoá (SHOP_2ANH_API_KEY, nguồn 2Anh AI) — qua aiKeys.set như dán khoá ở tab Tạo ảnh;
 *   - lệnh /model trong Zalo: ZALO_MODEL_DEFAULT / ZALO_MODEL_CHOICES = model chính + dự phòng.
 * Giọng đọc, nghe giọng nói và trí nhớ dài hạn có cấu hình riêng — không đổi ở đây.
 * Khoá không bao giờ trả ra trình duyệt; config.yaml sửa từng dòng (có .bak, kiểm lại sau khi sửa).
 */
import { readConfigYaml, editConfigYaml } from './config-yaml.js';
import { readEnvAll, SECRET_VALUE, writeEnvKeys } from './env-file.js';
import { IMAGE_KEY } from './ai-keys.js';
import { contextFor } from './shop-prices.js';

export const SHOP_API = 'https://api.2anhaieducation.pro.vn/v1';
const KEY_NAME = IMAGE_KEY;            // SHOP_2ANH_API_KEY — một khoá cho chat, việc phụ, dự phòng, vẽ ảnh
const MODEL_RE = /^[A-Za-z0-9._:/@+-]{1,120}$/;
const MAX_BACKUPS = 3;
// Giới hạn ngữ cảnh = số nhỏ nhất của model chính và các model dự phòng theo bảng giá shop (trường `context`), trần
// 256.000 để mỗi lượt không quá đắt; bảng giá không ghi thì 128.000 (mức docs shop công bố cho hầu hết model).
// Đặt thấp hơn sức model là cuộc trò chuyện dài bị nén liên tục ("Context compression deferred…").
const CONTEXT_MAX = 256000;
const CONTEXT_UNKNOWN = 128000;
const err = (statusCode, message) => Object.assign(new Error(message), { statusCode });
const isShop = (url) => String(url || '').replace(/\/+$/, '') === SHOP_API;

export function createMainGateway({ configFile, envFile, aiKeys, shopPrices, fetchImpl = fetch }) {
  async function contextLength(ids) {
    let groups = null;
    try { groups = (await shopPrices?.get())?.groups; } catch { /* bảng giá chỉ để tham khảo */ }
    const known = ids.map((id) => contextFor(id, groups)).filter(Boolean);
    return known.length === ids.length ? Math.min(CONTEXT_MAX, ...known) : Math.min(CONTEXT_UNKNOWN, ...known);
  }
  const savedKey = () => String(readEnvAll(envFile)[KEY_NAME] || '');
  /** Model khoá này gọi được (GET /models). Khoá sai → 400 kèm cách sửa; shop không trả lời → 502. */
  async function models(key) {
    let res;
    try {
      res = await fetchImpl(`${SHOP_API}/models`, { headers: { Authorization: `Bearer ${key}`, 'User-Agent': '2anh-zalo-bot dashboard' },
        signal: AbortSignal.timeout(15_000), redirect: 'error' });
    } catch { throw err(502, 'Chưa gọi được API 2Anh AI (mạng hoặc shop đang lỗi) — thử lại sau ít phút.'); }
    if (res.status === 401 || res.status === 403) throw err(400, 'Khoá không đúng, đã hết hạn hoặc bị thu hồi — kiểm tra lại khoá trên shop 2Anh AI.');
    if (res.status === 402) throw err(400, 'Khoá đã hết số dư — nạp thêm trên shop 2Anh AI rồi thử lại.');
    if (!res.ok) throw err(502, `API 2Anh AI trả lỗi ${res.status} — thử lại sau ít phút.`);
    let body = null;
    try { body = await res.json(); } catch { /* không phải JSON */ }
    const ids = (Array.isArray(body?.data) ? body.data : []).map((m) => String(m?.id || '')).filter((id) => MODEL_RE.test(id));
    if (!ids.length) throw err(400, 'Khoá này chưa gọi được model nào — kiểm tra gói đã mua trên shop 2Anh AI.');
    return ids;
  }
  const keyOf = (key) => {
    const k = String(key ?? '').trim() || savedKey();
    if (!k) throw err(400, 'Dán khoá API 2Anh AI (lấy trên shop) rồi thử lại.');
    if (!SECRET_VALUE.test(k)) throw err(400, 'Khoá có ký tự lạ (khoảng trắng, nháy…) — dán lại đúng khoá shop cấp.');
    return k;
  };

  return {
    /** Trạng thái hiện tại — không có giá trị khoá. */
    view() {
      const c = readConfigYaml(configFile) || {};
      const fb = Array.isArray(c.fallback_providers) ? c.fallback_providers : [];
      return {
        url: SHOP_API, active: isShop(c.model?.base_url), model: String(c.model?.default || ''), keySet: Boolean(savedKey()),
        backups: fb.filter((f) => f && isShop(f.base_url)).map((f) => String(f.model || '')).filter(Boolean),
      };
    },
    /** "Kiểm tra khoá": danh sách model khoá gọi được (khoá trống = khoá đã lưu). */
    async check(key) { return { models: await models(keyOf(key)) }; },
    /** Dùng API 2Anh AI cho mọi tác vụ → { model, backups }. Mọi thứ kiểm xong mới ghi. */
    async apply({ key, model, backups = [] } = {}) {
      const k = keyOf(key);
      const list = await models(k);
      const main = String(model ?? '').trim();
      if (!list.includes(main)) throw err(400, 'Chọn model chính trong danh sách khoá này gọi được.');
      const extra = [...new Set((Array.isArray(backups) ? backups : []).map((m) => String(m ?? '').trim()))].filter((m) => m && m !== main);
      if (extra.length > MAX_BACKUPS) throw err(400, `Chọn tối đa ${MAX_BACKUPS} model dự phòng.`);
      if (extra.some((m) => !list.includes(m))) throw err(400, 'Model dự phòng phải nằm trong danh sách khoá này gọi được.');
      const c = readConfigYaml(configFile) || {};
      if (!c.model || typeof c.model !== 'object') throw err(409, 'config.yaml chưa có mục model — báo người cài đặt.');
      const edits = [
        { path: ['model', 'provider'], value: 'custom' },
        { path: ['model', 'base_url'], value: SHOP_API },
        { path: ['model', 'api_key'], value: k },
        { path: ['model', 'default'], value: main },
        { path: ['model', 'context_length'], value: await contextLength([main, ...extra]) },
      ];
      for (const [task, v] of Object.entries(c.auxiliary && typeof c.auxiliary === 'object' ? c.auxiliary : {})) {
        if (!v || typeof v !== 'object' || !v.base_url) continue;   // không trỏ cổng riêng → vốn theo model chính
        edits.push({ path: ['auxiliary', task, 'provider'], value: 'custom' }, { path: ['auxiliary', task, 'base_url'], value: SHOP_API },
          { path: ['auxiliary', task, 'model'], value: main });
        if (v.key_env !== undefined) edits.push({ path: ['auxiliary', task, 'key_env'], value: KEY_NAME });
        else edits.push({ path: ['auxiliary', task, 'api_key'], value: k });
      }
      const fb = extra.map((m) => ({ provider: 'custom', model: m, base_url: SHOP_API, key_env: KEY_NAME }));
      edits.push({ path: ['fallback_providers'], value: fb }, { path: ['fallback_model'], value: fb[0] || {} });
      // Khoá vào .env trước (dự phòng đọc qua key_env; nguồn vẽ ảnh dùng cùng khoá) rồi mới đổi cổng.
      aiKeys.set(KEY_NAME, k);
      editConfigYaml(configFile, edits);
      writeEnvKeys(envFile, { ZALO_MODEL_DEFAULT: main, ZALO_MODEL_CHOICES: [main, ...extra].join(',') });
      return { model: main, backups: extra };
    },
  };
}
