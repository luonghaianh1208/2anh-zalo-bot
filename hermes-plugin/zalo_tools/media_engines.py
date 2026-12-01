"""Nguồn vẽ ảnh AI (dashboard › Khoá API & Model › Tạo ảnh).

Danh sách nguồn xếp ưu tiên — ``2anh`` (API shop 2Anh AI, eco-gpt-image-2), ``9router`` (cổng AI của bot, model tuỳ
chọn), ``codex`` (ChatGPT qua đăng nhập Codex của Hermes). Nguồn tắt hoặc chưa sẵn sàng (thiếu khoá) bị bỏ qua; nguồn
lỗi thì thử nguồn bật kế tiếp. Dùng chung cho công cụ ``image_generate`` (provider ``2anh``) và ảnh AI của 2Anh Studio.
Bot không tạo video AI.

Cài đặt ở ``<HERMES_HOME>/zalo/media-engines.json`` (dashboard ghi, đọc lại theo mtime — đổi là áp dụng ngay):

    {"image": {"engines": [{"id": "2anh", "enabled": true, "model": "eco-gpt-image-2"}, ...]}}

Cài đặt cũ có nguồn ``stali`` (đã bỏ) được đổi thành ``2anh`` ở đúng vị trí, giữ bật/tắt.

Khoá: ``SHOP_2ANH_API_KEY`` (2Anh AI), ``ANH_AI_KEY`` hoặc ``model.api_key`` (9router) — đọc qua kho khoá (đổi khoá có
hiệu lực ngay, khoá dự phòng tự đổi khi lỗi). Lỗi trả về không bao giờ chứa khoá.
"""

from __future__ import annotations

import base64
import json
import logging
import mimetypes
import os
import threading
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

logger = logging.getLogger(__name__)

IMAGE_ENGINES = ("2anh", "9router", "codex")
ENGINE_LABELS = {"2anh": "2Anh AI", "9router": "9router", "codex": "ChatGPT"}
DEFAULT_MODELS = {"2anh": "eco-gpt-image-2", "9router": "ag/gemini-3.1-flash-image", "codex": "gpt-image-2-medium"}
LEGACY_ENGINES = {"stali": "2anh"}   # nguồn đã bỏ → nguồn thay ở đúng vị trí ưu tiên
SHOP_URL = "https://api.2anhaieducation.pro.vn/v1"
NINEROUTER_URL = "http://127.0.0.1:20128/v1"
SIZES = {"landscape": "1536x1024", "square": "1024x1024", "portrait": "1024x1536"}
IMAGE_TIMEOUT = 300
MAX_REFS = 4
MAX_REF_BYTES = 20 * 1024 * 1024
MAX_IMAGE_BYTES = 25 * 1024 * 1024
HINTS = {401: "khoá sai hoặc đã bị thu hồi", 402: "hết số dư ví — nạp thêm", 403: "khoá không có quyền",
         404: "sai địa chỉ hoặc model không có", 429: "đang bị giới hạn lượt — thử lại sau"}

_lock = threading.Lock()
_cache: Dict[str, Any] = {"mtime": None, "data": None}


class EngineError(Exception):
    """Một nguồn không tạo được (thông điệp ngắn, tiếng Việt, không chứa khoá)."""


# -- cài đặt -------------------------------------------------------------------------------------------------------

def _hermes_home() -> Path:
    try:
        from hermes_constants import get_hermes_home
        return Path(get_hermes_home())
    except Exception:
        return Path(os.getenv("HERMES_HOME") or Path.home() / ".hermes")


def settings_file() -> Path:
    return _hermes_home() / "zalo" / "media-engines.json"


def status_file() -> Path:
    return _hermes_home() / "zalo" / "media-status.json"


def normalize(raw: Any) -> Dict[str, Any]:
    """Cài đặt hợp lệ: đủ 3 nguồn ảnh (thiếu thì thêm cuối, bật), model chuỗi ngắn. Nguồn cũ ``stali`` → ``2anh``
    (giữ vị trí, bật/tắt; model về mặc định vì tên model Stali không dùng được ở 2Anh)."""
    src = raw if isinstance(raw, dict) else {}
    image = src.get("image") if isinstance(src.get("image"), dict) else {}
    engines: List[Dict[str, Any]] = []
    for e in image.get("engines") or []:
        if not isinstance(e, dict):
            continue
        eid, legacy = LEGACY_ENGINES.get(e.get("id"), e.get("id")), e.get("id") in LEGACY_ENGINES
        if eid not in IMAGE_ENGINES or any(x["id"] == eid for x in engines):
            continue
        model = "" if legacy else str(e.get("model") or "").strip()[:120]
        engines.append({"id": eid, "enabled": e.get("enabled") is not False, "model": model or DEFAULT_MODELS[eid]})
    for eid in IMAGE_ENGINES:
        if not any(x["id"] == eid for x in engines):
            engines.append({"id": eid, "enabled": True, "model": DEFAULT_MODELS[eid]})
    return {"image": {"engines": engines}}


def settings() -> Dict[str, Any]:
    path = settings_file()
    try:
        mtime = path.stat().st_mtime
    except OSError:
        mtime = None
    with _lock:
        if _cache["data"] is not None and _cache["mtime"] == mtime:
            return _cache["data"]
        raw: Any = {}
        if mtime is not None:
            try:
                raw = json.loads(path.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                logger.warning("[zalo] media-engines.json hỏng — dùng mặc định")
        data = normalize(raw)
        if mtime is None:   # chưa lưu lần nào: 9router dùng model ảnh đang cấu hình cho Studio
            env_model = _setting("ZALO_STUDIO_IMAGE_MODEL") or _setting("ANH_AI_MO_HINH")
            if env_model:
                next(e for e in data["image"]["engines"] if e["id"] == "9router")["model"] = env_model[:120]
        _cache.update(mtime=mtime, data=data)
        return data


# -- khoá / địa chỉ -----------------------------------------------------------------------------------------------

def _setting(name: str) -> str:
    try:
        from agent.secret_scope import UnscopedSecretError, get_secret
        try:
            return str(get_secret(name, "") or "").strip()
        except UnscopedSecretError:
            return os.getenv(name, "").strip()
    except Exception:
        return os.getenv(name, "").strip()


def _model_conf() -> Dict[str, Any]:
    try:
        from hermes_cli.config import load_config
        m = (load_config() or {}).get("model")
        return m if isinstance(m, dict) else {}
    except Exception:
        return {}


def shop_target() -> Tuple[str, str]:
    return (_setting("SHOP_2ANH_BASE_URL") or SHOP_URL).rstrip("/"), _setting("SHOP_2ANH_API_KEY")


def router_target() -> Tuple[str, str]:
    m = _model_conf()
    url = _setting("ZALO_STUDIO_IMAGE_URL") or _setting("ANH_AI_URL") or str(m.get("base_url") or "") or NINEROUTER_URL
    return url.rstrip("/"), _setting("ANH_AI_KEY") or str(m.get("api_key") or "")


def _codex():
    try:
        from agent.image_gen_registry import get_provider
        return get_provider("openai-codex")
    except Exception:
        return None


def codex_available() -> bool:
    p = _codex()
    try:
        ok = bool(p and p.is_available())
    except Exception:
        ok = False
    try:
        status_file().parent.mkdir(parents=True, exist_ok=True)
        status_file().write_text(json.dumps({"codex": ok, "at": int(time.time())}), encoding="utf-8")
    except OSError:
        pass
    return ok


def ready(engine_id: str) -> bool:
    if engine_id == "2anh":
        return bool(shop_target()[1])
    if engine_id == "9router":
        return bool(router_target()[0])
    if engine_id == "codex":
        return codex_available()
    return False


def active_image_engines() -> List[Dict[str, Any]]:
    return [e for e in settings()["image"]["engines"] if e["enabled"] and ready(e["id"])]


# -- vẽ ảnh ---------------------------------------------------------------------------------------------------------

def sniff(data: bytes) -> Optional[str]:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def image_field(ref: str) -> str:
    """URL http(s) và data URL gửi nguyên; tệp trong máy → data URL base64 (qua chốt chặn đọc tệp của Hermes)."""
    ref = ref.strip()
    if ref.lower().startswith(("https://", "http://", "data:")):
        return ref
    from agent.file_safety import raise_if_read_blocked

    raise_if_read_blocked(ref)
    if os.path.getsize(ref) > MAX_REF_BYTES:
        raise EngineError("ảnh tham chiếu quá lớn (tối đa 20 MB)")
    with open(ref, "rb") as fh:
        data = fh.read()
    mime = mimetypes.guess_type(ref)[0] or "image/png"
    return f"data:{mime};base64,{base64.b64encode(data).decode('ascii')}"


def http_error(status: int, payload: Any, raw: str = "") -> str:
    msg = ""
    if isinstance(payload, dict):
        err = payload.get("error")
        msg = str(err.get("message") or err.get("type") or "") if isinstance(err, dict) else str(err or "")
    msg = " ".join((msg or raw or "").split())[:200]
    hint = HINTS.get(status, "")
    return f"lỗi {status}{f' ({hint})' if hint else ''}{f': {msg}' if msg else ''}"


def _openai_image(base: str, key: str, model: str, prompt: str, size: str, refs: List[str]) -> bytes:
    """Gọi chuẩn OpenAI Images (generations, hoặc edits khi có ảnh tham chiếu) → byte ảnh."""
    import requests

    body: Dict[str, Any] = {"model": model, "prompt": prompt, "size": size, "n": 1}
    path = "/images/generations"
    if refs:
        images = [image_field(r) for r in refs[:MAX_REFS]]
        body["image"] = images[0] if len(images) == 1 else images
        path = "/images/edits"
    headers = {"Content-Type": "application/json"}
    if key:
        headers["Authorization"] = f"Bearer {key}"
    try:
        resp = requests.post(base + path, json=body, headers=headers, timeout=IMAGE_TIMEOUT)
    except Exception as exc:
        raise EngineError(f"không gọi được ({type(exc).__name__})") from None
    try:
        payload = resp.json()
    except ValueError:
        payload = None
    if resp.status_code != 200:
        raise EngineError(http_error(resp.status_code, payload, (resp.text or "")[:200]))
    try:
        first = payload["data"][0]
    except (TypeError, KeyError, IndexError):
        raise EngineError("không trả ảnh") from None
    if first.get("b64_json"):
        try:
            data = base64.b64decode(first["b64_json"])
        except (ValueError, TypeError):
            raise EngineError("trả dữ liệu ảnh hỏng") from None
    elif first.get("url"):
        try:
            got = requests.get(first["url"], timeout=60)
            got.raise_for_status()
            data = got.content
        except Exception as exc:
            raise EngineError(f"không tải được ảnh ({type(exc).__name__})") from None
    else:
        raise EngineError("không trả ảnh")
    if len(data) > MAX_IMAGE_BYTES or not sniff(data):
        raise EngineError("dữ liệu nhận về không phải ảnh")
    return data


def _aspect_of(size: str) -> str:
    try:
        w, h = (int(x) for x in size.lower().split("x", 1))
    except ValueError:
        return "square"
    return "landscape" if w > h else "portrait" if h > w else "square"


def draw_with(engine: Dict[str, Any], prompt: str, size: str, refs: List[str]) -> bytes:
    eid, model = engine["id"], engine["model"]
    if eid == "2anh":
        base, key = shop_target()
        if not key:
            raise EngineError("chưa đặt khoá 2Anh AI")
        return _openai_image(base, key, model, prompt, size, refs)
    if eid == "9router":
        base, key = router_target()
        return _openai_image(base, key, model, prompt, size, refs)
    if eid == "codex":
        p = _codex()
        if not p:
            raise EngineError("máy này chưa đăng nhập ChatGPT (Codex)")
        r = p.generate(prompt, _aspect_of(size), image_url=refs[0] if refs else None,
                       reference_image_urls=refs[1:] or None)
        if not isinstance(r, dict) or not r.get("success") or not r.get("image"):
            raise EngineError(str((r or {}).get("error") or "không trả ảnh")[:200])
        try:
            data = Path(str(r["image"])).read_bytes()
        except OSError:
            raise EngineError("không đọc được ảnh vừa vẽ") from None
        if not sniff(data):
            raise EngineError("dữ liệu nhận về không phải ảnh")
        return data
    raise EngineError("nguồn lạ")


def _ai_event(kind: str, **kw) -> None:
    """Ghi sổ sự kiện AI cho dashboard (Tổng quan › Sử dụng AI) — cố hết sức, không bao giờ làm hỏng việc vẽ/tạo."""
    try:
        try:
            from .ai_events import record
        except ImportError:  # test trong repo nạp mô-đun rời
            from ai_events import record
        record(kind, **kw)
    except Exception:
        logger.debug("[zalo] không ghi được sự kiện AI", exc_info=True)


def draw(prompt: str, *, size: Optional[str] = None, aspect: str = "square",
         refs: Optional[List[str]] = None) -> Dict[str, Any]:
    """Vẽ theo thứ tự ưu tiên: {data, engine, model, fallbacks: ["2Anh AI: lỗi 402 …"]}. Hết nguồn thì EngineError."""
    text = " ".join(str(prompt or "").split())
    if not text:
        raise EngineError("cần mô tả ảnh")
    size = size or SIZES.get(aspect, SIZES["square"])
    refs = [r for r in (refs or []) if isinstance(r, str) and r.strip()]
    engines = active_image_engines()
    if not engines:
        raise EngineError("chưa có nguồn vẽ ảnh nào bật và sẵn sàng — vào dashboard › Khoá API & Model › Tạo ảnh")
    failed: List[str] = []
    for engine in engines:
        try:
            data = draw_with(engine, text, size, refs)
        except EngineError as exc:
            failed.append(f"{ENGINE_LABELS[engine['id']]}: {exc}")
            logger.info("[zalo] vẽ ảnh qua %s lỗi — %s", engine["id"], exc)
            continue
        except Exception as exc:  # nguồn ngoài (codex) ném lỗi lạ — vẫn thử nguồn kế
            failed.append(f"{ENGINE_LABELS[engine['id']]}: {type(exc).__name__}")
            logger.warning("[zalo] vẽ ảnh qua %s lỗi", engine["id"], exc_info=True)
            continue
        _ai_event("image", engine=engine["id"], model=engine["model"], fallbacks=len(failed), turn=_zalo_turn())
        return {"data": data, "engine": engine["id"], "model": engine["model"], "fallbacks": failed}
    _ai_event("image", ok=False, fallbacks=len(failed), turn=_zalo_turn())
    raise EngineError("không nguồn nào vẽ được — " + "; ".join(failed))


# -- ghi sổ theo lượt Zalo ---------------------------------------------------------------------------------------

def _zalo_turn() -> Dict[str, Any]:
    try:
        from .tools import _turn
        turn = _turn()
    except Exception:
        return {}
    return dict(turn) if turn and turn.get("thread_id") else {}


def _send_to_turn(turn: Dict[str, Any], payload: Dict[str, Any]) -> bool:
    """Gửi vào đúng cuộc trò chuyện của lượt đã nhờ, từ luồng nền (sửa/ghép video — tools.zalo_video_edit) — bằng danh
    tính của lượt đó như xưởng Studio, nên kết nối Zalo vẫn kiểm đúng hội thoại."""
    import asyncio

    from .tools import THREAD_GROUP, THREAD_USER, _TURN, _invoke

    async def run() -> str:
        token = _TURN.set(dict(turn))
        try:
            return await _invoke("sendMessage", [payload, str(turn.get("thread_id") or ""),
                                                 THREAD_GROUP if turn.get("is_group") else THREAD_USER])
        finally:
            _TURN.reset(token)

    try:
        return bool(json.loads(asyncio.run(run())).get("success"))
    except Exception:
        logger.warning("[zalo] gửi kết quả video vào Zalo lỗi", exc_info=True)
        return False


# -- provider cho Hermes ----------------------------------------------------------------------------------------------

def make_image_provider():
    from agent.image_gen_provider import (DEFAULT_ASPECT_RATIO, ImageGenProvider, error_response,
                                          normalize_reference_images, resolve_aspect_ratio, save_b64_image,
                                          success_response)

    class RouterImageGenProvider(ImageGenProvider):
        @property
        def name(self) -> str:
            return "2anh"

        @property
        def display_name(self) -> str:
            return "2Anh (2Anh AI / 9router / ChatGPT)"

        def is_available(self) -> bool:
            return bool(active_image_engines())

        def list_models(self) -> List[Dict[str, Any]]:
            return [{"id": e["model"], "display": f"{ENGINE_LABELS[e['id']]} — {e['model']}", "speed": "", "strengths": "",
                     "price": ""} for e in settings()["image"]["engines"]]

        def default_model(self) -> Optional[str]:
            first = active_image_engines()
            return first[0]["model"] if first else None

        def capabilities(self) -> Dict[str, Any]:
            return {"modalities": ["text", "image"], "max_reference_images": MAX_REFS}

        def generate(self, prompt: str, aspect_ratio: str = DEFAULT_ASPECT_RATIO, *, image_url: Optional[str] = None,
                     reference_image_urls: Optional[List[str]] = None, **kwargs: Any) -> Dict[str, Any]:
            aspect = resolve_aspect_ratio(aspect_ratio)
            refs = ([image_url] if isinstance(image_url, str) and image_url.strip() else [])
            refs += normalize_reference_images(reference_image_urls) or []
            try:
                got = draw(prompt, aspect=aspect, refs=refs)
            except EngineError as exc:
                return error_response(error=f"Chưa vẽ được ảnh: {exc}", error_type="api_error", provider="2anh",
                                      prompt=prompt or "", aspect_ratio=aspect)
            path = save_b64_image(base64.b64encode(got["data"]).decode("ascii"), prefix=f"2anh_{got['engine']}",
                                  extension=sniff(got["data"]) or "png")
            extra: Dict[str, Any] = {"engine": ENGINE_LABELS[got["engine"]]}
            if got["fallbacks"]:
                extra["note"] = "Nguồn ưu tiên lỗi nên đã dùng nguồn dự phòng: " + "; ".join(got["fallbacks"])
            return success_response(image=str(path), model=got["model"], prompt=prompt, aspect_ratio=aspect,
                                    provider=f"2anh/{got['engine']}", modality="image" if refs else "text", extra=extra)

    return RouterImageGenProvider()


def register(ctx) -> None:
    ctx.register_image_gen_provider(make_image_provider())
    # Dashboard chỉ hiện nguồn ChatGPT ở máy đã đăng nhập Codex: ghi trạng thái sau khi các backend lõi đã nạp xong.
    timer = threading.Timer(30, codex_available)
    timer.daemon = True
    timer.start()
