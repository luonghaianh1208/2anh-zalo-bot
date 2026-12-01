/**
 * Bảng giá API 2Anh AI (shop.2anhaieducation.pro.vn/models) cho trang Khoá API & Model: các gói (Chính hãng, Tiết kiệm,
 * Trọn bộ…) và giá từng model. API của shop không trả giá trong /v1/models, nên đọc dữ liệu giá nhúng sẵn trong trang
 * bảng giá công khai (địa chỉ CỐ ĐỊNH, không theo dữ liệu người dùng). Lưu đệm trong bộ nhớ 6 giờ và ra tệp để máy mất
 * mạng vẫn có bản cũ; trang đổi cấu trúc không đọc được thì trả null — giao diện chỉ còn link sang shop.
 */
import { readJson, writeJsonAtomic } from './json-store.js';

export const SHOP_PRICES_URL = 'https://shop.2anhaieducation.pro.vn/models';
const TTL_MS = 6 * 60 * 60 * 1000;
const MAX_HTML = 5 * 1024 * 1024;
const MODEL_ID = /^[A-Za-z0-9._:/@+-]{1,120}$/;

const range = (r) => {
  const n = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  if (!r || typeof r !== 'object') return null;
  return n(r.max) ?? n(r.min);
};

/** Giá một model của shop → dạng giá của dashboard (xem model-price.js); "mixed" = giá token, kèm giá theo lượt. */
export function itemPrice(it) {
  const input = range(it?.input_per_1m);
  const output = range(it?.output_per_1m);
  const perRequest = range(it?.per_request);
  if (input !== null && output !== null) {
    return { unit: 'token', currency: 'VND', input, output, min: 0, ...(perRequest !== null ? { perRequest } : {}) };
  }
  if (perRequest !== null) return { unit: 'request', currency: 'VND', perRequest };
  return null;
}

/** Tách mảng JSON cân bằng ngoặc bắt đầu ở `start` (bỏ qua ngoặc trong chuỗi). */
function balanced(txt, start) {
  let depth = 0; let inStr = false; let esc = false;
  for (let j = start; j < txt.length; j += 1) {
    const c = txt[j];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '[' || c === '{') depth += 1;
    else if (c === ']' || c === '}') { depth -= 1; if (depth === 0) return txt.slice(start, j + 1); }
  }
  return null;
}

/** HTML trang bảng giá → { groups: [{ name, note, isDefault, items: [{ id, price }] }] } hoặc null. */
export function parseShopPrices(html) {
  if (typeof html !== 'string' || !html) return null;
  let txt = '';
  for (const m of html.matchAll(/self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g)) {
    try { txt += JSON.parse(`"${m[1]}"`); } catch { /* mảnh lạ — bỏ */ }
  }
  const at = txt.indexOf('"is_default"');
  if (at < 0) return null;
  const raw = balanced(txt, txt.lastIndexOf('[{', at));
  let arr;
  try { arr = JSON.parse(raw); } catch { return null; }
  if (!Array.isArray(arr)) return null;
  const groups = arr.filter((g) => g && typeof g.name === 'string' && Array.isArray(g.items)).map((g) => ({
    name: g.name.slice(0, 60),
    note: typeof g.description === 'string' ? g.description.slice(0, 400) : '',
    isDefault: g.is_default === true,
    items: g.items.filter((it) => MODEL_ID.test(String(it?.name || ''))).map((it) => ({ id: it.name, price: itemPrice(it) }))
      .filter((it) => it.price).slice(0, 300),
  })).filter((g) => g.items.length).slice(0, 12);
  return groups.length ? { groups } : null;
}

export function createShopPrices({ cacheFile, fetchImpl = fetch, now = Date.now }) {
  let mem = null;
  async function fetchFresh() {
    try {
      const res = await fetchImpl(SHOP_PRICES_URL, { headers: { 'User-Agent': '2anh-zalo-bot dashboard' }, signal: AbortSignal.timeout(15_000), redirect: 'error' });
      if (!res.ok) return null;
      const html = await res.text();
      return html.length > MAX_HTML ? null : parseShopPrices(html);
    } catch { return null; }
  }
  return {
    /** { groups, fetchedAt, stale } — stale = bản lưu cũ vì lần đọc mới không được; chưa từng đọc được → null. */
    async get() {
      if (mem && now() - mem.fetchedAt < TTL_MS) return { ...mem, stale: false };
      const fresh = await fetchFresh();
      if (fresh) {
        mem = { ...fresh, fetchedAt: now() };
        try { if (cacheFile) writeJsonAtomic(cacheFile, mem); } catch { /* chỉ là bản đệm */ }
        return { ...mem, stale: false };
      }
      const saved = mem || (cacheFile ? readJson(cacheFile, null) : null);
      if (saved && Array.isArray(saved.groups)) { mem = saved; return { ...saved, stale: true }; }
      return null;
    },
  };
}

/** Giá theo tên model của cổng AI: khớp đúng tên (cổng là API 2Anh), hoặc tên 9router có tiền tố `2anh/`. Tiền tố
 * khác (vd. `ag/gemini-…` là nguồn khác cùng tên) thì không gắn giá — không đoán. */
export function priceFor(id, groups) {
  const name = String(id || '');
  const short = name.startsWith('2anh/') ? name.slice(5) : name;
  for (const g of groups || []) for (const it of g.items) if (it.id === name || it.id === short) return it.price;
  return null;
}
