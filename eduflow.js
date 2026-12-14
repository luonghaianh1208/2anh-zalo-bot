/**
 * Client EduFlow: liên kết nhóm Zalo với lớp, báo nhịp tim, đồng bộ nhóm/thành viên
 * và gửi hàng đợi tin nhắn của EduFlow ra nhóm.
 *
 * Module này không tự nối vào bot-handler/server: mọi thứ cần từ bên ngoài
 * (sendText, acquire, api, listGroups) được truyền vào.
 */

import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'fs';
import { writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { randomBytes } from 'crypto';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
// Khớp findLinkCode phía EduFlow: LK + tối đa 3 phân cách + 6 ký tự, có ranh giới hai phía.
const LINK_CODE_RE = new RegExp(`(?<![A-Z0-9])LK[\\s._-]{0,3}([${CODE_ALPHABET}]{6})(?![A-Z0-9])`);
// Nhóm chưa liên kết (nhóm cộng đồng): chỉ coi là mã khi CẢ tin là đúng một mã (spec §7.1),
// để câu như "ai có lk camera không" vẫn đi Hermes và bot không trả lời "Mã không đúng…".
const EXACT_LINK_CODE_RE = new RegExp(`^LK[\\s._-]{0,3}([${CODE_ALPHABET}]{6})$`);

const MAX_TEXT_LEN = 60;
const CLAIM_LIMIT = 5;
const MIN_SEND_GAP_MS = 3000;
const MAX_SENDS_PER_WINDOW = 10;
const SEND_WINDOW_MS = 60_000;
const BACKOFF_START_MS = 5000;
const BACKOFF_MAX_MS = 300_000;
const LOG_THROTTLE_MS = 60_000;
const FETCH_TIMEOUT_MS = 15_000;
const FAIL_REPLY_COOLDOWN_MS = 60_000;
const MEMBERS_CAP = 200;
const MAX_MENTIONS = 30;
const HEARTBEAT_EVERY_MS = 60_000;
const CLAIM_EVERY_MS = 5_000; // 12 lần/phút, dưới giới hạn 120 lần/phút của EduFlow
const SYNC_EVERY_MS = 30 * 60_000;
const THREAD_GROUP = 1;

/** Ảnh bill: tối đa 1 lần gọi /bills mỗi người mỗi 10 giây (spec §5.2). */
const BILL_MIN_GAP_MS = 10_000;
/** Ảnh trong tin gửi đi: tải về tối đa 15 s, ≤ 5 MB. */
const IMAGE_DOWNLOAD_TIMEOUT_MS = 15_000;
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Lọc rẻ trước khi gọi EduFlow: chỉ tin có một trong các từ khoá này mới có thể là lệnh
 * điểm danh/BTVN. Luật thật nằm ở EduFlow (`parseCommand`); đây chỉ để không gọi API cho
 * mọi câu chuyện phiếm trong nhóm.
 */
const COMMAND_KEYWORDS = ['vang', 'nghi', 'chua lam', 'khong lam', 'thieu', 'kp', 'cp', 'du'];

/** Bỏ dấu tiếng Việt + chữ thường để so từ khoá. */
export function stripDiacritics(s) {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();
}

/** Tin này có thể là lệnh điểm danh/BTVN không (chỉ là lọc rẻ; luật thật nằm ở EduFlow). */
export function looksLikeCommand(text) {
  const s = stripDiacritics(text);
  if (!s.trim()) return false;
  return COMMAND_KEYWORDS.some((k) => new RegExp(`(^|[^a-z0-9])${k}([^a-z0-9]|$)`).test(s));
}

const REPLIES = {
  invalid_code: 'Mã không đúng hoặc đã hết hạn. Thầy/cô lấy mã mới trên trang lớp nhé.',
  group_taken: 'Nhóm này đang liên kết với một lớp khác. Thầy/cô gỡ liên kết cũ trên EduFlow trước nhé.',
  center_inactive: 'Trung tâm đang tạm khoá trên EduFlow nên chưa liên kết được.',
};

function findLinkCode(text) {
  const s = String(text ?? '');
  if (s.trim().length > MAX_TEXT_LEN) return null;
  const m = s.toUpperCase().match(LINK_CODE_RE);
  return m ? `LK${m[1]}` : null;
}

function findExactLinkCode(text) {
  const m = String(text ?? '').trim().toUpperCase().match(EXACT_LINK_CODE_RE);
  return m ? `LK${m[1]}` : null;
}

/** Ghép text + các @Tên; pos/len tính trên chính chuỗi cuối (theo .length, như zalo-welcome). */
export function buildOutboxMessage(text, rawMentions) {
  const list = (Array.isArray(rawMentions) ? rawMentions : [])
    .filter((m) => m && m.uid != null && m.uid !== '')
    .slice(0, MAX_MENTIONS);
  let out = String(text ?? '');
  if (!list.length) return { text: out, mentions: [] };
  if (out) out += '\n';
  const mentions = [];
  list.forEach((m, i) => {
    if (i) out += ' ';
    const tag = `@${String(m.name || '').trim() || m.uid}`;
    mentions.push({ pos: out.length, len: tag.length, uid: String(m.uid) });
    out += tag;
  });
  return { text: out, mentions };
}

export function createEduflow({
  env = process.env,
  fetchImpl = globalThis.fetch,
  api,
  selfUid = '',
  sendText,
  acquire = async () => {},
  onBotJoined = () => {},
  now = Date.now,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  dataFile = 'data/eduflow-groups.json',
  log = console,
  tempDir = tmpdir(),
} = {}) {
  const baseUrl = String(env.EDUFLOW_API_URL || '').trim().replace(/\/+$/, '');
  const apiKey = String(env.EDUFLOW_API_KEY || '').trim();
  const enabled = Boolean(baseUrl && apiKey);
  const version = String(env.npm_package_version || 'unknown').slice(0, 50);
  const self = String(selfUid || '');

  let linked = new Set();
  /** Nhóm → danh sách UID Zalo của giáo viên/trợ giảng lớp đó (từ heartbeat). */
  let staffByGroup = new Map();
  let groupCount = 0;
  let failures = 0;
  let blockedUntil = 0;
  let authBlocked = false;
  const lastLogAt = new Map();
  let lastFailPermanent = false;
  let lastSendAt = -Infinity;
  const sendTimes = [];
  const pendingResults = [];
  let draining = false;
  let timers = [];
  const failReplyAt = new Map();
  /** Lần cuối mỗi người gửi ảnh được gọi /bills. */
  const lastBillAt = new Map();

  if (enabled) {
    try {
      if (existsSync(dataFile)) {
        const saved = JSON.parse(readFileSync(dataFile, 'utf8'));
        linked = new Set((saved?.linkedGroupIds || []).map(String));
        staffByGroup = new Map(
          (Array.isArray(saved?.groups) ? saved.groups : [])
            .filter((g) => g && g.id != null)
            .map((g) => [String(g.id), new Set((g.staffUids || []).map(String))]),
        );
      }
    } catch (err) {
      log.warn?.(`[eduflow] không đọc được cache nhóm: ${err?.message || err}`);
    }
  }

  function logThrottled(level, msg, key = 'general') {
    const t = now();
    if (t - (lastLogAt.get(key) ?? -Infinity) < LOG_THROTTLE_MS) return;
    lastLogAt.set(key, t);
    log[level]?.(`[eduflow] ${msg}`);
  }

  function saveCache() {
    try {
      mkdirSync(dirname(dataFile), { recursive: true });
      const tmp = `${dataFile}.tmp`;
      writeFileSync(tmp, JSON.stringify({
        linkedGroupIds: [...linked],
        // `groups` là khoá mới của 4B; sidecar 4A đọc `linkedGroupIds` nên bỏ qua được.
        groups: [...staffByGroup].map(([id, uids]) => ({ id, staffUids: [...uids] })),
        savedAt: now(),
      }));
      renameSync(tmp, dataFile);
    } catch (err) {
      log.warn?.(`[eduflow] không ghi được cache nhóm: ${err?.message || err}`);
    }
  }

  function fail() {
    const delay = Math.min(BACKOFF_MAX_MS, BACKOFF_START_MS * 2 ** failures);
    failures += 1;
    blockedUntil = now() + delay;
  }

  /** POST JSON. Trả dữ liệu đã parse, hoặc null nếu lỗi / đang chờ lùi. */
  async function post(path, body, { force = false } = {}) {
    if (!enabled) return null;
    lastFailPermanent = false;
    if (authBlocked && !force) return null;
    if (now() < blockedUntil) return null;
    let res;
    try {
      res = await fetchImpl(`${baseUrl}/api/bot/v1${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
    } catch (err) {
      fail(); // gồm cả quá 15 s (TimeoutError) — coi như lỗi mạng tạm thời
      logThrottled('warn', `lỗi mạng khi gọi ${path}: ${err?.message || err}`);
      return null;
    }
    if (res.status === 401) {
      authBlocked = true;
      logThrottled('error', 'khoá EduFlow sai hoặc đã bị thu hồi — ngừng gọi cho đến lần heartbeat sau', 'auth');
      return null;
    }
    if (res.status === 429 || res.status >= 500) {
      fail();
      logThrottled('warn', `EduFlow trả ${res.status} ở ${path}, sẽ thử lại sau`);
      return null;
    }
    if (!res.ok) {
      lastFailPermanent = true;
      logThrottled('warn', `EduFlow từ chối ${path}: ${res.status}`);
      return null;
    }
    failures = 0;
    authBlocked = false;
    try {
      return await res.json();
    } catch {
      return {};
    }
  }

  async function fetchMembers(groupId) {
    if (!api?.getGroupInfo || !api?.getGroupMembersInfo) return [];
    const info = await api.getGroupInfo([groupId]);
    const group = info?.gridInfoMap?.[groupId] || {};
    const ids = (group.memVerList || [])
      .map((e) => String(e).replace(/_\d+$/, ''))
      .filter((id) => /^\d{1,40}$/.test(id) && id !== self) // bot không phải thành viên cần ghép phụ huynh
      .slice(0, MEMBERS_CAP);
    if (!ids.length) return [];
    const profiles = (await api.getGroupMembersInfo(ids))?.profiles || {};
    return ids.map((uid) => ({
      uid,
      name: String(profiles[uid]?.displayName || profiles[uid]?.zaloName || '').slice(0, 200),
    }));
  }

  async function syncMembers(groupId) {
    try {
      const members = await fetchMembers(groupId);
      if (!members.length) return;
      await post('/groups/members', { groupId: String(groupId), members });
    } catch (err) {
      logThrottled('warn', `không đồng bộ được thành viên nhóm ${groupId}: ${err?.message || err}`);
    }
  }

  /**
   * Trả `false` khi tin ở nhóm chưa liên kết hoá ra không phải mã thật (EduFlow báo mã sai hoặc không trả lời):
   * bot im lặng và nơi gọi xử lý tin như tin thường, vì "lk camera" trùng định dạng mã. Còn lại trả `true`.
   */
  async function handleGroupMessage({ threadId, senderUid, senderName, content, groupName } = {}) {
    if (!enabled) return false;
    const groupId = String(threadId);
    const wasLinked = linked.has(groupId);
    // Nhóm đã liên kết: tin nào cũng tới đây, giữ cách nhận mã cũ. Nhóm khác: chỉ khi cả tin là mã.
    const code = wasLinked ? findLinkCode(content) : findExactLinkCode(content);
    if (!code) return wasLinked;
    const data = await post('/groups/link', {
      groupId,
      groupName: String(groupName || groupId).slice(0, 200),
      code,
      senderUid: String(senderUid),
      senderName: String(senderName || '').slice(0, 200),
    });
    if (!data) return wasLinked;
    if (!wasLinked && !data.ok && data.reason === 'invalid_code') return false;
    let reply;
    if (data.ok) {
      reply = `✅ Đã liên kết nhóm với lớp ${data.className} trên EduFlow.`;
      linked.add(groupId);
      saveCache();
    } else {
      reply = REPLIES[data.reason];
      // Tối đa một câu báo lỗi mỗi nhóm mỗi 60 s, tránh bot spam khi có người gửi mã sai liên tục.
      if (reply) {
        const t = now();
        if (t - (failReplyAt.get(groupId) ?? -Infinity) < FAIL_REPLY_COOLDOWN_MS) reply = null;
        else {
          failReplyAt.set(groupId, t);
          if (failReplyAt.size > 500) failReplyAt.delete(failReplyAt.keys().next().value);
        }
      }
    }
    if (reply) {
      try {
        await acquire();
        await sendText({ threadId: groupId, threadType: THREAD_GROUP, text: reply, mentions: [] });
      } catch (err) {
        log.warn?.(`[eduflow] không gửi được phản hồi liên kết: ${err?.message || err}`);
      }
    }
    if (data.ok) await syncMembers(groupId);
    return true;
  }

  /**
   * Lệnh chữ trong nhóm đã liên kết: chỉ khi người gửi là giáo viên/trợ giảng của lớp VÀ tin
   * có từ khoá điểm danh/BTVN. Trả `true` khi đã xử lý (kể cả khi bot quyết định im lặng).
   *
   * Không phải staff → **không gọi API** (Review Focus 2 ở phía EduFlow vẫn là chốt chặn cuối).
   */
  async function handleStaffCommand({ threadId, senderUid, senderName, text } = {}) {
    if (!enabled) return false;
    const groupId = String(threadId);
    if (!linked.has(groupId)) return false;
    const staff = staffByGroup.get(groupId);
    if (!staff || !staff.has(String(senderUid))) return false;
    if (!looksLikeCommand(text)) return false;

    const data = await post('/commands/text', {
      groupId,
      senderUid: String(senderUid),
      senderName: String(senderName || '').slice(0, 200),
      text: String(text ?? '').slice(0, 2000),
    });
    if (!data) return true;
    if (data.handled !== true) return true;
    if (data.reply) await replyInGroup(groupId, data.reply);
    return true;
  }

  /** Gửi một câu trả lời của bot vào nhóm; lỗi gửi chỉ ghi log, không ném ra. */
  async function replyInGroup(groupId, text) {
    try {
      await acquire();
      await sendText({ threadId: groupId, threadType: THREAD_GROUP, text: String(text), mentions: [] });
    } catch (err) {
      log.warn?.(`[eduflow] không gửi được câu trả lời: ${err?.message || err}`);
    }
  }

  /**
   * Ảnh trong nhóm đã liên kết (bất kỳ ai) → /bills để EduFlow đọc bill.
   * Tối đa một lần gọi mỗi người mỗi 10 giây để một người gửi cả album không thành chục lần.
   */
  async function handleGroupImage({ threadId, senderUid, senderName, imageUrl } = {}) {
    if (!enabled) return false;
    const groupId = String(threadId);
    if (!linked.has(groupId)) return false;
    const url = String(imageUrl || '');
    if (!/^https?:\/\//i.test(url)) return false;

    const who = String(senderUid);
    const t = now();
    if (t - (lastBillAt.get(who) ?? -Infinity) < BILL_MIN_GAP_MS) return true;
    lastBillAt.set(who, t);
    if (lastBillAt.size > 2000) {
      for (const [k, at] of lastBillAt) {
        if (t - at >= BILL_MIN_GAP_MS) lastBillAt.delete(k);
      }
    }

    const data = await post('/bills', {
      groupId,
      senderUid: who,
      senderName: String(senderName || '').slice(0, 200),
      imageUrl: url.slice(0, 2000),
    });
    if (data?.handled === true && data.reply) await replyInGroup(groupId, data.reply);
    return true;
  }

  async function onGroupEvent(event) {
    if (!enabled || !event) return;
    const type = event.type;
    if (type !== 'join' && type !== 'leave' && type !== 'remove_member') return;
    const groupId = String(event.threadId || event.data?.groupId || '');
    if (!/^\d{1,40}$/.test(groupId)) return;
    const members = (event.data?.updateMembers || [])
      .map((m) => ({ uid: String(m?.id ?? ''), name: String(m?.dName ?? '').trim().slice(0, 200) }))
      .filter((m) => /^\d{1,40}$/.test(m.uid));
    const selfIn = Boolean(self) && members.some((m) => m.uid === self);
    const others = members.filter((m) => m.uid !== self).slice(0, 500);
    const groupName = event.data?.groupName ? String(event.data.groupName).slice(0, 200) : undefined;

    if (selfIn) {
      const botType = type === 'join' ? 'bot_joined' : 'bot_left';
      await post('/groups/event', { groupId, ...(groupName ? { groupName } : {}), type: botType });
      if (botType === 'bot_joined') {
        try { onBotJoined(groupId); } catch { /* chỉ là xoá đệm */ }
        await syncMembers(groupId);
      }
      else if (linked.delete(groupId)) saveCache();
      return;
    }
    if (!others.length) return;
    await post('/groups/event', {
      groupId,
      ...(groupName ? { groupName } : {}),
      type: type === 'join' ? 'members_joined' : 'members_left',
      members: others,
    });
  }

  async function heartbeat() {
    if (!enabled) return;
    const data = await post('/heartbeat', { zaloUid: self, version, groupCount }, { force: true });
    if (!data || !Array.isArray(data.linkedGroupIds)) return;
    linked = new Set(data.linkedGroupIds.map(String));
    // `groups[].staffUids`: chỉ sidecar 4B dùng, sidecar 4A gửi/đọc thiếu khoá này vẫn chạy.
    staffByGroup = new Map(
      (Array.isArray(data.groups) ? data.groups : [])
        .filter((g) => g && g.id != null)
        .map((g) => [String(g.id), new Set((g.staffUids || []).map(String))]),
    );
    saveCache();
  }

  async function syncGroups(listGroups) {
    if (!enabled || typeof listGroups !== 'function') return;
    let list;
    try {
      list = await listGroups();
    } catch (err) {
      logThrottled('warn', `không lấy được danh sách nhóm: ${err?.message || err}`);
      return;
    }
    const groups = (Array.isArray(list) ? list : [])
      .filter((g) => g && /^\d{1,40}$/.test(String(g.id)))
      .map((g) => ({
        id: String(g.id),
        name: String(g.name ?? '').slice(0, 200),
        memberCount: Math.max(0, Math.trunc(Number(g.memberCount ?? g.members) || 0)),
      }));
    groupCount = groups.length;
    if (!groups.length) return; // server từ chối danh sách rỗng
    await post('/groups/sync', { groups });
  }

  async function flushResults() {
    while (pendingResults.length) {
      const data = await post('/outbox/result', pendingResults[0]);
      if (!data) {
        if (!lastFailPermanent) return;
        const dropped = pendingResults[0];
        log.warn?.(`[eduflow] bỏ báo kết quả tin ${dropped.id}: EduFlow từ chối vĩnh viễn`);
      }
      pendingResults.shift();
    }
  }

  async function reportResult(result) {
    if (pendingResults.length < 50) pendingResults.push(result);
    await flushResults();
  }

  async function paceSend() {
    const gap = lastSendAt + MIN_SEND_GAP_MS - now();
    if (gap > 0) await sleep(gap);
    while (true) {
      const t = now();
      while (sendTimes.length && t - sendTimes[0] >= SEND_WINDOW_MS) sendTimes.shift();
      if (sendTimes.length < MAX_SENDS_PER_WINDOW) break;
      await sleep(sendTimes[0] + SEND_WINDOW_MS - t);
    }
    await acquire();
    lastSendAt = now();
    sendTimes.push(lastSendAt);
  }

  /**
   * Tải ảnh của một tin trong hàng đợi về thư mục tạm của hệ điều hành.
   * Trả đường dẫn tệp, hoặc null khi tải lỗi / quá lớn (khi đó gửi chữ không ảnh).
   */
  async function downloadImage(url) {
    const src = String(url || '');
    if (!/^https:\/\//i.test(src)) return null;
    let res;
    try {
      res = await fetchImpl(src, { signal: AbortSignal.timeout(IMAGE_DOWNLOAD_TIMEOUT_MS) });
    } catch (err) {
      log.warn?.(`[eduflow] không tải được ảnh tin trong hàng đợi: ${err?.message || err}`);
      return null;
    }
    if (!res?.ok) return null;
    let buf;
    try {
      buf = Buffer.from(await res.arrayBuffer());
    } catch {
      return null;
    }
    if (!buf.length || buf.length > IMAGE_MAX_BYTES) return null;
    const file = join(tempDir, `eduflow-${now()}-${randomBytes(6).toString('hex')}.img`);
    try {
      await writeFile(file, buf);
    } catch (err) {
      log.warn?.(`[eduflow] không ghi được ảnh tạm: ${err?.message || err}`);
      return null;
    }
    return file;
  }

  async function drainOutbox() {
    if (!enabled || draining) return 0;
    draining = true;
    try {
      await flushResults();
      const data = await post('/outbox/claim', { limit: CLAIM_LIMIT });
      const messages = Array.isArray(data?.messages) ? data.messages : [];
      let done = 0;
      for (const msg of messages) {
        const { text, mentions } = buildOutboxMessage(msg.text, msg.mentions);
        let attachmentPath = null;
        let result;
        try {
          await paceSend();
          if (msg.imageUrl) {
            attachmentPath = await downloadImage(msg.imageUrl);
            // Tải ảnh lỗi không phải lỗi gửi: vẫn gửi phần chữ và báo ok.
            if (!attachmentPath) logThrottled('warn', 'không tải được ảnh, gửi tin không kèm ảnh', 'image');
          }
          await sendText({
            threadId: String(msg.threadId),
            threadType: msg.threadType,
            text,
            mentions,
            ...(attachmentPath ? { attachmentPath } : {}),
          });
          result = { id: msg.id, ok: true };
        } catch (err) {
          result = { id: msg.id, ok: false, error: String(err?.message || err).slice(0, 500) };
        } finally {
          if (attachmentPath) {
            try { unlinkSync(attachmentPath); } catch { /* tệp tạm, không quan trọng */ }
          }
        }
        await reportResult(result);
        done += 1;
      }
      return done;
    } finally {
      draining = false;
    }
  }

  function start({ listGroups } = {}) {
    if (!enabled || timers.length) return;
    const guard = (fn) => () => { Promise.resolve().then(fn).catch((err) => logThrottled('warn', `lỗi tác vụ nền: ${err?.message || err}`)); };
    const every = (fn, ms) => {
      const t = setInterval(guard(fn), ms);
      t.unref?.();
      timers.push(t);
    };
    guard(async () => { await syncGroups(listGroups); await heartbeat(); await drainOutbox(); })();
    every(heartbeat, HEARTBEAT_EVERY_MS);
    every(drainOutbox, CLAIM_EVERY_MS);
    every(() => syncGroups(listGroups), SYNC_EVERY_MS);
  }

  function stop() {
    for (const t of timers) clearInterval(t);
    timers = [];
  }

  return {
    enabled,
    isLinked: (groupId) => enabled && linked.has(String(groupId)),
    isLinkCode: (text) => findExactLinkCode(text) !== null,
    handleGroupMessage,
    handleStaffCommand,
    handleGroupImage,
    onGroupEvent,
    heartbeat,
    syncGroups,
    drainOutbox,
    start,
    stop,
    state: () => ({
      backoffMs: failures ? Math.min(BACKOFF_MAX_MS, BACKOFF_START_MS * 2 ** (failures - 1)) : 0,
      blockedUntil,
      authBlocked,
      staffUids: (groupId) => [...(staffByGroup.get(String(groupId)) ?? [])],
    }),
  };
}
