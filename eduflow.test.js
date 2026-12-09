import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { createEduflow } from './eduflow.js';

const GROUP = '7234567890123456789';
const ENV = { EDUFLOW_API_URL: 'https://eduflow.test', EDUFLOW_API_KEY: 'efb_' + 'x'.repeat(40) };

function jsonRes(body, status = 200) {
  return { status, ok: status >= 200 && status < 300, json: async () => body };
}

function setup({ routes = {}, env = ENV, dataFile, extra = {} } = {}) {
  const calls = [];
  const sent = [];
  const sleeps = [];
  let t = 1_000_000;
  const fetchImpl = async (url, init) => {
    const path = url.replace('https://eduflow.test/api/bot/v1', '');
    const body = JSON.parse(init.body);
    calls.push({ path, body, headers: init.headers });
    const handler = routes[path];
    if (!handler) return jsonRes({ result: 'ok' });
    return typeof handler === 'function' ? handler(body) : handler;
  };
  const dir = mkdtempSync(join(tmpdir(), 'eduflow-'));
  const eduflow = createEduflow({
    env,
    fetchImpl,
    selfUid: '99',
    sendText: async (m) => { sent.push({ ...m, at: t }); },
    acquire: async () => { calls.push({ path: 'acquire' }); },
    now: () => t,
    sleep: async (ms) => { sleeps.push(ms); t += ms; },
    dataFile: dataFile || join(dir, 'groups.json'),
    log: { warn() {}, error() {}, log() {} },
    ...extra,
  });
  return { eduflow, calls, sent, sleeps, dir, advance: (ms) => { t += ms; }, clock: () => t };
}

test('thiếu EDUFLOW_API_KEY → enabled=false, isLinked=false', async () => {
  const { eduflow, calls } = setup({ env: { EDUFLOW_API_URL: 'https://eduflow.test' } });
  assert.equal(eduflow.enabled, false);
  assert.equal(eduflow.isLinked(GROUP), false);
  await eduflow.heartbeat();
  assert.equal(await eduflow.drainOutbox(), 0);
  assert.equal(calls.length, 0);
});

test('isLinkCode: chỉ true khi cả tin là đúng một mã; chuỗi 61 ký tự false', () => {
  const { eduflow } = setup();
  assert.equal(eduflow.isLinkCode('mã lớp: lk 7k3q9a ạ'), false);
  assert.equal(eduflow.isLinkCode('ai có lk camera không'), false);
  assert.equal(eduflow.isLinkCode('LK 7K3Q9A'), true);
  assert.equal(eduflow.isLinkCode('  lk-7k3q9a \n'), true);
  assert.equal(eduflow.isLinkCode('LK7K3Q9A'), true);
  assert.equal(eduflow.isLinkCode('LK7K3Q9AB'), false);
  assert.equal(eduflow.isLinkCode('LK7K3Q0A'), false); // 0 không thuộc bảng ký tự
  assert.equal(eduflow.isLinkCode('xin chào cả nhóm'), false);
  const long = 'LK7K3Q9A cả nhóm nhớ nộp bài nhé ' + 'a'.repeat(28);
  assert.equal(eduflow.isLinkCode('LK7K3Q9A ' + 'x'.repeat(52)), false);
  assert.equal(long.length, 61);
  assert.equal(eduflow.isLinkCode(long), false);
});

test('heartbeat lưu linkedGroupIds, đọc lại từ file ở instance mới', async () => {
  const { eduflow, calls, dir } = setup({ routes: { '/heartbeat': jsonRes({ linkedGroupIds: [GROUP] }) } });
  assert.equal(eduflow.isLinked(GROUP), false);
  await eduflow.heartbeat();
  assert.equal(eduflow.isLinked(GROUP), true);
  assert.equal(typeof calls[0].body.zaloUid, 'string');
  assert.equal(calls[0].headers.authorization, ENV.EDUFLOW_API_KEY ? `Bearer ${ENV.EDUFLOW_API_KEY}` : '');
  const file = join(dir, 'groups.json');
  assert.ok(existsSync(file));
  assert.ok(!existsSync(`${file}.tmp`));
  const again = setup({ dataFile: file }).eduflow;
  assert.equal(again.isLinked(GROUP), true);
});

const msg = (content) => ({ threadId: GROUP, senderUid: '123', senderName: 'Cô Lan', content, groupName: 'Lớp Hoá' });

test('handleGroupMessage có mã, ok → gửi câu thành công, cache và đồng bộ thành viên', async () => {
  const api = {
    getGroupInfo: async () => ({ gridInfoMap: { [GROUP]: { memVerList: ['111_0', '222_0'] } } }),
    getGroupMembersInfo: async () => ({ profiles: { 111: { displayName: 'An' }, 222: { zaloName: 'Bình' } } }),
  };
  const { eduflow, calls, sent } = setup({
    routes: { '/groups/link': jsonRes({ ok: true, className: 'Hoá 12A' }) },
    extra: { api },
  });
  await eduflow.handleGroupMessage(msg('lk 7k3q9a'));
  assert.deepEqual(calls[0].body, {
    groupId: GROUP, groupName: 'Lớp Hoá', code: 'LK7K3Q9A', senderUid: '123', senderName: 'Cô Lan',
  });
  assert.equal(sent[0].text, '✅ Đã liên kết nhóm với lớp Hoá 12A trên EduFlow.');
  assert.equal(sent[0].threadId, GROUP);
  assert.equal(eduflow.isLinked(GROUP), true);
  const members = calls.find((c) => c.path === '/groups/members');
  assert.deepEqual(members.body, { groupId: GROUP, members: [{ uid: '111', name: 'An' }, { uid: '222', name: 'Bình' }] });
});

test('đồng bộ thành viên bỏ chính bot khỏi danh sách', async () => {
  const api = {
    getGroupInfo: async () => ({ gridInfoMap: { [GROUP]: { memVerList: ['111_0', '99_0'] } } }),
    getGroupMembersInfo: async () => ({ profiles: { 111: { displayName: 'An' }, 99: { displayName: 'Uyển Nhi' } } }),
  };
  const { eduflow, calls } = setup({
    routes: { '/groups/link': jsonRes({ ok: true, className: 'Hoá 12A' }) },
    extra: { api },
  });
  await eduflow.handleGroupMessage(msg('lk 7k3q9a'));
  const members = calls.find((c) => c.path === '/groups/members');
  assert.deepEqual(members.body.members, [{ uid: '111', name: 'An' }]);
});

test('handleGroupMessage không có mã → không làm gì', async () => {
  const { eduflow, calls, sent } = setup();
  await eduflow.handleGroupMessage(msg('chào cả nhà'));
  assert.equal(calls.length, 0);
  assert.equal(sent.length, 0);
});

test('nhóm chưa liên kết, invalid_code → im lặng, trả false để xử lý như tin thường', async () => {
  const { eduflow, sent } = setup({ routes: { '/groups/link': jsonRes({ ok: false, reason: 'invalid_code' }) } });
  assert.equal(await eduflow.handleGroupMessage(msg('LK CAMERA')), false);
  assert.equal(sent.length, 0);
  assert.equal(eduflow.isLinked(GROUP), false);
});

test('reason group_taken / center_inactive → đúng câu, trả true', async () => {
  const expected = {
    group_taken: 'Nhóm này đang liên kết với một lớp khác. Thầy/cô gỡ liên kết cũ trên EduFlow trước nhé.',
    center_inactive: 'Trung tâm đang tạm khoá trên EduFlow nên chưa liên kết được.',
  };
  for (const [reason, text] of Object.entries(expected)) {
    const { eduflow, sent } = setup({ routes: { '/groups/link': jsonRes({ ok: false, reason }) } });
    assert.equal(await eduflow.handleGroupMessage(msg('LK7K3Q9A')), true);
    assert.equal(sent[0].text, text);
    assert.equal(eduflow.isLinked(GROUP), false);
  }
});

function claimRoute(count) {
  const messages = Array.from({ length: count }, (_, i) => ({
    id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
    threadId: GROUP, threadType: 1, text: `tin ${i}`, mentions: [],
  }));
  return () => jsonRes({ messages });
}

test('drainOutbox: 2 tin → acquire 2 lần, cách ≥3000ms, báo result ok', async () => {
  const { eduflow, calls, sent } = setup({ routes: { '/outbox/claim': claimRoute(2) } });
  assert.equal(await eduflow.drainOutbox(), 2);
  assert.equal(calls.filter((c) => c.path === 'acquire').length, 2);
  assert.ok(sent[1].at - sent[0].at >= 3000);
  const results = calls.filter((c) => c.path === '/outbox/result').map((c) => c.body);
  assert.equal(results.length, 2);
  assert.ok(results.every((r) => r.ok === true));
  assert.equal(calls.find((c) => c.path === '/outbox/claim').body.limit, 5);
});

test('drainOutbox: trần 10 tin/phút, tin thứ 11 chờ sang phút sau', async () => {
  const { eduflow, sent } = setup({ routes: { '/outbox/claim': claimRoute(5) } });
  await eduflow.drainOutbox();
  await eduflow.drainOutbox();
  await eduflow.drainOutbox();
  assert.equal(sent.length, 15);
  assert.ok(sent[10].at - sent[0].at >= 60_000);
  for (let i = 1; i < sent.length; i++) assert.ok(sent[i].at - sent[i - 1].at >= 3000);
});

test('mentions: text + tên → text cuối và pos/len đúng', async () => {
  const route = () => jsonRes({ messages: [{
    id: '00000000-0000-4000-8000-000000000001', threadId: GROUP, threadType: 1,
    text: 'Họp phụ huynh', mentions: [{ uid: '1', name: 'Nguyễn Văn Ấn' }, { uid: '2', name: 'Bo' }],
  }] });
  const { eduflow, sent } = setup({ routes: { '/outbox/claim': route } });
  await eduflow.drainOutbox();
  assert.equal(sent[0].text, 'Họp phụ huynh\n@Nguyễn Văn Ấn @Bo');
  const tag = '@Nguyễn Văn Ấn';
  assert.deepEqual(sent[0].mentions[0], { pos: 14, len: tag.length, uid: '1' });
  assert.deepEqual(sent[0].mentions[1], { pos: 14 + tag.length + 1, len: 3, uid: '2' });
});

test('text rỗng + mentions → chỉ phần tag, không có "\\n" đầu', async () => {
  const route = () => jsonRes({ messages: [{
    id: '00000000-0000-4000-8000-000000000001', threadId: GROUP, threadType: 1,
    text: '', mentions: [{ uid: '1', name: 'An' }],
  }] });
  const { eduflow, sent } = setup({ routes: { '/outbox/claim': route } });
  await eduflow.drainOutbox();
  assert.equal(sent[0].text, '@An');
  assert.deepEqual(sent[0].mentions, [{ pos: 0, len: 3, uid: '1' }]);
});

test('sendText ném lỗi → result ok=false kèm error', async () => {
  const { eduflow, calls } = setup({
    routes: { '/outbox/claim': claimRoute(1) },
    extra: { sendText: async () => { throw new Error('zalo từ chối'); } },
  });
  await eduflow.drainOutbox();
  const r = calls.find((c) => c.path === '/outbox/result').body;
  assert.equal(r.ok, false);
  assert.match(r.error, /zalo từ chối/);
});

test('fetch lỗi mạng 3 lần → chờ 5s, 10s, 20s', async () => {
  const { eduflow, advance, clock } = setup({ routes: { '/heartbeat': () => { throw new Error('ECONNRESET'); } } });
  const waits = [];
  for (let i = 0; i < 3; i++) {
    await eduflow.heartbeat();
    waits.push(eduflow.state().backoffMs);
    advance(eduflow.state().blockedUntil - clock());
  }
  assert.deepEqual(waits, [5000, 10000, 20000]);
});

test('đang chờ lùi thì không gọi API; 401 chặn đến heartbeat sau; 429 như lỗi tạm', async () => {
  let status = 429;
  const { eduflow, calls, advance } = setup({ routes: { '/heartbeat': () => jsonRes({ error: 'x' }, status) } });
  await eduflow.heartbeat();
  assert.equal(eduflow.state().backoffMs, 5000);
  await eduflow.drainOutbox();
  assert.equal(calls.length, 1); // claim bị chặn bởi backoff
  advance(5000);
  status = 401;
  await eduflow.heartbeat();
  assert.equal(eduflow.state().authBlocked, true);
  await eduflow.drainOutbox();
  assert.equal(calls.filter((c) => c.path === '/outbox/claim').length, 0);
  status = 200;
  advance(5000);
  await eduflow.heartbeat(); // heartbeat vẫn được gọi và mở khoá
  assert.equal(eduflow.state().authBlocked, false);
});

test('groupId truyền đi luôn là chuỗi; syncGroups không gửi danh sách rỗng', async () => {
  const { eduflow, calls } = setup();
  await eduflow.syncGroups(async () => []);
  assert.equal(calls.length, 0);
  await eduflow.syncGroups(async () => [{ id: 7234567890123456789n, name: 'A', members: 3 }, { id: GROUP, name: 'B', members: 4 }]);
  const body = calls[0].body;
  assert.equal(calls[0].path, '/groups/sync');
  assert.ok(body.groups.every((g) => typeof g.id === 'string'));
  assert.equal(body.groups[0].memberCount, 3);

  await eduflow.onGroupEvent({ type: 'join', threadId: 1234, data: { updateMembers: [{ id: 5, dName: 'Lan' }] } });
  const ev = calls.find((c) => c.path === '/groups/event').body;
  assert.equal(ev.groupId, '1234');
  assert.equal(ev.type, 'members_joined');
  assert.deepEqual(ev.members, [{ uid: '5', name: 'Lan' }]);
});

test('onGroupEvent: bot vào nhóm → bot_joined; bot bị rời → bot_left; thành viên rời → members_left', async () => {
  const { eduflow, calls } = setup();
  await eduflow.onGroupEvent({ type: 'join', threadId: GROUP, data: { groupName: 'Lớp X', updateMembers: [{ id: '99', dName: 'Bot' }] } });
  await eduflow.onGroupEvent({ type: 'remove_member', threadId: GROUP, data: { updateMembers: [{ id: '99', dName: 'Bot' }] } });
  await eduflow.onGroupEvent({ type: 'leave', threadId: GROUP, data: { updateMembers: [{ id: '5', dName: 'Lan' }] } });
  const types = calls.filter((c) => c.path === '/groups/event').map((c) => c.body.type);
  assert.deepEqual(types, ['bot_joined', 'bot_left', 'members_left']);
  assert.equal(calls[0].body.groupName, 'Lớp X');
});

const MSG_ID = (i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;

test('result trả 403 → bị bỏ, result kế tiếp vẫn được báo', async () => {
  let n = 0;
  const { eduflow, calls } = setup({ routes: {
    '/outbox/claim': claimRoute(2),
    '/outbox/result': () => (++n === 1 ? jsonRes({ error: 'forbidden' }, 403) : jsonRes({ result: 'ok' })),
  } });
  await eduflow.drainOutbox();
  const posted = calls.filter((c) => c.path === '/outbox/result').map((c) => c.body.id);
  assert.deepEqual(posted, [MSG_ID(0), MSG_ID(1)]);
});

test('result trả 500 → giữ trong hàng đợi và thử lại', async () => {
  let status = 500;
  const { eduflow, calls, advance } = setup({ routes: {
    '/outbox/claim': (() => { let first = true; return () => { if (first) { first = false; return claimRoute(1)(); } return jsonRes({ messages: [] }); }; })(),
    '/outbox/result': () => jsonRes({ result: 'ok' }, status),
  } });
  await eduflow.drainOutbox();
  advance(5000);
  status = 200;
  await eduflow.drainOutbox();
  const posted = calls.filter((c) => c.path === '/outbox/result').map((c) => c.body.id);
  assert.deepEqual(posted, [MSG_ID(0), MSG_ID(0)]);
});

test('log 401 vẫn hiện ngay sau một cảnh báo mạng', async () => {
  const warns = [];
  const errors = [];
  let fail = true;
  const { eduflow, advance } = setup({
    routes: { '/heartbeat': () => { if (fail) throw new Error('ECONNRESET'); return jsonRes({}, 401); } },
    extra: { log: { warn: (m) => warns.push(m), error: (m) => errors.push(m), log() {} } },
  });
  await eduflow.heartbeat();
  assert.equal(warns.length, 1);
  fail = false;
  advance(5000);
  await eduflow.heartbeat();
  assert.equal(errors.length, 1);
  assert.match(errors[0], /khoá EduFlow sai hoặc đã bị thu hồi/);
});

test('nhóm chưa liên kết: tin có chữ "lk" lẫn trong câu → không gọi /groups/link, không trả lời', async () => {
  const { eduflow, calls, sent } = setup();
  await eduflow.handleGroupMessage(msg('ai có lk camera không'));
  await eduflow.handleGroupMessage(msg('mã lớp: LK7K3Q9A ạ'));
  assert.equal(calls.length, 0);
  assert.equal(sent.length, 0);
});

test('nhóm đã liên kết: mã nằm trong câu vẫn được gửi /groups/link như cũ', async () => {
  const { eduflow, calls } = setup({
    routes: { '/heartbeat': jsonRes({ linkedGroupIds: [GROUP] }), '/groups/link': jsonRes({ ok: false, reason: 'group_taken' }) },
  });
  await eduflow.heartbeat();
  await eduflow.handleGroupMessage(msg('mã lớp mới: LK7K3Q9A ạ'));
  assert.equal(calls.filter((c) => c.path === '/groups/link').length, 1);
});

test('phản hồi liên kết: acquire() được gọi trước khi gửi', async () => {
  const order = [];
  const { eduflow } = setup({
    routes: { '/groups/link': jsonRes({ ok: false, reason: 'group_taken' }) },
    extra: {
      acquire: async () => { order.push('acquire'); },
      sendText: async () => { order.push('send'); },
    },
  });
  await eduflow.handleGroupMessage(msg('LK7K3Q9A'));
  assert.deepEqual(order, ['acquire', 'send']);
});

test('hai mã sai trong 10 s cùng nhóm → chỉ một câu trả lời; sau 60 s trả lời lại', async () => {
  const { eduflow, calls, sent, advance } = setup({ routes: { '/groups/link': jsonRes({ ok: false, reason: 'group_taken' }) } });
  await eduflow.handleGroupMessage(msg('LK7K3Q9A'));
  advance(10_000);
  await eduflow.handleGroupMessage(msg('LK7K3Q9B'));
  assert.equal(calls.filter((c) => c.path === '/groups/link').length, 2);
  assert.equal(sent.length, 1);
  advance(60_000);
  await eduflow.handleGroupMessage(msg('LK7K3Q9C'));
  assert.equal(sent.length, 2);
});

test('hạn chế câu trả lời lỗi tính riêng từng nhóm; câu thành công không bị chặn', async () => {
  let ok = false;
  const { eduflow, sent } = setup({
    routes: { '/groups/link': () => jsonRes(ok ? { ok: true, className: 'Hoá 12A' } : { ok: false, reason: 'group_taken' }) },
  });
  await eduflow.handleGroupMessage(msg('LK7K3Q9A'));
  await eduflow.handleGroupMessage({ ...msg('LK7K3Q9A'), threadId: '888' });
  assert.equal(sent.length, 2);
  ok = true;
  await eduflow.handleGroupMessage(msg('LK7K3Q9D'));
  assert.equal(sent.length, 3);
  assert.match(sent[2].text, /^✅/);
});

test('fetch hết thời gian (TimeoutError/AbortError) → lỗi tạm, lùi 5 s; fetch có signal', async () => {
  let seenSignal = null;
  const { eduflow } = setup({
    routes: {},
    extra: {
      fetchImpl: async (url, init) => {
        seenSignal = init.signal;
        const err = new Error('The operation was aborted due to timeout');
        err.name = 'TimeoutError';
        throw err;
      },
    },
  });
  await eduflow.heartbeat();
  assert.ok(seenSignal instanceof AbortSignal);
  assert.equal(eduflow.state().backoffMs, 5000);
  assert.equal(eduflow.state().authBlocked, false);
});

test('bot được thêm vào nhóm → gọi onBotJoined để xoá đệm danh sách nhóm', async () => {
  const joined = [];
  const { eduflow } = setup({ extra: { onBotJoined: (id) => joined.push(id) } });
  await eduflow.onGroupEvent({ type: 'join', threadId: GROUP, data: { updateMembers: [{ id: '99', dName: 'Bot' }] } });
  await eduflow.onGroupEvent({ type: 'join', threadId: GROUP, data: { updateMembers: [{ id: '5', dName: 'Lan' }] } });
  assert.deepEqual(joined, [GROUP]);
});
