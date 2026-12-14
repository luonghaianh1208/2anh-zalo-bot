import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket as RawWebSocket } from 'ws';
import { ThreadType } from 'zca-js';
import { setupBotListener } from './bot-handler.js';
import { startHermesBridge, stopHermesBridge } from './hermes-bridge.js';
import { openZaloStore } from './zalo-store.js';
import { createEduflow } from './eduflow.js';

process.env.ZALO_BRIDGE_TOKEN ||= 'test-bridge-token';

class WebSocket extends RawWebSocket {
  constructor(url, options) {
    const authenticated = new URL(url);
    authenticated.searchParams.set('token', process.env.ZALO_BRIDGE_TOKEN);
    super(authenticated.toString(), options);
  }
}

class FakeListener extends EventEmitter {
  starts = [];
  stops = 0;
  start(options) { this.starts.push(options); }
  stop() { this.stops += 1; }
}

function fakeHealth() {
  const states = [];
  const errors = [];
  return {
    states,
    errors,
    setListenerState: (state) => states.push(state),
    recordError: (code) => errors.push(code),
    needs: false,
    setNeedsRelogin(flag) { this.needs = flag; },
  };
}

const LISTENER_EVENTS = ['message', 'group_event', 'error', 'connected', 'disconnected', 'closed'];

test('listener cleanup detaches handlers and stops exactly once', () => {
  const listener = new FakeListener();
  const cleanup = setupBotListener({ listener }, { user_id: 'bot' });
  assert.equal(listener.starts.length, 1);
  for (const event of LISTENER_EVENTS) assert.equal(listener.listenerCount(event), 1, event);
  cleanup();
  cleanup();
  assert.equal(listener.stops, 1);
  for (const event of LISTENER_EVENTS) assert.equal(listener.listenerCount(event), 0, event);
});

test('listener bật retryOnClose và báo trạng thái kết nối cho health', () => {
  const listener = new FakeListener();
  const health = fakeHealth();
  const cleanup = setupBotListener({ listener }, { user_id: 'bot' }, { health });

  assert.deepEqual(listener.starts, [{ retryOnClose: true }]);
  listener.emit('connected');
  listener.emit('disconnected', 1006, '');
  assert.deepEqual(health.states, ['starting', 'connected', 'reconnecting']);

  cleanup();
  assert.equal(health.states.at(-1), null);
});

test('listener đóng hẳn thì tự mở lại, kết nối lại được thì nhịp chờ quay về mức đầu', async () => {
  const listener = new FakeListener();
  const health = fakeHealth();
  const cleanup = setupBotListener({ listener }, { user_id: 'bot' }, { health, restartDelaysMs: [5, 60_000], stableAfterMs: 10 });

  listener.emit('closed', 1006, '');
  assert.equal(health.states.at(-1), 'closed');
  assert.deepEqual(health.errors, ['zalo_listener_closed']);
  await waitFor(() => listener.starts.length === 2, 'lần mở lại thứ nhất');

  listener.emit('connected');
  await new Promise((r) => setTimeout(r, 40)); // giữ đủ lâu thì mới được đặt lại nhịp
  listener.emit('closed', 1006, '');
  await waitFor(() => listener.starts.length === 3, 'lần mở lại sau khi đã kết nối lại');
  cleanup();
});

test('đã dọn listener thì lịch mở lại bị huỷ', async () => {
  const listener = new FakeListener();
  const cleanup = setupBotListener({ listener }, { user_id: 'bot' }, { restartDelaysMs: [5] });

  listener.emit('closed', 1006, '');
  cleanup();
  await new Promise((resolve) => setTimeout(resolve, 30));

  assert.equal(listener.starts.length, 1);
});

test('start ném lỗi thì hẹn thử lại thay vì bỏ cuộc', async () => {
  const listener = new FakeListener();
  let failFirst = true;
  listener.start = function start(options) {
    this.starts.push(options);
    if (failFirst) {
      failFirst = false;
      throw new Error('boom');
    }
  };
  const cleanup = setupBotListener({ listener }, { user_id: 'bot' }, { restartDelaysMs: [5] });

  await waitFor(() => listener.starts.length === 2, 'thử lại sau lỗi start');
  cleanup();
});

function waitFor(predicate, message = 'condition') {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + 1_000;
    const check = () => {
      if (predicate()) return resolve();
      if (Date.now() >= deadline) return reject(new Error(`timeout waiting for ${message}`));
      setTimeout(check, 5);
    };
    check();
  });
}

function onceMessage(ws, predicate = () => true) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout waiting for ws message')), 1_000);
    ws.on('message', function onMessage(raw) {
      const message = JSON.parse(raw.toString());
      if (!predicate(message)) return;
      clearTimeout(timer);
      ws.off('message', onMessage);
      resolve(message);
    });
  });
}

async function harness(t, { eduflow = null } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'bot-handler-'));
  const store = openZaloStore({ path: join(dir, 'history.sqlite') });
  const listener = new EventEmitter();
  listener.start = () => {};
  const sent = [];
  const api = {
    listener,
    sendMessage: (...args) => {
      sent.push(args);
      return Promise.resolve({ message: { msgId: `sent-${sent.length}`, cliMsgId: `sent-c-${sent.length}` } });
    },
  };
  const server = startHermesBridge({ api, profile: { user_id: 'bot-uid' }, port: 0, store });
  await new Promise((resolve) => server.once('listening', resolve));
  const cleanup = setupBotListener(api, { user_id: 'bot-uid' }, { eduflow });
  t.after(() => {
    cleanup();
    stopHermesBridge();
    store.close();
    rmSync(dir, { recursive: true, force: true });
  });
  return { api, listener, sent, server, store };
}

function incoming({ text = '/sethome', senderUid = 'owner-123', threadId = 'dm-1', type = ThreadType.User } = {}) {
  return {
    threadId,
    type,
    isSelf: false,
    data: {
      msgId: `msg-${threadId}`,
      cliMsgId: `cli-${threadId}`,
      uidFrom: senderUid,
      dName: 'Người cài đặt',
      content: text,
      mentions: [],
      ts: Date.now(),
    },
  };
}

test('disconnected exact DM /sethome reveals the sender UID without granting owner access', async (t) => {
  const { listener, sent } = await harness(t);

  listener.emit('message', incoming({ senderUid: 'uid-123', threadId: 'uid-123' }));
  await waitFor(() => sent.length === 1, 'bootstrap reply');

  const [content, threadId, threadType] = sent[0];
  assert.equal(threadId, 'uid-123');
  assert.equal(threadType, ThreadType.User);
  assert.match(content.msg, /UID Zalo của bạn:\s*uid-123/);
  assert.match(content.msg, /ZALO_ALLOWED_USERS=uid-123/);
  assert.match(content.msg, /^ZALO_HOME_CHANNEL=uid-123$/m);
  assert.match(content.msg, /chưa (?:được )?cấp quyền chủ/i);
  assert.match(content.msg, /khởi động lại sidecar/i);
  assert.match(content.msg, /gateway/i);
});

test('disconnected /sethome matching trims whitespace and ignores case', async (t) => {
  const { listener, sent } = await harness(t);

  listener.emit('message', incoming({ text: '  /SeThOmE \n', senderUid: 'uid-case', threadId: 'uid-case' }));
  await waitFor(() => sent.length === 1, 'case-insensitive bootstrap reply');

  assert.match(sent[0][0].msg, /ZALO_ALLOWED_USERS=uid-case/);
});

test('disconnected group /sethome never bootstraps', async (t) => {
  const { listener, sent } = await harness(t);

  listener.emit('message', incoming({ type: ThreadType.Group, threadId: 'group-1' }));
  await new Promise((resolve) => setTimeout(resolve, 30));

  assert.equal(sent.length, 0);
});

test('disconnected non-command DM from a non-owner remains ignored', async (t) => {
  const { listener, sent } = await harness(t);

  listener.emit('message', incoming({ text: 'xin chào', senderUid: 'public-1', threadId: 'public-1' }));
  await new Promise((resolve) => setTimeout(resolve, 30));

  assert.equal(sent.length, 0);
});

test('attached /sethome is forwarded to Hermes instead of bootstrapping', async (t) => {
  const { listener, sent, server } = await harness(t);
  const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}`);
  t.after(() => ws.close());
  const hello = onceMessage(ws, (message) => message.type === 'hello');
  await new Promise((resolve, reject) => {
    ws.once('open', resolve);
    ws.once('error', reject);
  });
  await hello;

  const forwarded = onceMessage(ws, (message) => message.type === 'message');
  listener.emit('message', incoming({ senderUid: 'uid-attached', threadId: 'uid-attached' }));
  const message = await forwarded;

  assert.equal(message.senderUid, 'uid-attached');
  assert.equal(message.text, '/sethome');
  assert.equal(sent.length, 0);
});

test('disconnected /sethome without sender UID is ignored safely', async (t) => {
  const { listener, sent } = await harness(t);

  listener.emit('message', incoming({ senderUid: '', threadId: 'dm-no-sender' }));
  await new Promise((resolve) => setTimeout(resolve, 30));

  assert.equal(sent.length, 0);
});

test('kết nối chập chờn không đặt lại nhịp chờ: 5 → 15 → 30', async () => {
  const listener = new FakeListener();
  const health = fakeHealth();
  const delays = [];
  let clock = 0;
  const stop = setupBotListener({ listener }, { user_id: 'bot' }, {
    health, restartDelaysMs: [5, 15, 30], stableAfterMs: 1000, flapWindowMs: 50, now: () => clock,
    onScheduleRestart: (ms) => delays.push(ms),
  });
  for (let i = 0; i < 3; i++) {
    listener.emit('connected');
    clock += 10;                       // rớt sau 10 ms: chập chờn
    listener.emit('disconnected', 1006, '');
    listener.emit('closed', 1006, '');
    await waitFor(() => listener.starts.length === i + 2);
  }
  assert.deepEqual(delays, [5, 15, 30]);
  stop();
});

test('kết nối giữ đủ lâu thì đặt lại nhịp chờ', async () => {
  const listener = new FakeListener();
  const delays = [];
  let clock = 0;
  const stop = setupBotListener({ listener }, { user_id: 'bot' }, {
    health: fakeHealth(), restartDelaysMs: [5, 15, 30], stableAfterMs: 100, flapWindowMs: 50, now: () => clock,
    onScheduleRestart: (ms) => delays.push(ms),
  });
  listener.emit('connected'); clock += 10; listener.emit('closed', 1006, '');
  await waitFor(() => listener.starts.length === 2);
  listener.emit('connected');
  await new Promise((r) => setTimeout(r, 130)); // giữ > stableAfterMs (đồng hồ thật cho bộ hẹn giờ)
  clock += 500; listener.emit('closed', 1006, '');
  await waitFor(() => listener.starts.length === 3);
  assert.deepEqual(delays, [5, 5]);
  stop();
});

test('bị Zalo đá (3003) thì báo needsRelogin và chờ nhịp dài nhất', async () => {
  const listener = new FakeListener();
  const health = fakeHealth();
  const delays = [];
  const stop = setupBotListener({ listener }, { user_id: 'bot' }, {
    health, restartDelaysMs: [5, 15, 30], onScheduleRestart: (ms) => delays.push(ms),
  });
  listener.emit('connected');
  listener.emit('disconnected', 3003, 'kick');
  listener.emit('closed', 3003, 'kick');
  assert.equal(health.needs, true);
  assert.deepEqual(delays, [30]);
  stop();
});

test('vừa quét QR, kết nối đầu rớt 3000 rồi tự nối lại thì không bị coi là bị đá', () => {
  const listener = new FakeListener();
  const health = fakeHealth();
  const stop = setupBotListener({ listener }, { user_id: 'bot' }, { health, restartDelaysMs: [5, 15, 30] });
  listener.emit('connected');
  listener.emit('disconnected', 3000, 'NOT_AUTHENTICATED');
  listener.emit('connected');
  assert.equal(health.needs, false);
  stop();
});

test('3000 lặp lại ở lần kết nối sau vẫn là bị đá', () => {
  const listener = new FakeListener();
  const health = fakeHealth();
  const stop = setupBotListener({ listener }, { user_id: 'bot' }, { health, restartDelaysMs: [5, 15, 30] });
  listener.emit('connected');
  listener.emit('disconnected', 3000, 'NOT_AUTHENTICATED');
  listener.emit('connected');
  listener.emit('disconnected', 3000, 'NOT_AUTHENTICATED');
  assert.equal(health.needs, true);
  stop();
});

test('kết nối đầu giữ lâu rồi mới rớt 3000 vẫn là bị đá', () => {
  const listener = new FakeListener();
  const health = fakeHealth();
  let clock = 1000;
  const stop = setupBotListener({ listener }, { user_id: 'bot' }, { health, restartDelaysMs: [5, 15, 30], now: () => clock });
  listener.emit('connected');
  clock += 60_000;
  listener.emit('disconnected', 3000, 'phiên khác mở');
  assert.equal(health.needs, true);
  stop();
});

test('closed(3000) ngay kết nối đầu vẫn là bị đá: không còn nối lại nữa', () => {
  const listener = new FakeListener();
  const health = fakeHealth();
  const stop = setupBotListener({ listener }, { user_id: 'bot' }, { health, restartDelaysMs: [5, 15, 30] });
  listener.emit('connected');
  listener.emit('closed', 3000, 'NOT_AUTHENTICATED');
  assert.equal(health.needs, true);
  stop();
});

test('chỉ có closed(3003) không có disconnected vẫn báo needsRelogin và chờ nhịp dài nhất', () => {
  const listener = new FakeListener();
  const health = fakeHealth();
  const delays = [];
  const stop = setupBotListener({ listener }, { user_id: 'bot' }, {
    health, restartDelaysMs: [5, 15, 30], onScheduleRestart: (ms) => delays.push(ms),
  });
  listener.emit('closed', 3003, 'kick');
  assert.equal(health.needs, true);
  assert.deepEqual(delays, [30]);
  stop();
});

test('closed không có disconnected thì bộ hẹn "ổn định" cũ bị huỷ, nhịp chờ không bị đặt lại', async () => {
  const listener = new FakeListener();
  const delays = [];
  const stop = setupBotListener({ listener }, { user_id: 'bot' }, {
    health: fakeHealth(), restartDelaysMs: [5, 15, 30], stableAfterMs: 30,
    onScheduleRestart: (ms) => delays.push(ms),
  });
  listener.emit('connected');
  listener.emit('closed', 1006, '');
  await new Promise((r) => setTimeout(r, 80)); // dài hơn stableAfterMs
  await waitFor(() => listener.starts.length === 2);
  listener.emit('closed', 1006, '');
  assert.deepEqual(delays, [5, 15]);
  stop();
});

test('kết nối ổn định sau khi bị đá thì xoá needsRelogin', async () => {
  const listener = new FakeListener();
  const health = fakeHealth();
  const stop = setupBotListener({ listener }, { user_id: 'bot' }, {
    health, restartDelaysMs: [5, 15, 30], stableAfterMs: 30,
  });
  listener.emit('closed', 3003, 'kick');
  assert.equal(health.needs, true);
  await waitFor(() => listener.starts.length === 2);
  listener.emit('connected');
  await waitFor(() => health.needs === false);
  stop();
});

// --- EduFlow: tin nhóm lớp không tới Hermes, không vào lịch sử ---

const CLASS_GROUP = '7234567890123456789';

function fakeEduflow({ linked = [CLASS_GROUP], enabled = true, throws = false } = {}) {
  const calls = { messages: [], events: [], commands: [], images: [] };
  return {
    calls,
    enabled,
    isLinked: (id) => linked.includes(String(id)),
    isLinkCode: (text) => /LK[\s._-]{0,3}[A-Z0-9]{6}/i.test(String(text)),
    handleGroupMessage: async (m) => { calls.messages.push(m); if (throws) throw new Error('boom'); },
    handleStaffCommand: async (m) => { calls.commands.push(m); },
    handleGroupImage: async (m) => { calls.images.push(m); },
    onGroupEvent: async (e) => { calls.events.push(e); },
  };
}

async function attachHermes(t, server) {
  const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}`);
  t.after(() => ws.close());
  const hello = onceMessage(ws, (message) => message.type === 'hello');
  await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
  await hello;
  const forwarded = [];
  ws.on('message', (raw) => {
    const m = JSON.parse(raw.toString());
    if (m.type === 'message') forwarded.push(m);
  });
  return forwarded;
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 40));

test('tin nhóm đã liên kết: chỉ tới eduflow, không tới Hermes, không vào lịch sử, kể cả khi tag bot', async (t) => {
  const eduflow = fakeEduflow();
  const { listener, server, store } = await harness(t, { eduflow });
  const forwarded = await attachHermes(t, server);
  const msg = incoming({ text: 'chào cả lớp @bot', senderUid: 'u-1', threadId: CLASS_GROUP, type: ThreadType.Group });
  msg.data.mentions = [{ uid: 'bot-uid', pos: 0, len: 4 }];
  listener.emit('message', msg);
  await waitFor(() => eduflow.calls.messages.length === 1, 'eduflow nhận tin');
  await settle();
  assert.equal(eduflow.calls.messages[0].threadId, CLASS_GROUP);
  assert.equal(eduflow.calls.messages[0].senderUid, 'u-1');
  assert.equal(eduflow.calls.messages[0].content, 'chào cả lớp @bot');
  assert.equal(forwarded.length, 0);
  assert.equal(store.getHistory('bot-uid', CLASS_GROUP, 1, 10).length, 0);
});

test('tin nhóm đã liên kết: lệnh chữ và ảnh bill đi tiếp tới EduFlow, không tới Hermes', async (t) => {
  const eduflow = fakeEduflow();
  const { listener, server, store } = await harness(t, { eduflow });
  const forwarded = await attachHermes(t, server);

  listener.emit('message', incoming({
    text: 'vắng Minh, Hùng có phép', senderUid: 'u-1', threadId: CLASS_GROUP, type: ThreadType.Group,
  }));
  await waitFor(() => eduflow.calls.commands.length === 1, 'eduflow nhận lệnh chữ');
  assert.equal(eduflow.calls.commands[0].threadId, CLASS_GROUP);
  assert.equal(eduflow.calls.commands[0].senderUid, 'u-1');
  assert.equal(eduflow.calls.commands[0].text, 'vắng Minh, Hùng có phép');

  // Ảnh (không chữ): đi nhánh ảnh bill.
  const photo = incoming({ text: '', senderUid: 'p-1', threadId: CLASS_GROUP, type: ThreadType.Group });
  photo.data.msgType = 'chat.photo';
  photo.data.content = { href: 'https://tt-files-w11.zdn.vn/gr/jpg/abc/1.jpg' };
  listener.emit('message', photo);
  await waitFor(() => eduflow.calls.images.length === 1, 'eduflow nhận ảnh');
  assert.equal(eduflow.calls.images[0].imageUrl, 'https://tt-files-w11.zdn.vn/gr/jpg/abc/1.jpg');
  assert.equal(eduflow.calls.images[0].senderUid, 'p-1');

  await settle();
  assert.equal(forwarded.length, 0);
  assert.equal(store.getHistory('bot-uid', CLASS_GROUP, 1, 10).length, 0);
});

test('tin nhóm đã liên kết: ảnh có chú thích giống lệnh chỉ đi nhánh bill, không đi nhánh lệnh', async (t) => {
  const eduflow = fakeEduflow();
  const { listener } = await harness(t, { eduflow });
  const photo = incoming({ text: 'vắng Minh', senderUid: 'u-1', threadId: CLASS_GROUP, type: ThreadType.Group });
  photo.data.msgType = 'chat.photo';
  photo.data.content = { href: 'https://tt-files-w11.zdn.vn/gr/jpg/abc/2.jpg', title: 'vắng Minh' };
  listener.emit('message', photo);
  await waitFor(() => eduflow.calls.images.length === 1, 'eduflow nhận ảnh');
  await settle();
  assert.equal(eduflow.calls.commands.length, 0);
});

test('tin nhóm chưa liên kết: không gọi nhánh lệnh chữ hay ảnh bill', async (t) => {
  const eduflow = fakeEduflow({ linked: [] });
  const { listener } = await harness(t, { eduflow });
  listener.emit('message', incoming({
    text: 'vắng Minh', senderUid: 'u-1', threadId: 'group-other', type: ThreadType.Group,
  }));
  await settle();
  assert.equal(eduflow.calls.commands.length, 0);
  assert.equal(eduflow.calls.images.length, 0);
});

test('tin nhóm đã liên kết: lỗi ở nhánh lệnh chữ không làm hỏng nhánh khác', async (t) => {
  const eduflow = fakeEduflow();
  eduflow.handleStaffCommand = async () => { throw new Error('boom'); };
  const { listener, server, store } = await harness(t, { eduflow });
  const forwarded = await attachHermes(t, server);
  listener.emit('message', incoming({
    text: 'vắng Minh', senderUid: 'u-1', threadId: CLASS_GROUP, type: ThreadType.Group,
  }));
  await waitFor(() => eduflow.calls.messages.length === 1, 'nhánh tin thường vẫn chạy');
  await settle();
  assert.equal(forwarded.length, 0);
  assert.equal(store.getHistory('bot-uid', CLASS_GROUP, 1, 10).length, 0);
});

test('tin chứa mã liên kết ở nhóm chưa liên kết: đi eduflow, không tới Hermes, không vào lịch sử', async (t) => {
  const eduflow = fakeEduflow({ linked: [] });
  const { listener, server, store } = await harness(t, { eduflow });
  const forwarded = await attachHermes(t, server);
  listener.emit('message', incoming({ text: 'LK ABC234', senderUid: 'u-2', threadId: 'group-new', type: ThreadType.Group }));
  await waitFor(() => eduflow.calls.messages.length === 1, 'eduflow nhận mã');
  await settle();
  assert.equal(forwarded.length, 0);
  assert.equal(store.getHistory('bot-uid', 'group-new', 1, 10).length, 0);
});

test('tin nhóm chưa liên kết, không có mã: lưu lịch sử và chuyển Hermes như cũ', async (t) => {
  const eduflow = fakeEduflow({ linked: [] });
  const { listener, server, store } = await harness(t, { eduflow });
  const forwarded = await attachHermes(t, server);
  listener.emit('message', incoming({ text: 'xin chào', senderUid: 'u-3', threadId: 'group-other', type: ThreadType.Group }));
  await waitFor(() => forwarded.length === 1, 'Hermes nhận tin');
  assert.equal(eduflow.calls.messages.length, 0);
  assert.equal(store.getHistory('bot-uid', 'group-other', 1, 10).length, 1);
});

test('eduflow.enabled=false: tin nhóm đi như trước, kể cả khi trông như nhóm đã liên kết', async (t) => {
  const eduflow = fakeEduflow({ enabled: false });
  const { listener, server, store } = await harness(t, { eduflow });
  const forwarded = await attachHermes(t, server);
  listener.emit('message', incoming({ text: 'LK ABC234', senderUid: 'u-4', threadId: CLASS_GROUP, type: ThreadType.Group }));
  await waitFor(() => forwarded.length === 1, 'Hermes nhận tin');
  assert.equal(eduflow.calls.messages.length, 0);
  assert.equal(store.getHistory('bot-uid', CLASS_GROUP, 1, 10).length, 1);
});

test('tin DM chứa mã liên kết vẫn đi Hermes như cũ', async (t) => {
  const eduflow = fakeEduflow({ linked: [] });
  const { listener, server } = await harness(t, { eduflow });
  const forwarded = await attachHermes(t, server);
  listener.emit('message', incoming({ text: 'LK ABC234', senderUid: 'u-5', threadId: 'u-5' }));
  await waitFor(() => forwarded.length === 1, 'Hermes nhận DM');
  assert.equal(eduflow.calls.messages.length, 0);
});

test('tin của chính bot trong nhóm đã liên kết không vào lịch sử', async (t) => {
  const eduflow = fakeEduflow();
  const { listener, store } = await harness(t, { eduflow });
  const msg = incoming({ text: 'bot tự nói', senderUid: 'bot-uid', threadId: CLASS_GROUP, type: ThreadType.Group });
  msg.isSelf = true;
  listener.emit('message', msg);
  await settle();
  assert.equal(eduflow.calls.messages.length, 0);
  assert.equal(store.getHistory('bot-uid', CLASS_GROUP, 1, 10).length, 0);
});

test('eduflow ném lỗi thì listener vẫn sống và tin sau vẫn được xử lý', async (t) => {
  const eduflow = fakeEduflow({ throws: true });
  const { listener } = await harness(t, { eduflow });
  const errors = [];
  const orig = console.error;
  console.error = (...a) => errors.push(a.join(' '));
  t.after(() => { console.error = orig; });
  listener.emit('message', incoming({ text: 'a', senderUid: 'u-6', threadId: CLASS_GROUP, type: ThreadType.Group }));
  listener.emit('message', incoming({ text: 'b', senderUid: 'u-6', threadId: CLASS_GROUP, type: ThreadType.Group }));
  await waitFor(() => eduflow.calls.messages.length === 2, 'cả hai tin tới eduflow');
  await settle();
  assert.ok(errors.some((e) => e.includes('eduflow')));
});

test('group_event được chuyển cho eduflow; bot được thêm vào nhóm thì báo bot_joined', async () => {
  const listener = new FakeListener();
  const eduflow = fakeEduflow();
  const cleanup = setupBotListener({ listener }, { user_id: 'bot-uid' }, { eduflow });
  const event = { type: 'join', threadId: CLASS_GROUP, data: { groupId: CLASS_GROUP, updateMembers: [{ id: 'bot-uid', dName: 'Bot' }] } };
  listener.emit('group_event', event);
  await settle();
  assert.deepEqual(eduflow.calls.events, [event]);
  cleanup();
});

test('createEduflow thật: join có selfUid → POST /groups/event type bot_joined', async () => {
  const listener = new FakeListener();
  const posts = [];
  const eduflow = createEduflow({
    env: { EDUFLOW_API_URL: 'https://eduflow.test', EDUFLOW_API_KEY: 'efb_' + 'x'.repeat(40) },
    fetchImpl: async (url, init) => {
      posts.push({ path: url.replace('https://eduflow.test/api/bot/v1', ''), body: JSON.parse(init.body) });
      return { status: 200, ok: true, json: async () => ({}) };
    },
    selfUid: '991122',
    sendText: async () => {},
    dataFile: join(mkdtempSync(join(tmpdir(), 'bh-ef-')), 'g.json'),
    log: { warn() {}, error() {}, log() {} },
  });
  const cleanup = setupBotListener({ listener }, { user_id: '991122' }, { eduflow });
  listener.emit('group_event', { type: 'join', threadId: CLASS_GROUP, data: { groupId: CLASS_GROUP, updateMembers: [{ id: '991122', dName: 'Bot' }] } });
  await waitFor(() => posts.some((p) => p.path === '/groups/event'), 'bot_joined gửi đi');
  assert.equal(posts.find((p) => p.path === '/groups/event').body.type, 'bot_joined');
  cleanup();
});

test('createEduflow thật, nhóm chưa liên kết: "ai có lk camera không" vẫn vào lịch sử và tới Hermes, không gọi EduFlow', async (t) => {
  const posts = [];
  const eduflow = createEduflow({
    env: { EDUFLOW_API_URL: 'https://eduflow.test', EDUFLOW_API_KEY: 'efb_' + 'x'.repeat(40) },
    fetchImpl: async (url, init) => {
      posts.push({ path: url.replace('https://eduflow.test/api/bot/v1', ''), body: JSON.parse(init.body) });
      return { status: 200, ok: true, json: async () => ({ ok: false, reason: 'invalid_code' }) };
    },
    selfUid: 'bot-uid',
    sendText: async () => {},
    dataFile: join(mkdtempSync(join(tmpdir(), 'bh-ef-')), 'g.json'),
    log: { warn() {}, error() {}, log() {} },
  });
  const { listener, server, store } = await harness(t, { eduflow });
  const forwarded = await attachHermes(t, server);
  listener.emit('message', incoming({ text: 'ai có lk camera không', senderUid: 'u-7', threadId: 'group-cam', type: ThreadType.Group }));
  await waitFor(() => forwarded.length === 1, 'Hermes nhận tin');
  assert.equal(posts.length, 0);
  assert.equal(store.getHistory('bot-uid', 'group-cam', 1, 10).length, 1);
});

test('createEduflow thật, nhóm chưa liên kết: cả tin "lk camera" bị EduFlow từ chối → bot im lặng, tin vẫn vào lịch sử và tới Hermes', async (t) => {
  const posts = [];
  const sent = [];
  const eduflow = createEduflow({
    env: { EDUFLOW_API_URL: 'https://eduflow.test', EDUFLOW_API_KEY: 'efb_' + 'x'.repeat(40) },
    fetchImpl: async (url, init) => {
      posts.push({ path: url.replace('https://eduflow.test/api/bot/v1', ''), body: JSON.parse(init.body) });
      return { status: 200, ok: true, json: async () => ({ ok: false, reason: 'invalid_code' }) };
    },
    selfUid: 'bot-uid',
    sendText: async (m) => { sent.push(m); },
    dataFile: join(mkdtempSync(join(tmpdir(), 'bh-ef-')), 'g.json'),
    log: { warn() {}, error() {}, log() {} },
  });
  const { listener, server, store } = await harness(t, { eduflow });
  const forwarded = await attachHermes(t, server);
  listener.emit('message', incoming({ text: 'lk camera', senderUid: 'u-7', threadId: 'group-cam', type: ThreadType.Group }));
  await waitFor(() => forwarded.length === 1, 'Hermes nhận tin');
  assert.equal(posts.filter((p) => p.path === '/groups/link').length, 1);
  assert.equal(sent.length, 0);
  assert.equal(store.getHistory('bot-uid', 'group-cam', 1, 10).length, 1);
});
