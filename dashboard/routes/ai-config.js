// Khoá API & Model — chỉ Quản trị. Model: xem theo chức năng, đổi model chính (hiệu lực ngay, như /model), thử gọi.
// Khoá: xem trạng thái (4 ký tự cuối), kiểm tra, thay/gỡ (ghi .env hoặc config.yaml có .bak; cần khởi động lại trợ lý).
// Nhật ký chỉ ghi TÊN khoá, không bao giờ ghi giá trị.
import express from 'express';
import { requireAuth, requireRole } from '../lib/http-guards.js';
import { priceFor, SHOP_PRICES_PAGE } from '../lib/shop-prices.js';

export function aiConfigRoutes({ aiKeys, aiModels, agentConfig, mediaEngines, shopPrices, mainGateway, restartFlags, activity }) {
  const r = express.Router();
  const guard = [requireAuth, requireRole('admin')];
  const fail = (res, err, fallback) => {
    const status = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
    if (status !== 500) return res.status(status).json({ ok: false, error: err.message });
    console.error('[dashboard]', err?.message || err);
    return res.status(500).json({ ok: false, error: fallback });
  };
  const log = (req, action, detail) => { try { activity.append({ actor: req.user.username, action, detail }); } catch (e) { console.error('[dashboard] không ghi được Nhật ký:', e); } };

  r.get('/admin/ai/models', ...guard, async (req, res) => {
    try {
      let list = []; let listError = ''; let prices = {};
      try {
        const info = agentConfig.modelsInfo ? await agentConfig.modelsInfo() : (await agentConfig.models()).map((id) => ({ id }));
        list = info.map((m) => m.id);
        prices = Object.fromEntries(info.filter((m) => m.pricing).map((m) => [m.id, { ...m.pricing, name: m.name || '' }]));
      } catch (e) { listError = e.message; }
      // Cổng không trả giá (9router, API 2Anh): lấy giá công bố của shop 2Anh AI cho model khớp tên — nguồn ghi rõ.
      const shop = shopPrices && list.some((id) => !prices[id]) ? await shopPrices.get() : null;
      if (shop) for (const id of list) { const p = !prices[id] && priceFor(id, shop.groups); if (p) prices[id] = { ...p, name: 'Giá shop 2Anh AI' }; }
      const v = agentConfig.view();
      res.json({ ok: true, ...aiModels.view(), models: list, prices, listError, choices: v.choices, defaultModel: v.defaultModel });
    } catch (err) { fail(res, err, 'Chưa đọc được cấu hình model.'); }
  });
  // Bảng giá API 2Anh AI theo gói (khu vực Khoá API) + model nào cổng AI đang có để "Dùng làm model chính".
  r.get('/admin/ai/shop-prices', ...guard, async (req, res) => {
    try {
      const shop = shopPrices ? await shopPrices.get() : null;
      let models = [];
      try { models = await agentConfig.models(); } catch { /* cổng AI chưa trả danh sách — vẫn xem được giá */ }
      res.json({ ok: true, url: SHOP_PRICES_PAGE, groups: shop?.groups || [], updatedAt: shop?.updatedAt || '', fetchedAt: shop?.fetchedAt || 0, stale: Boolean(shop?.stale),
        current: agentConfig.view().model, models });
    } catch (err) { fail(res, err, 'Chưa đọc được bảng giá.'); }
  });
  // Cổng AI chính = API 2Anh AI: một khoá cho chat, việc phụ, dự phòng, vẽ ảnh (lib/main-gateway.js).
  if (mainGateway) {
    r.get('/admin/ai/gateway', ...guard, (req, res) => {
      try { res.json({ ok: true, ...mainGateway.view() }); } catch (err) { fail(res, err, 'Chưa đọc được cổng AI.'); }
    });
    r.post('/admin/ai/gateway/check', ...guard, async (req, res) => {
      try {
        const { models } = await mainGateway.check(req.body?.key);
        const shop = shopPrices ? await shopPrices.get() : null;
        const prices = Object.fromEntries(models.map((id) => [id, shop ? priceFor(id, shop.groups) : null]).filter(([, p]) => p));
        res.json({ ok: true, models, prices });
      } catch (err) { fail(res, err, 'Chưa kiểm tra được khoá.'); }
    });
    r.put('/admin/ai/gateway', ...guard, async (req, res) => {
      try {
        const { model, backups } = await mainGateway.apply({ key: req.body?.key, model: req.body?.model, backups: req.body?.backups });
        restartFlags?.mark('assistant', 'Cổng AI 2Anh');
        log(req, 'ai_gateway', [model, ...backups].join(', '));
        res.json({ ok: true, ...mainGateway.view() });
      } catch (err) { fail(res, err, 'Chưa chuyển được cổng AI — thử lại.'); }
    });
  }
  r.put('/admin/ai/model', ...guard, async (req, res) => {
    try {
      const before = agentConfig.view().model;
      if (await agentConfig.setModel(req.body?.model)) log(req, 'agent_model', `${before} → ${req.body.model}`);
      res.json({ ok: true, ...aiModels.view() });
    } catch (err) { fail(res, err, 'Chưa đổi được model — thử lại.'); }
  });
  r.post('/admin/ai/test', ...guard, async (req, res) => {
    try { res.json({ ok: true, ...(await aiModels.test(req.body?.model)) }); } catch (err) { fail(res, err, 'Chưa thử được model.'); }
  });

  r.get('/admin/ai/keys', ...guard, (req, res) => {
    try { res.json({ ok: true, ...aiKeys.list() }); } catch (err) { fail(res, err, 'Chưa đọc được danh sách khoá.'); }
  });
  r.put('/admin/ai/keys/:key', ...guard, (req, res) => {
    try {
      const key = String(req.params.key);
      const value = String(req.body?.value ?? '');
      if (aiKeys.set(key, value)) {
        if (aiKeys.needsRestart(key)) restartFlags?.mark('assistant', 'Khoá API');
        log(req, value ? 'ai_key_set' : 'ai_key_remove', key);
      }
      res.json({ ok: true, ...aiKeys.list() });
    } catch (err) { fail(res, err, 'Chưa lưu được khoá — thử lại.'); }
  });
  // Kho khoá dự phòng: thêm / dùng / đổi thứ tự / xoá / kiểm tra từng khoá. Plugin tự đổi khi khoá đang dùng lỗi.
  const poolAction = (path, action, fn) => r.post(path, ...guard, async (req, res) => {
    try {
      const out = await fn(req);
      if (action) log(req, action, String(req.params.key));
      res.json({ ok: true, ...(out && typeof out === 'object' ? out : {}), ...aiKeys.list() });
    } catch (err) { fail(res, err, 'Chưa làm được — thử lại.'); }
  });
  poolAction('/admin/ai/keys/:key/pool', 'ai_key_add', (req) => aiKeys.addBackup(String(req.params.key), req.body?.value, req.body?.label));
  poolAction('/admin/ai/keys/:key/pool/:id/activate', 'ai_key_activate', (req) => aiKeys.activate(String(req.params.key), String(req.params.id)));
  poolAction('/admin/ai/keys/:key/pool/:id/move', null, (req) => aiKeys.move(String(req.params.key), String(req.params.id), req.body?.dir));
  poolAction('/admin/ai/keys/:key/pool/:id/remove', 'ai_key_remove_backup', (req) => aiKeys.removeEntry(String(req.params.key), String(req.params.id)));
  poolAction('/admin/ai/keys/:key/pool/:id/test', null, async (req) => ({ result: await aiKeys.testEntry(String(req.params.key), String(req.params.id)) }));
  r.post('/admin/ai/keys/:key/test', ...guard, async (req, res) => {
    try { res.json({ ok: true, ...(await aiKeys.test(String(req.params.key))) }); } catch (err) { fail(res, err, 'Chưa kiểm tra được khoá.'); }
  });

  // Tạo ảnh: nguồn ảnh xếp ưu tiên (2Anh AI / 9router / ChatGPT). Plugin đọc lại tệp — áp dụng ngay.
  if (mediaEngines) {
    r.get('/admin/ai/media', ...guard, (req, res) => {
      try { res.json({ ok: true, ...mediaEngines.view() }); } catch (err) { fail(res, err, 'Chưa đọc được cài đặt tạo ảnh.'); }
    });
    r.put('/admin/ai/media', ...guard, (req, res) => {
      try {
        const { changedProviders } = mediaEngines.save(req.body?.settings);
        if (changedProviders) restartFlags?.mark('assistant', 'Tạo ảnh');
        log(req, 'media_engines', '');
        res.json({ ok: true, ...mediaEngines.view() });
      } catch (err) { fail(res, err, 'Chưa lưu được — thử lại.'); }
    });
    r.get('/admin/ai/media/models/:engine', ...guard, async (req, res) => {
      try { res.json({ ok: true, models: await mediaEngines.models(String(req.params.engine)) }); } catch (err) { fail(res, err, 'Chưa lấy được danh sách model.'); }
    });
    r.post('/admin/ai/media/test', ...guard, async (req, res) => {
      try { res.json({ ok: true, result: await mediaEngines.test(String(req.body?.kind || 'image'), String(req.body?.engine || '')) }); } catch (err) { fail(res, err, 'Chưa thử được.'); }
    });
    r.post('/admin/ai/media/draw', ...guard, async (req, res) => {
      try {
        const engine = String(req.body?.engine || '');
        const result = await mediaEngines.draw(engine);
        log(req, 'media_draw_test', engine);
        res.json({ ok: true, result });
      } catch (err) { fail(res, err, 'Chưa vẽ thử được.'); }
    });
  }
  return r;
}
