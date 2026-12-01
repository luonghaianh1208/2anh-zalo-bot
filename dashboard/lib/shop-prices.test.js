import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createShopPrices, itemPrice, parseShopPrices, priceFor, SHOP_PRICES_URL } from './shop-prices.js';
import { gatewayId, priceCell } from '../public/views/shop-prices.js';

/** Dạng trả về của https://shop.2anhaieducation.pro.vn/api/v2/prices (rút gọn). */
const API = {
  cap_nhat: '2026-12-01T12:55:48.469Z',
  don_vi: 'VND',
  goi: [{ id: 'chinh-hang', ten: 'Chính hãng' }, { id: 'tiet-kiem', ten: 'Tiết kiệm' }, { id: 'tron-bo', ten: 'Trọn bộ' }, { id: 'rong', ten: 'Rỗng' }],
  models: [
    { model: 'claude-haiku-5-5', hang: 'anthropic', goi: ['Chính hãng', 'Trọn bộ'], tinh_theo: 'token', vao_1m: 210, ra_1m: 1050, moi_luot: null, nhan: [] },
    { model: 'gemini-3.8-flash', hang: 'google', goi: ['Chính hãng', 'Trọn bộ'], tinh_theo: 'token', vao_1m: 1100, ra_1m: 2400, moi_luot: null, nhan: [] },
    { model: 'eco-gpt-image-2', hang: 'openai', goi: ['Tiết kiệm', 'Trọn bộ'], tinh_theo: 'luot', vao_1m: null, ra_1m: null, moi_luot: 270, nhan: [] },
    { model: 'eco-kimi-k3', hang: 'moonshot', goi: ['Tiết kiệm', 'Trọn bộ'], tinh_theo: 'ca_hai', vao_1m: 480, ra_1m: 960, moi_luot: 150, nhan: ['jailbreak'] },
    { model: 'bad name!', hang: 'x', goi: ['Trọn bộ'], tinh_theo: 'token', vao_1m: 1, ra_1m: 1, moi_luot: null, nhan: [] },
    { model: 'no-price', hang: 'x', goi: ['Trọn bộ'], tinh_theo: 'token', vao_1m: null, ra_1m: null, moi_luot: null, nhan: [] },
  ],
};

test('bảng giá shop: đọc API v2 — gói theo thứ tự, gói nhiều model nhất mở sẵn, ba kiểu giá, nhãn; bỏ tên lạ/không giá/gói rỗng', () => {
  const r = parseShopPrices(API);
  assert.equal(r.updatedAt, '2026-12-01T12:55:48.469Z');
  assert.deepEqual(r.groups.map((g) => [g.name, g.isDefault, g.items.map((i) => i.id)]), [
    ['Chính hãng', false, ['claude-haiku-5-5', 'gemini-3.8-flash']],
    ['Tiết kiệm', false, ['eco-gpt-image-2', 'eco-kimi-k3']],
    ['Trọn bộ', true, ['claude-haiku-5-5', 'gemini-3.8-flash', 'eco-gpt-image-2', 'eco-kimi-k3']],
  ]);
  const all = Object.fromEntries(r.groups[2].items.map((i) => [i.id, i]));
  assert.deepEqual(all['claude-haiku-5-5'].price, { unit: 'token', currency: 'VND', input: 210, output: 1050, min: 0 });
  assert.deepEqual(all['eco-gpt-image-2'].price, { unit: 'request', currency: 'VND', perRequest: 270 });
  assert.deepEqual(all['eco-kimi-k3'].price, { unit: 'token', currency: 'VND', input: 480, output: 960, min: 0, perRequest: 150 });
  assert.deepEqual([all['eco-kimi-k3'].tags, all['eco-kimi-k3'].vendor], [['jailbreak'], 'moonshot']);
  assert.equal(parseShopPrices({ error: 'x' }), null);
  assert.equal(parseShopPrices(null), null);
  assert.equal(parseShopPrices({ goi: [], models: [] }), null);
  assert.equal(itemPrice({ tinh_theo: 'token', vao_1m: -1, ra_1m: 1 }), null);
});

test('bảng giá shop: chỉ gắn giá khi đúng tên hoặc tên 9router `2anh/…`; tiền tố nguồn khác không gắn', () => {
  const { groups } = parseShopPrices(API);
  assert.equal(priceFor('claude-haiku-5-5', groups).input, 210);
  assert.equal(priceFor('2anh/gemini-3.8-flash', groups).input, 1100);
  assert.equal(priceFor('ag/gemini-3.8-flash', groups), null, 'cùng tên nhưng nguồn khác (Antigravity) — không đoán');
  assert.equal(priceFor('2anh_PRO', groups), null);
  assert.equal(gatewayId('gemini-3.8-flash', ['2anh/gemini-3.8-flash', 'x']), '2anh/gemini-3.8-flash');
  assert.equal(gatewayId('claude-haiku-5-5', ['claude-haiku-5-5']), 'claude-haiku-5-5');
  assert.equal(gatewayId('eco-kimi-k3', ['ag/eco-kimi-k3']), null);
  assert.match(priceCell({ unit: 'token', input: 480, output: 960, perRequest: 150 }), /480đ.*960đ.*hoặc 150đ \/ lượt/);
  assert.equal(priceCell({ unit: 'request', perRequest: 270 }), '270đ / lượt');
});

test('bảng giá shop: gọi đúng địa chỉ API cố định, đệm 6 giờ, shop lỗi thì dùng bản lưu (stale), chưa từng đọc được → null', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'shop-prices-'));
  try {
    let t = 1_000; let calls = 0; let ok = true;
    const fetchImpl = async (url, init) => {
      calls += 1;
      assert.equal(url, SHOP_PRICES_URL);
      assert.equal(init.redirect, 'error');
      if (!ok) throw new Error('mất mạng');
      return { ok: true, json: async () => API };
    };
    const shop = createShopPrices({ cacheFile: join(dir, 'shop-prices.json'), fetchImpl, now: () => t });
    const a = await shop.get();
    assert.equal(a.stale, false);
    assert.equal(a.groups.length, 3);
    await shop.get();
    assert.equal(calls, 1, 'trong 6 giờ không gọi lại');
    t += 7 * 60 * 60 * 1000; ok = false;
    const b = await shop.get();
    assert.equal(b.stale, true);
    assert.equal(b.groups.length, 3);
    // Dashboard khởi động lại khi mất mạng: lấy bản đã lưu ra tệp.
    const fresh = createShopPrices({ cacheFile: join(dir, 'shop-prices.json'), fetchImpl, now: () => t });
    assert.equal((await fresh.get()).stale, true);
    const none = createShopPrices({ cacheFile: join(dir, 'khong-co.json'), fetchImpl, now: () => t });
    assert.equal(await none.get(), null);
    const bad = createShopPrices({ cacheFile: null, fetchImpl: async () => ({ ok: false, json: async () => ({}) }), now: () => t });
    assert.equal(await bad.get(), null);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
