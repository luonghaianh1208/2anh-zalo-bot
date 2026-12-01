// Bảng giá API 2Anh AI (tab Khoá API): giá công bố của shop theo gói, lọc, rẻ trước; model nào cổng AI đang có thì
// "Dùng làm model chính" (như đổi model ở tab Model AI). Model chưa có trong cổng: thêm vào 9router/combo trước.
import { useEffect, useState } from '../vendor/hooks.mjs';
import { api } from '../api.js';
import { html, Live, Spinner } from '../ui.js';
import { fold } from '../fold.js';
import { TYPICAL_CALL, priceRows, vnd } from '../model-price.js';

/** Tên model trong cổng AI ứng với model của shop: đúng tên (cổng là API 2Anh) hoặc `2anh/<tên>` (9router). */
export function gatewayId(id, models) {
  if (models.includes(id)) return id;
  return models.includes(`2anh/${id}`) ? `2anh/${id}` : null;
}

/** Ô giá: theo token (kèm giá theo lượt nếu shop có cả hai) hoặc theo lượt. */
export function priceCell(p) {
  if (p.unit === 'request') return `${vnd(p.perRequest)} / lượt`;
  return `vào ${vnd(p.input)} · ra ${vnd(p.output)} / 1 triệu token${p.perRequest ? ` — hoặc ${vnd(p.perRequest)} / lượt` : ''}`;
}

export function ShopPrices({ onChanged }) {
  const [data, setData] = useState(null);
  const [group, setGroup] = useState('');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState({});
  useEffect(() => {
    api('/api/admin/ai/shop-prices').then((d) => { setData(d); setGroup((d.groups.find((g) => g.isDefault) || d.groups[0])?.name || ''); })
      .catch((e) => setMsg({ error: e.message }));
  }, []);
  async function use(model) {
    setBusy(model); setMsg({});
    try {
      await api('/api/admin/ai/model', { method: 'PUT', body: { model } });
      setData((d) => ({ ...d, current: model }));
      setMsg({ ok: `Đã đổi model chính sang ${model} — có hiệu lực từ tin nhắn tiếp theo.` });
      onChanged?.();
    } catch (e) { setMsg({ error: e.message }); } finally { setBusy(''); }
  }
  if (!data) return html`<${Live} error=${msg.error} />${msg.error ? null : html`<${Spinner} />`}`;
  const link = html`<a href=${data.url} target="_blank" rel="noopener">trang bảng giá của shop</a>`;
  if (!data.groups.length) return html`<p class="muted small">Chưa đọc được bảng giá 2Anh AI — xem ở ${link}.</p>`;
  const g = data.groups.find((x) => x.name === group) || data.groups[0];
  const rows = priceRows(Object.fromEntries(g.items.map((it) => [it.id, it.price])), { q, fold });
  const tags = Object.fromEntries(g.items.map((it) => [it.id, it.tags || []]));
  const when = data.updatedAt ? new Date(data.updatedAt) : null;
  return html`<${Live} error=${msg.error} ok=${msg.ok} />
    <div class="row shop-groups" role="group" aria-label="Gói">${data.groups.map((x) => html`<button type="button" key=${x.name}
      class="btn btn-secondary btn-sm chip" aria-pressed=${x.name === g.name ? 'true' : 'false'} onClick=${() => setGroup(x.name)}>${x.name} <small class="muted">${x.items.length}</small></button>`)}</div>
    ${g.note ? html`<p class="small">${g.note}</p>` : null}
    <p class="muted small">Giá shop công bố, tính bằng đồng. "≈ Mỗi lượt" ước tính một lần bot gọi model (khoảng
      ${new Intl.NumberFormat('vi-VN').format(TYPICAL_CALL.input)} token vào, ${TYPICAL_CALL.output} token trả lời). Khoá mua ở gói nào chỉ gọi được model của gói đó.
      ${when && !Number.isNaN(when.getTime()) ? ` Giá cập nhật ${when.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })}.` : ''}
      ${data.stale ? ' Đang hiện bản lưu lần trước vì chưa đọc lại được shop.' : ''} Chi tiết ở ${link}.</p>
    <input type="search" aria-label="Lọc model" placeholder="Lọc, vd. deepseek, claude, gpt" value=${q} onInput=${(e) => setQ(e.currentTarget.value)} />
    <div class="table-wrap price-wrap"><table class="table table-cards price-table">
      <thead><tr><th scope="col">Model</th><th scope="col">Giá</th><th scope="col" class="num">≈ Mỗi lượt</th><th scope="col"><span class="sr-only">Chọn</span></th></tr></thead>
      <tbody>${rows.map((r) => {
        const gw = gatewayId(r.id, data.models);
        return html`<tr key=${r.id} class=${gw && gw === data.current ? 'is-current' : ''}>
          <td data-label="Model"><strong class="mono">${r.id}</strong>${tags[r.id].map((t) => html` <span key=${t} class="badge badge-idle">${t}</span>`)}</td>
          <td data-label="Giá">${priceCell(r.p)}</td>
          <td data-label="≈ Mỗi lượt" class="num">${vnd(r.est)}</td>
          <td data-label="">${!gw ? html`<small class="muted">Chưa có trong cổng AI</small>`
            : gw === data.current ? html`<span class="badge badge-ok">Đang dùng</span>`
            : html`<button type="button" class="btn btn-secondary btn-sm" disabled=${busy !== ''} onClick=${() => use(gw)}>${busy === gw ? 'Đang đổi…' : 'Dùng làm model chính'}</button>`}</td>
        </tr>`;
      })}</tbody></table></div>
    ${rows.length ? null : html`<p class="muted">Không có model nào khớp.</p>`}`;
}
