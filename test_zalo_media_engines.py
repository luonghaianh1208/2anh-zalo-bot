"""Test nguồn tạo ảnh (media_engines.py): thứ tự ưu tiên, bỏ nguồn tắt/thiếu khoá, lỗi thì sang nguồn kế,
cài đặt cũ có nguồn Stali → 2Anh AI. Không gọi mạng — requests được giả lập.

Chạy: npm run test:py
"""

import asyncio
import base64
import json
import os
import sys
import tempfile
import unittest
from unittest import mock

ROOT = os.path.dirname(os.path.abspath(__file__))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

import plugins  # noqa: E402

plugins.__path__ = [os.path.join(ROOT, "hermes-plugin"), *list(plugins.__path__)]
from plugins.zalo_tools import media_engines as me  # noqa: E402
from plugins.zalo_tools.studio import images  # noqa: E402

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00\x00\x00\x0dIHDR" + (64).to_bytes(4, "big") + (48).to_bytes(4, "big") + b"\x00" * 16
B64 = base64.b64encode(PNG).decode()


class Resp:
    def __init__(self, status, payload=None, content=b""):
        self.status_code = status
        self._payload = payload
        self.content = content
        self.text = "" if payload is not None else "<html>bad gateway</html>"

    def json(self):
        if self._payload is None:
            raise ValueError("not json")
        return self._payload

    def raise_for_status(self):
        if self.status_code >= 400:
            raise RuntimeError(self.status_code)


class Base(unittest.TestCase):
    def setUp(self):
        self.home = tempfile.TemporaryDirectory()
        self.env = {"HERMES_HOME": self.home.name, "SHOP_2ANH_API_KEY": "sk-shop-test-0000000000", "ANH_AI_KEY": "router-key-123456",
                    "ZALO_STUDIO_IMAGE_URL": "http://127.0.0.1:20128/v1"}
        patches = [mock.patch.object(me, "_hermes_home", lambda: __import__("pathlib").Path(self.home.name)),
                   mock.patch.object(me, "_setting", lambda name: self.env.get(name, "")),
                   mock.patch.object(me, "_model_conf", lambda: {}),
                   mock.patch.object(me, "_codex", lambda: None)]
        for p in patches:
            p.start()
            self.addCleanup(p.stop)
        me._cache.update(mtime=None, data=None)
        self.addCleanup(self.home.cleanup)

    def save(self, data):
        path = me.settings_file()
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data), encoding="utf-8")
        me._cache.update(mtime=None, data=None)


class SettingsTest(Base):
    def test_defaults_and_normalize(self):
        s = me.settings()
        self.assertEqual([e["id"] for e in s["image"]["engines"]], ["2anh", "9router", "codex"])
        self.assertTrue(all(e["enabled"] for e in s["image"]["engines"]))
        self.assertEqual(s["image"]["engines"][0]["model"], "eco-gpt-image-2")
        self.assertNotIn("video", s)
        n = me.normalize({"image": {"engines": [{"id": "codex", "enabled": False}, {"id": "lạ"}, {"id": "codex"}]},
                          "video": {"model": "veo-3.1", "seconds": 7}})
        self.assertEqual([e["id"] for e in n["image"]["engines"]], ["codex", "2anh", "9router"])
        self.assertFalse(n["image"]["engines"][0]["enabled"])
        self.assertNotIn("video", n, "cài đặt video cũ bị bỏ")

    def test_legacy_stali_engine_becomes_2anh_with_default_model(self):
        n = me.normalize({"image": {"engines": [{"id": "9router", "enabled": True, "model": "x"},
                                                {"id": "stali", "enabled": False, "model": "req/gpt-image-2"}]}})
        self.assertEqual([e["id"] for e in n["image"]["engines"]], ["9router", "2anh", "codex"])
        shop = n["image"]["engines"][1]
        self.assertFalse(shop["enabled"], "giữ bật/tắt")
        self.assertEqual(shop["model"], "eco-gpt-image-2", "tên model Stali không dùng được ở 2Anh AI")
        self.save({"image": {"engines": [{"id": "stali", "model": "req/gpt-image-2"}]}})
        self.assertEqual(me.settings()["image"]["engines"][0]["id"], "2anh")
        self.assertEqual(me.settings()["image"]["engines"][0]["model"], "eco-gpt-image-2")

    def test_router_model_follows_studio_setting_until_saved(self):
        self.env["ZALO_STUDIO_IMAGE_MODEL"] = "ag/gemini-3-pro-image"
        self.assertEqual(me.settings()["image"]["engines"][1]["model"], "ag/gemini-3-pro-image")
        self.save({"image": {"engines": [{"id": "9router", "model": "cx/gpt-image"}]}})
        self.assertEqual(next(e for e in me.settings()["image"]["engines"] if e["id"] == "9router")["model"], "cx/gpt-image")


class DrawTest(Base):
    def test_priority_fallback_and_skip(self):
        calls = []

        def post(url, json=None, headers=None, timeout=None):
            calls.append((url, json["model"], headers.get("Authorization")))
            if "2anhaieducation" in url:
                return Resp(402, {"error": {"message": "Số dư đã hết."}})
            return Resp(200, {"data": [{"b64_json": B64}]})

        with mock.patch("requests.post", post):
            got = me.draw("con mèo", aspect="landscape")
        self.assertEqual(got["engine"], "9router")
        self.assertEqual(got["data"], PNG)
        self.assertEqual(calls[0][0], "https://api.2anhaieducation.pro.vn/v1/images/generations")
        self.assertEqual(calls[1], ("http://127.0.0.1:20128/v1/images/generations", "ag/gemini-3.1-flash-image", "Bearer router-key-123456"))
        self.assertIn("2Anh AI: lỗi 402 (hết số dư", got["fallbacks"][0])
        self.assertNotIn("sk-shop", json.dumps(got["fallbacks"]))

        # 9router ưu tiên, 2Anh AI tắt; ChatGPT chưa đăng nhập → bỏ qua.
        self.save({"image": {"engines": [{"id": "9router"}, {"id": "2anh", "enabled": False}, {"id": "codex"}]}})
        calls.clear()
        with mock.patch("requests.post", post):
            self.assertEqual(me.draw("x")["engine"], "9router")
        self.assertEqual(len(calls), 1)

    def test_2anh_engine_draws_with_shop_key_and_needs_it_to_be_ready(self):
        seen = {}

        def post(url, json=None, headers=None, timeout=None):
            seen.update(url=url, model=json["model"], auth=headers.get("Authorization"))
            return Resp(200, {"data": [{"b64_json": B64}]})

        self.save({"image": {"engines": [{"id": "2anh"}]}})
        with mock.patch("requests.post", post):
            got = me.draw("con mèo")
        self.assertEqual((got["engine"], got["data"], got["fallbacks"]), ("2anh", PNG, []))
        self.assertEqual(seen, {"url": me.SHOP_URL + "/images/generations", "model": "eco-gpt-image-2",
                                "auth": "Bearer sk-shop-test-0000000000"})
        self.assertTrue(me.ready("2anh"))
        self.env["SHOP_2ANH_API_KEY"] = ""
        self.assertFalse(me.ready("2anh"))
        self.save({"image": {"engines": [{"id": "2anh"}, {"id": "9router", "enabled": False}]}})
        with self.assertRaises(me.EngineError) as ctx:
            me.draw("x")
        self.assertIn("chưa có nguồn", str(ctx.exception))

    def test_all_fail_or_none_ready(self):
        with mock.patch("requests.post", lambda *a, **k: Resp(500, None)):
            with self.assertRaises(me.EngineError) as ctx:
                me.draw("x")
        self.assertIn("2Anh AI: lỗi 500", str(ctx.exception))
        self.assertIn("9router: lỗi 500", str(ctx.exception))
        self.save({"image": {"engines": [{"id": "2anh", "enabled": False}, {"id": "9router", "enabled": False}, {"id": "codex"}]}})
        with self.assertRaises(me.EngineError) as ctx:
            me.draw("x")
        self.assertIn("chưa có nguồn", str(ctx.exception))
        with self.assertRaises(me.EngineError):
            me.draw("   ")

    def test_draw_records_ai_events_for_dashboard(self):
        from pathlib import Path
        from plugins.zalo_tools import ai_events
        path = Path(self.home.name) / "zalo" / "ai-events.jsonl"

        def post(url, json=None, headers=None, timeout=None):
            return Resp(402, {"error": {"message": "hết"}}) if "2anhaieducation" in url else Resp(200, {"data": [{"b64_json": B64}]})

        with mock.patch.object(ai_events, "log_path", lambda: path), mock.patch("requests.post", post):
            me.draw("con mèo")
        with mock.patch.object(ai_events, "log_path", lambda: path), mock.patch("requests.post", lambda *a, **k: Resp(500, None)):
            with self.assertRaises(me.EngineError):
                me.draw("x")
        rows = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]
        self.assertEqual([(r["kind"], r["engine"], r["model"], r["ok"], r.get("fallbacks", 0)) for r in rows],
                         [("image", "9router", "ag/gemini-3.1-flash-image", True, 1), ("image", "", "", False, 2)])

    def test_references_use_edits_and_codex_engine(self):
        seen = {}

        def post(url, json=None, headers=None, timeout=None):
            seen.update(url=url, body=json)
            return Resp(200, {"data": [{"b64_json": B64}]})

        with mock.patch("requests.post", post):
            me.draw("đổi nền", refs=["https://x.vn/a.png", "https://x.vn/b.png"])
        self.assertTrue(seen["url"].endswith("/images/edits"))
        self.assertEqual(seen["body"]["image"], ["https://x.vn/a.png", "https://x.vn/b.png"])

        out = os.path.join(self.home.name, "codex.png")
        with open(out, "wb") as fh:
            fh.write(PNG)
        codex = mock.Mock()
        codex.is_available.return_value = True
        codex.generate.return_value = {"success": True, "image": out}
        self.save({"image": {"engines": [{"id": "codex"}]}})
        with mock.patch.object(me, "_codex", lambda: codex):
            got = me.draw("x", size="1024x1536")
        self.assertEqual((got["engine"], got["data"]), ("codex", PNG))
        self.assertEqual(codex.generate.call_args.args[1], "portrait")
        self.assertTrue(json.loads(me.status_file().read_text())["codex"], "dashboard biết máy có ChatGPT")

    def test_studio_uses_engine_order(self):
        with mock.patch("requests.post", lambda *a, **k: Resp(200, {"data": [{"b64_json": B64}]})):
            picture = asyncio.run(images.generate("tế bào", "1536x1024"))
        self.assertEqual((picture.ext, picture.data), ("png", PNG))
        with mock.patch("requests.post", lambda *a, **k: Resp(401, {"error": "bad"})):
            with self.assertRaises(images.ImageError):
                asyncio.run(images.generate("tế bào", "1536x1024"))


class ProviderTest(Base):
    def test_image_provider_saves_and_notes_fallback(self):
        provider = me.make_image_provider()
        self.assertEqual(provider.name, "2anh")
        self.assertTrue(provider.is_available())

        def post(url, json=None, headers=None, timeout=None):
            return Resp(429, {"error": "rate"}) if "2anhaieducation" in url else Resp(200, {"data": [{"b64_json": B64}]})

        with mock.patch.dict(os.environ, {"HERMES_HOME": self.home.name}), mock.patch("requests.post", post):
            r = provider.generate("x", "square")
        self.assertTrue(r["success"], r)
        self.assertEqual(r["provider"], "2anh/9router")
        self.assertIn("2Anh AI: lỗi 429", r["note"])
        self.assertTrue(os.path.isfile(r["image"]))
        with mock.patch("requests.post", lambda *a, **k: Resp(500, None)):
            self.assertFalse(provider.generate("x", "square")["success"])


if __name__ == "__main__":
    unittest.main()


class MediaToolTest(Base):
    """Công cụ công khai zalo_media: nút Vẽ ảnh AI + hạn mức mỗi ngày cho người không phải chủ nhân."""

    def setUp(self):
        super().setUp()
        from plugins.zalo_tools import tools
        self.tools = tools
        self.sent = []

        async def invoke(method, args):
            self.sent.append((method, args))
            return json.dumps({"success": True})

        for p in (mock.patch.object(tools, "_invoke", invoke),
                  mock.patch.object(tools, "_media_usage_path", lambda: __import__("pathlib").Path(self.home.name) / "usage.json"),
                  mock.patch.object(tools.group_permissions, "media_quotas", lambda uid, tid, g: {"image": 2})):
            p.start()
            self.addCleanup(p.stop)

    def call(self, turn, args):
        token = self.tools._TURN.set(turn)
        try:
            return json.loads(asyncio.run(self.tools.zalo_media(args)))
        finally:
            self.tools._TURN.reset(token)

    def test_member_image_quota_and_delivery(self):
        member = {"sender_uid": "u5", "thread_id": "g1", "is_group": True, "is_owner": False}
        with mock.patch("requests.post", lambda *a, **k: Resp(200, {"data": [{"b64_json": B64}]})), \
                mock.patch.dict(os.environ, {"HERMES_HOME": self.home.name}):
            self.assertTrue(self.call(member, {"kind": "image", "prompt": "con mèo"})["success"])
            self.assertTrue(self.call(member, {"kind": "image", "prompt": "con chó"})["success"])
            out = self.call(member, {"kind": "image", "prompt": "con gà"})
        self.assertFalse(out["success"])
        self.assertIn("đã dùng hết 2 ảnh", out["error"])
        self.assertEqual([m for m, _ in self.sent], ["sendMessage"] * 4)
        # Mỗi lần vẽ: tin báo chờ (chỉ chữ) đi trước, rồi tới ảnh.
        self.assertEqual([bool(args[0].get("attachments")) for _, args in self.sent], [False, True, False, True])
        self.assertIn("chờ khoảng 1 phút", self.sent[0][1][0]["msg"])
        self.assertEqual({args[1] for _, args in self.sent}, {"g1"}, "gửi vào đúng nhóm đang hỏi")

    def test_failed_draw_gives_the_turn_back_and_refs_are_fenced(self):
        member = {"sender_uid": "u6", "thread_id": "g1", "is_group": True, "is_owner": False}
        with mock.patch("requests.post", lambda *a, **k: Resp(402, {"error": "het tien"})):
            out = self.call(member, {"kind": "image", "prompt": "x"})
        self.assertFalse(out["success"])
        self.assertEqual(self.tools._media_used("u6", "image"), 0, "lỗi thì trả lại lượt")
        out = self.call(member, {"kind": "image", "prompt": "x", "images": [str(self.home.name) + "/../secret.env"]})
        self.assertIn("ảnh mẫu", out["error"])

    def test_switch_gate_by_kind(self):
        turn = {"sender_uid": "u7", "thread_id": "g1", "is_group": True, "is_owner": False}
        rules = {"features": {"studioImage": False}}
        with mock.patch.object(self.tools, "_studio_rules", lambda t: rules):
            blocked = self.tools._studio_block(turn, {"kind": "image"}, "zalo_media")
            self.assertEqual(blocked["action"], "block")
            self.assertEqual(self.tools._studio_block(turn, {}, "zalo_media")["action"], "block", "thiếu kind = ảnh")
        with mock.patch.object(self.tools, "_studio_rules", lambda t: {"features": {"studioImage": True}}):
            self.assertIsNone(self.tools._studio_block(turn, {"kind": "image"}, "zalo_media"))

    def test_video_kind_is_gone(self):
        member = {"sender_uid": "u8", "thread_id": "g1", "is_group": True, "is_owner": False}
        out = self.call(member, {"kind": "video", "prompt": "phố đêm"})
        self.assertFalse(out["success"])
        self.assertIn("không còn tạo video AI", out["error"])
        self.assertIn("kind phải là image", self.call(member, {"kind": "gif", "prompt": "x"})["error"])
        self.assertEqual(self.sent, [])
