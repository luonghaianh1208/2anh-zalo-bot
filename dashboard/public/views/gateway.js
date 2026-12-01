// Cổng AI chính = API 2Anh AI (đầu tab Khoá API): dán một khoá shop → Kiểm tra → chọn model chính (kèm giá) và tối đa
// 3 model dự phòng → cả bot dùng API 2Anh cho trò chuyện, việc phụ, dự phòng và vẽ ảnh (lib/main-gateway.js).
import { useEffect, useState } from '../vendor/hooks.mjs';
import { api } from '../api.js';
import { html, Live, Spinner } from '../ui.js';
import { estimateCall, shortPrice } from '../model-price.js';

const MAX_BACKUPS = 3;

/** Model xếp rẻ trước (model không có giá xuống cuối, theo tên). */
export function sortByPrice(models, prices) {
  const est = (id) => (prices[id] ? estimateCall(prices[id]) : Infinity);
  return [...models].sort((a, b) => est(a) - est(b) || a.localeCompare(b));
}

/** Model chính chọn sẵn: model đang dùng nếu khoá gọi được, không thì model rẻ nhất. */
export function pickDefault(models, prices, current) {
  return models.includes(current) ? current : sortByPrice(models, prices)[0] || '';
}

export function GatewayBox({ onChanged }) {
  const [state, setState] = useState(null);
  const [key, setKey] = useState('');
  const [list, setList] = useState(null);     // { models, prices }
  const [model, setModel] = useState('');
  const [backups, setBackups] = useState([]);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState({});
  useEffect(() => { api('/api/admin/ai/gateway').then(setState).catch((e) => setMsg({ error: e.message })); }, []);
  async function check() {
    setBusy('check'); setMsg({}); setList(null);
    try {
      const r = await api('/api/admin/ai/gateway/check', { method: 'POST', body: { key } });
      setList(r);
      setModel(pickDefault(r.models, r.prices, state.model));
      setBackups(state.backups.filter((m) => r.models.includes(m)).slice(0, MAX_BACKUPS));
      setMsg({ ok: `Khoá dùng được — gọi được ${r.models.length} model.` });
    } catch (e) { setMsg({ error: e.message }); } finally { setBusy(''); }
  }
  async function apply() {
    if (!confirm(`Chuyển cả bot sang API 2Anh AI với model chính ${model}? Trò chuyện, việc phụ, dự phòng và vẽ ảnh đều dùng khoá này.`)) return;
    setBusy('apply'); setMsg({});
    try {
      const r = await api('/api/admin/ai/gateway', { method: 'PUT', body: { key, model, backups } });
      setState(r); setKey(''); setList(null);
      setMsg({ ok: `Đã chuyển sang API 2Anh AI — model chính ${r.model}. Khởi động lại trợ lý để áp dụng.` });
      onChanged?.();
    } catch (e) { setMsg({ error: e.message }); } finally { setBusy(''); }
  }
  const toggle = (m, on) => setBackups((b) => (on ? [...b, m].slice(0, MAX_BACKUPS) : b.filter((x) => x !== m)));
  if (!state) return html`<${Live} error=${msg.error} />${msg.error ? null : html`<${Spinner} />`}`;
  const sorted = list ? sortByPrice(list.models, list.prices) : [];
  const label = (m) => `${m}${list.prices[m] ? ` — ${shortPrice(list.prices[m])}` : ''}`;
  return html`<section class="media-key gateway-box" aria-labelledby="gw-h">
    <h3 id="gw-h">Cổng AI chính — API 2Anh AI</h3>
    <p class="small">${state.active
      ? html`Bot đang dùng <strong>API 2Anh AI</strong> cho mọi tác vụ · model chính <span class="mono">${state.model}</span>${state.backups.length ? html` · dự phòng <span class="mono">${state.backups.join(', ')}</span>` : ''}.`
      : 'Dán một khoá shop 2Anh AI là cả bot dùng API 2Anh: trò chuyện, việc phụ (tóm tắt, đọc ảnh…), model dự phòng và vẽ ảnh.'}</p>
    <${Live} error=${msg.error} ok=${msg.ok} />
    <div class="media-key-row">
      <label class="sr-only" for="gw-key">Khoá API 2Anh AI</label>
      <input id="gw-key" type="password" autocomplete="off" spellcheck="false" maxlength="512" value=${key}
        placeholder=${state.keySet ? 'Để trống = dùng khoá đã lưu' : 'Dán khoá API 2Anh AI'} onInput=${(e) => { setKey(e.currentTarget.value); setList(null); }} />
      <button type="button" class="btn btn-secondary btn-sm" disabled=${busy !== '' || (!key.trim() && !state.keySet)} onClick=${check}>${busy === 'check' ? 'Đang kiểm…' : 'Kiểm tra khoá'}</button>
    </div>
    ${list ? html`<div class="stack gateway-pick">
      <label class="field"><span>Model chính</span>
        <select value=${model} disabled=${busy !== ''} onChange=${(e) => { const v = e.currentTarget.value; setModel(v); setBackups((b) => b.filter((x) => x !== v)); }}>
          ${sorted.map((m) => html`<option key=${m} value=${m}>${label(m)}</option>`)}
        </select></label>
      <fieldset class="gateway-backups"><legend>Model dự phòng (tối đa ${MAX_BACKUPS}) — bot tự chuyển sang khi model chính lỗi</legend>
        ${sorted.filter((m) => m !== model).map((m) => html`<label key=${m} class="media-switch"><input type="checkbox" checked=${backups.includes(m)}
          disabled=${busy !== '' || (!backups.includes(m) && backups.length >= MAX_BACKUPS)} onChange=${(e) => toggle(m, e.currentTarget.checked)} /> ${label(m)}</label>`)}
      </fieldset>
      <p><button type="button" class="btn btn-primary btn-sm" disabled=${busy !== '' || !model} onClick=${apply}>${busy === 'apply' ? 'Đang chuyển…' : 'Dùng API 2Anh AI cho mọi tác vụ'}</button></p>
    </div>` : null}
    <p class="muted small">Giọng đọc, nghe giọng nói và trí nhớ dài hạn có cấu hình riêng, không đổi ở đây. Xem giá từng model ở mục Bảng giá API 2Anh AI bên dưới.</p>
  </section>`;
}
