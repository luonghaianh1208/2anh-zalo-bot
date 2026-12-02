/**
 * Bảng giá API 2Anh AI cho trang Khoá API & Model: các gói (Chính hãng, Tiết kiệm, Trọn bộ…) và giá từng model, đọc từ
 * API bảng giá công khai của shop (`/api/v2/prices`, địa chỉ CỐ ĐỊNH, không theo dữ liệu người dùng). Lưu đệm trong bộ
 * nhớ 6 giờ và ra tệp để máy mất mạng vẫn có bản cũ; chưa từng đọc được thì null — giao diện chỉ còn link sang shop.
 */
import { readJson, writeJsonAtomic } from './json-store.js';

export const SHOP_PRICES_URL = 'https://shop.2anhaieducation.pro.vn/api/v2/prices';
export const SHOP_PRICES_PAGE = 'https://shop.2anhaieducation.pro.vn/models';
const TTL_MS = 6 * 60 * 60 * 1000;
const MODEL_ID = /^[A-Za-z0-9._:/@+-]{1,120}$/;
const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const text = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

/** Giá một model của API → dạng giá của dashboard (xem model-price.js). `ca_hai` = giá token, kèm giá theo lượt. */
export function itemPrice(m) {
  const input = num(m?.vao_1m);
  const output = num(m?.ra_1m);
  const perRequest = num(m?.moi_luot);
  if (m?.tinh_theo !== 'luot' && input !== null && output !== null) {
    return { unit: 'token', currency: 'VND', input, output, min: 0, ...(perRequest !== null ? { perRequest } : {}) };
  }
  if (perRequest !== null) return { unit: 'request', currency: 'VND', perRequest };
  return null;
}

/**
 * JSON `/api/v2/prices` → { groups: [{ name, note, isDefault, items: [{ id, price, vendor, tags }] }], updatedAt } hoặc
 * null. API không đánh dấu gói mặc định: gói có nhiều model nhất (Trọn bộ) được mở sẵn, như trang shop.
 */
export function parseShopPrices(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.goi) || !Array.isArray(d.models)) return null;
  const items = d.models.filter((m) => MODEL_ID.test(String(m?.model || ''))).map((m) => ({
    id: m.model, price: itemPrice(m), vendor: text(m.hang, 30), context: num(m.context) || null,
    tags: (Array.isArray(m.nhan) ? m.nhan : []).map((t) => text(t, 24)).filter(Boolean).slice(0, 4),
    in: (Array.isArray(m.goi) ? m.goi : []).map(String),
  })).filter((it) => it.price).slice(0, 500);
  const groups = d.goi.map((g) => text(g?.ten, 60)).filter(Boolean).slice(0, 12).map((name) => ({
    name, note: '', isDefault: false,
    items: items.filter((it) => it.in.includes(name)).map(({ in: _in, ...it }) => it),
  })).filter((g) => g.items.length);
  if (!groups.length) return null;
  groups.reduce((a, b) => (b.items.length > a.items.length ? b : a)).isDefault = true;
  return { groups, updatedAt: text(d.cap_nhat, 40) };
}

export function createShopPrices({ cacheFile, fetchImpl = fetch, now = Date.now }) {
  let mem = null;
  async function fetchFresh() {
    try {
      const res = await fetchImpl(SHOP_PRICES_URL, { headers: { Accept: 'application/json', 'User-Agent': '2anh-zalo-bot dashboard' },
        signal: AbortSignal.timeout(15_000), redirect: 'error' });
      return res.ok ? parseShopPrices(await res.json()) : null;
    } catch { return null; }
  }
  return {
    /** { groups, updatedAt, fetchedAt, stale } — stale = bản lưu cũ vì lần đọc mới không được; chưa từng đọc được → null. */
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

/** Số token tối đa model nhận vào, theo bảng giá shop (trường `context`); không có thì null. */
export function contextFor(id, groups) {
  for (const g of groups || []) for (const it of g.items) if (it.id === id && it.context) return it.context;
  return null;
}
