import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createShopPrices, itemPrice, parseShopPrices, priceFor, SHOP_PRICES_URL } from './shop-prices.js';
import { gatewayId, priceCell } from '../public/views/shop-prices.js';

const GROUPS = [
  { id: 'a', name: 'Chính hãng', description: 'Ổn định nhất.', is_default: false, items: [
    { name: 'claude-haiku-5-5', pricing: 'per_token', input_per_1m: { min: 210, max: 210 }, output_per_1m: { min: 1050, max: 1050 }, per_request: null },
    { name: 'gemini-3.8-flash', pricing: 'per_token', input_per_1m: { min: 1100, max: 1100 }, output_per_1m: { min: 2400, max: 2400 }, per_request: null },
  ] },
  { id: 'b', name: 'Tiết kiệm', description: 'Giá thấp, "dùng nhiều".', is_default: true, items: [
    { name: 'eco-gpt-image-2', pricing: 'per_request', input_per_1m: null, output_per_1m: null, per_request: { min: 800, max: 800 } },
    { name: 'eco-kimi-k3', pricing: 'mixed', input_per_1m: { min: 480, max: 480 }, output_per_1m: { min: 960, max: 960 }, per_request: { min: 150, max: 150 } },
    { name: 'bad name!', pricing: 'per_token', input_per_1m: { min: 1, max: 1 }, output_per_1m: { min: 1, max: 1 } },
    { name: 'no-price', pricing: 'per_token', input_per_1m: null, output_per_1m: null, per_request: null },
  ] },
];

/** Trang Next.js giả: dữ liệu nằm trong các mảnh self.__next_f.push([1,"…"]) là chuỗi JSON đã thoát. */
function page(groups) {
  const payload = `8:["$","div",null,{"packages":${JSON.stringify(groups)}}]`;
  const cut = Math.floor(payload.length / 2);
  const push = (s) => `<script>self.__next_f.push([1,${JSON.stringify(s)}])</script>`;
  return `<html><body>${push('0:{"a":1}')}${push(payload.slice(0, cut))}${push(payload.slice(cut))}</body></html>`;
}

test('bảng giá shop: đọc các gói từ dữ liệu nhúng (kể cả khi bị cắt nhiều mảnh), ba kiểu giá, bỏ model tên lạ/không giá', () => {
  const r = parseShopPrices(page(GROUPS));
  assert.deepEqual(r.groups.map((g) => [g.name, g.isDefault, g.items.map((i) => i.id)]),
    [['Chính hãng', false, ['claude-haiku-5-5', 'gemini-3.8-flash']], ['Tiết kiệm', true, ['eco-gpt-image-2', 'eco-kimi-k3']]]);
  assert.equal(r.groups[1].note, 'Giá thấp, "dùng nhiều".');
  assert.deepEqual(r.groups[0].items[0].price, { unit: 'token', currency: 'VND', input: 210, output: 1050, min: 0 });
  assert.deepEqual(r.groups[1].items[0].price, { unit: 'request', currency: 'VND', perRequest: 800 });
  assert.deepEqual(r.groups[1].items[1].price, { unit: 'token', currency: 'VND', input: 480, output: 960, min: 0, perRequest: 150 });
  assert.equal(parseShopPrices('<html>không có dữ liệu</html>'), null);
  assert.equal(parseShopPrices(''), null);
  assert.equal(itemPrice({ input_per_1m: { min: -1, max: -1 }, output_per_1m: { min: 1, max: 1 } }), null);
});

test('bảng giá shop: chỉ gắn giá khi đúng tên hoặc tên 9router `2anh/…`; tiền tố nguồn khác không gắn', () => {
  const { groups } = parseShopPrices(page(GROUPS));
  assert.equal(priceFor('claude-haiku-5-5', groups).input, 210);
  assert.equal(priceFor('2anh/gemini-3.8-flash', groups).input, 1100);
  assert.equal(priceFor('ag/gemini-3.8-flash', groups), null, 'cùng tên nhưng nguồn khác (Antigravity) — không đoán');
  assert.equal(priceFor('2anh_PRO', groups), null);
  assert.equal(gatewayId('gemini-3.8-flash', ['2anh/gemini-3.8-flash', 'x']), '2anh/gemini-3.8-flash');
  assert.equal(gatewayId('claude-haiku-5-5', ['claude-haiku-5-5']), 'claude-haiku-5-5');
  assert.equal(gatewayId('eco-kimi-k3', ['ag/eco-kimi-k3']), null);
  assert.match(priceCell({ unit: 'token', input: 480, output: 960, perRequest: 150 }), /480đ.*960đ.*hoặc 150đ \/ lượt/);
  assert.equal(priceCell({ unit: 'request', perRequest: 800 }), '800đ / lượt');
});

test('bảng giá shop: đọc đúng địa chỉ cố định, đệm 6 giờ, shop lỗi thì dùng bản lưu (stale), chưa từng đọc được → null', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'shop-prices-'));
  try {
    let t = 1_000; let calls = 0; let ok = true;
    const fetchImpl = async (url, init) => {
      calls += 1;
      assert.equal(url, SHOP_PRICES_URL);
      assert.equal(init.redirect, 'error');
      if (!ok) throw new Error('mất mạng');
      return { ok: true, text: async () => page(GROUPS) };
    };
    const shop = createShopPrices({ cacheFile: join(dir, 'shop-prices.json'), fetchImpl, now: () => t });
    const a = await shop.get();
    assert.equal(a.stale, false);
    assert.equal(a.groups.length, 2);
    await shop.get();
    assert.equal(calls, 1, 'trong 6 giờ không đọc lại');
    t += 7 * 60 * 60 * 1000; ok = false;
    const b = await shop.get();
    assert.equal(b.stale, true);
    assert.equal(b.groups.length, 2);
    // Dashboard khởi động lại khi mất mạng: lấy bản đã lưu ra tệp.
    const fresh = createShopPrices({ cacheFile: join(dir, 'shop-prices.json'), fetchImpl, now: () => t });
    assert.equal((await fresh.get()).stale, true);
    const none = createShopPrices({ cacheFile: join(dir, 'khong-co.json'), fetchImpl, now: () => t });
    assert.equal(await none.get(), null);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
