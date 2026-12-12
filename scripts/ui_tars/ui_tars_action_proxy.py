#!/usr/bin/env python3
"""Loopback UI-TARS-1.5 Thought/Action adapter for the frozen FakeApps evaluator."""

from __future__ import annotations

import argparse
import ast
import asyncio
import base64
import copy
import hashlib
import json
import math
import re
import struct
import time
import uuid
from collections import Counter
from pathlib import Path
from typing import Any

from aiohttp import ClientSession, ClientTimeout, web

ADAPTER_ID = "fakeapps-ui-tars-1.5-action-adapter-v1"
LOG_SCHEMA = "fakeapps-ui-tars-proxy-log-v1"
IMAGE_FACTOR = 28
MIN_PIXELS = 4 * 28 * 28
MAX_PIXELS = 16384 * 28 * 28
NATIVE_SYSTEM_PROMPT = """You are a GUI agent. The user message contains a task, action history, and exactly two screenshots: previous then current. Perform exactly one next action from the CURRENT screenshot.

Output exactly:
Thought: brief reasoning
Action: one action expression

Action space:
click(start_box='(x,y)')
left_double(start_box='(x,y)')
right_single(start_box='(x,y)')
drag(start_box='(x1,y1)', end_box='(x2,y2)')
hotkey(key='ctrl c')
type(content='text')
scroll(start_box='(x,y)', direction='down or up or right or left')
wait()
finished(content='visible evidence that the complete task is done')
failed(content='specific reason no reasonable action can make progress')

Coordinates are absolute integer pixels in the Qwen2.5-VL resized CURRENT screenshot, not normalized coordinates and not document coordinates. Use the target center. Call exactly one action. For text submission, first use type without a trailing newline, then use hotkey(key='enter') on a later step after observing the typed text."""
NATIVE_OUTPUT_BLOCK = """== OUTPUT ==
Use ByteDance UI-TARS syntax exactly:
Thought: brief reasoning
Action: exactly one of click(start_box='(x,y)'), left_double(start_box='(x,y)'), right_single(start_box='(x,y)'), drag(start_box='(x1,y1)', end_box='(x2,y2)'), hotkey(key='ctrl c'), type(content='text'), scroll(start_box='(x,y)', direction='down or up or right or left'), wait(), finished(content='evidence'), or failed(content='reason').
Coordinates must be absolute integer pixels in the Qwen2.5-VL resized CURRENT screenshot. Never output JSON, markdown, multiple actions, normalized coordinates, or document-offset coordinates.
Do not append a newline to type content; submit with hotkey(key='enter') on a later step."""


class AdapterError(ValueError):
    pass


def sha256_bytes(value: bytes) -> str:
    return hashlib.sha256(value).hexdigest()


def smart_resize(height: int, width: int) -> tuple[int, int]:
    if height <= 0 or width <= 0 or max(height, width) / min(height, width) > 200:
        raise AdapterError("invalid_image_dimensions")
    h_bar = max(IMAGE_FACTOR, round(height / IMAGE_FACTOR) * IMAGE_FACTOR)
    w_bar = max(IMAGE_FACTOR, round(width / IMAGE_FACTOR) * IMAGE_FACTOR)
    if h_bar * w_bar > MAX_PIXELS:
        beta = math.sqrt((height * width) / MAX_PIXELS)
        h_bar = math.floor(height / beta / IMAGE_FACTOR) * IMAGE_FACTOR
        w_bar = math.floor(width / beta / IMAGE_FACTOR) * IMAGE_FACTOR
    elif h_bar * w_bar < MIN_PIXELS:
        beta = math.sqrt(MIN_PIXELS / (height * width))
        h_bar = math.ceil(height * beta / IMAGE_FACTOR) * IMAGE_FACTOR
        w_bar = math.ceil(width * beta / IMAGE_FACTOR) * IMAGE_FACTOR
    return h_bar, w_bar


def decode_png_data_url(url: str) -> tuple[bytes, int, int]:
    match = re.fullmatch(r"data:image/png;base64,(.+)", str(url), re.DOTALL)
    if not match:
        raise AdapterError("image_must_be_png_data_url")
    try:
        raw = base64.b64decode(match.group(1), validate=True)
    except Exception as exc:
        raise AdapterError("invalid_png_base64") from exc
    if len(raw) < 24 or raw[:8] != b"\x89PNG\r\n\x1a\n" or raw[12:16] != b"IHDR":
        raise AdapterError("invalid_png_header")
    width, height = struct.unpack(">II", raw[16:24])
    return raw, width, height


def image_descriptors(messages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    rows = []
    for message in messages:
        for part in message.get("content", []) if isinstance(message.get("content"), list) else []:
            if isinstance(part, dict) and part.get("type") == "image_url":
                raw, width, height = decode_png_data_url(part.get("image_url", {}).get("url", ""))
                rows.append({"sha256": sha256_bytes(raw), "bytes": len(raw), "width": width, "height": height})
    return rows


def parse_coordinate_value(value: Any) -> list[float]:
    if isinstance(value, (tuple, list)):
        raw = list(value)
    elif isinstance(value, str):
        cleaned = re.sub(r"</?(?:point|bbox)>", " ", value)
        cleaned = cleaned.replace("<|box_start|>", " ").replace("<|box_end|>", " ")
        raw = re.findall(r"[-+]?(?:\d+(?:\.\d*)?|\.\d+)", cleaned)
    else:
        raise AdapterError("coordinate_must_be_string_or_sequence")
    if len(raw) not in (2, 4):
        raise AdapterError("coordinate_requires_two_or_four_numbers")
    try:
        values = [float(item) for item in raw]
    except Exception as exc:
        raise AdapterError("coordinate_is_not_numeric") from exc
    if not all(math.isfinite(item) for item in values):
        raise AdapterError("coordinate_is_not_finite")
    return values


def normalize_point(value: Any, resized_width: int, resized_height: int) -> tuple[int, int]:
    values = parse_coordinate_value(value)
    x, y = (values[0], values[1]) if len(values) == 2 else (
        (values[0] + values[2]) / 2, (values[1] + values[3]) / 2
    )
    if x < 0 or y < 0 or x > resized_width or y > resized_height:
        raise AdapterError(f"absolute_coordinate_out_of_range:{x:g},{y:g}:resized={resized_width}x{resized_height}")
    return (
        min(1000, max(0, round(x * 1000 / resized_width))),
        min(1000, max(0, round(y * 1000 / resized_height))),
    )


def normalize_key(value: Any) -> tuple[str, list[str]]:
    if not isinstance(value, str) or not value.strip():
        raise AdapterError("hotkey_requires_nonempty_key")
    tokens = [item for item in re.split(r"[\s+]+", value.strip()) if item]
    modifier_names = {"ctrl": "Control", "control": "Control", "cmd": "Meta", "command": "Meta",
                      "meta": "Meta", "alt": "Alt", "shift": "Shift"}
    modifiers, keys = [], []
    for token in tokens:
        mapped = modifier_names.get(token.lower())
        if mapped:
            if mapped not in modifiers:
                modifiers.append(mapped)
        else:
            keys.append(token)
    if len(keys) != 1:
        raise AdapterError("hotkey_requires_exactly_one_nonmodifier_key")
    aliases = {"return": "Enter", "enter": "Enter", "esc": "Escape", "escape": "Escape",
               "space": "Space", "tab": "Tab", "backspace": "Backspace", "delete": "Delete",
               "up": "ArrowUp", "down": "ArrowDown", "left": "ArrowLeft", "right": "ArrowRight"}
    return aliases.get(keys[0].lower(), keys[0]), modifiers


def parse_ui_tars_response(text: str, viewport_width: int, viewport_height: int) -> tuple[dict[str, Any], dict[str, Any]]:
    if not isinstance(text, str) or not text.strip():
        raise AdapterError("empty_model_response")
    markers = list(re.finditer(r"(?im)^\s*Action:\s*", text))
    if len(markers) != 1:
        raise AdapterError(f"expected_exactly_one_action_marker:{len(markers)}")
    marker = markers[0]
    thought = re.sub(r"(?is)^\s*(?:Thought|Reflection|Action_Summary)\s*:\s*", "", text[:marker.start()].strip()).strip()
    try:
        call = ast.parse(text[marker.end():].strip(), mode="eval").body
    except SyntaxError as exc:
        raise AdapterError("action_expression_invalid_python_syntax") from exc
    if not isinstance(call, ast.Call) or not isinstance(call.func, ast.Name) or call.args:
        raise AdapterError("action_must_be_one_named_call_with_keyword_arguments")
    if any(keyword.arg is None for keyword in call.keywords):
        raise AdapterError("action_kwargs_expansion_forbidden")
    try:
        kwargs = {str(keyword.arg): ast.literal_eval(keyword.value) for keyword in call.keywords}
    except Exception as exc:
        raise AdapterError("action_argument_must_be_literal") from exc
    if len(kwargs) != len(call.keywords):
        raise AdapterError("duplicate_action_argument")
    name = call.func.id.strip().lower()
    resized_height, resized_width = smart_resize(viewport_height, viewport_width)
    point = kwargs.get("start_box", kwargs.get("start_point", kwargs.get("point")))
    warnings = []

    if name in {"click", "left_single", "left_click", "left_double", "double_click", "right_single", "right_click"}:
        x, y = normalize_point(point, resized_width, resized_height)
        action = {"type": "click", "x": x, "y": y,
                  "button": "right" if name in {"right_single", "right_click"} else "left",
                  "click_count": 2 if name in {"left_double", "double_click"} else 1}
    elif name == "drag":
        sx, sy = normalize_point(kwargs.get("start_box", kwargs.get("start_point")), resized_width, resized_height)
        ex, ey = normalize_point(kwargs.get("end_box", kwargs.get("end_point")), resized_width, resized_height)
        action = {"type": "drag", "startX": sx, "startY": sy, "endX": ex, "endY": ey,
                  "steps": 12, "duration_ms": 450}
    elif name in {"hotkey", "press"}:
        key, modifiers = normalize_key(kwargs.get("key"))
        action = {"type": "press", "key": key, "modifiers": modifiers}
    elif name in {"type", "input"}:
        content = kwargs.get("content", kwargs.get("text"))
        if not isinstance(content, str):
            raise AdapterError("type_requires_string_content")
        stripped = content.rstrip("\r\n")
        if stripped != content:
            warnings.append("ui_tars_trailing_newline_stripped_submit_requires_later_hotkey")
        action = {"type": "input", "text": stripped, "mode": "replace", "target": "focused"}
    elif name == "scroll":
        direction = str(kwargs.get("direction", "")).strip().lower()
        deltas = {"down": (0, 500), "up": (0, -500), "right": (500, 0), "left": (-500, 0)}
        if direction not in deltas:
            raise AdapterError("scroll_direction_invalid")
        origin = point if point is not None else (resized_width / 2, resized_height / 2)
        ox, oy = normalize_point(origin, resized_width, resized_height)
        dx, dy = deltas[direction]
        action = {"type": "scroll", "deltaX": dx, "deltaY": dy, "originX": ox, "originY": oy}
    elif name == "wait":
        action = {"type": "wait", "ms": 5000}
    elif name in {"finished", "finish"}:
        reason = kwargs.get("content", kwargs.get("reason", thought))
        action = {"type": "finish", "status": "success", "reason": str(reason or thought)}
    elif name in {"failed", "fail", "call_user"}:
        reason = kwargs.get("content", kwargs.get("reason", thought))
        action = {"type": "finish", "status": "failed", "reason": str(reason or thought)}
    else:
        raise AdapterError(f"unsupported_ui_tars_action:{name}")

    return (
        {"action": action, "reasoning": thought, "warnings": warnings},
        {"native_action": name, "viewport_width": viewport_width, "viewport_height": viewport_height,
         "resized_width": resized_width, "resized_height": resized_height},
    )


def _to_absolute_history(text: str, resized_width: int, resized_height: int) -> str:
    def point_repl(match: re.Match[str]) -> str:
        return f"point_abs={round(int(match.group(1)) * resized_width / 1000)},{round(int(match.group(2)) * resized_height / 1000)}"

    def drag_repl(match: re.Match[str]) -> str:
        values = [int(match.group(i)) for i in range(1, 5)]
        return (
            f"drag_abs={round(values[0] * resized_width / 1000)},{round(values[1] * resized_height / 1000)}"
            f"->{round(values[2] * resized_width / 1000)},{round(values[3] * resized_height / 1000)}"
        )

    text = re.sub(r"\bpoint=(\d+),(\d+)", point_repl, text)
    return re.sub(r"\bdrag=(\d+),(\d+)->(\d+),(\d+)", drag_repl, text)


def transform_text(text: str, resized_width: int, resized_height: int) -> str:
    value = str(text)
    value = re.sub(r"(?m)^2\. Point coordinates are integers normalized to 0\.\.1000.*$",
                   "2. Output absolute integer pixels in the Qwen2.5-VL resized CURRENT screenshot; the adapter performs deterministic canonical mapping.", value)
    value = re.sub(r"(?m)^2\. Coordinates are integer viewport pixels.*$",
                   "2. Output absolute integer pixels in the Qwen2.5-VL resized CURRENT screenshot; the adapter performs deterministic canonical mapping.", value)
    value = re.sub(r"\n== OUTPUT ==\n.*?(?=\n== [^\n]+ ==\n|\Z)", "\n" + NATIVE_OUTPUT_BLOCK,
                   value, flags=re.DOTALL)
    value = value.replace("Output corrected JSON only.", "Output one corrected UI-TARS Thought/Action pair only.")
    value = value.replace("Return exactly one corrected action JSON object for the same intended target.",
                          "Return exactly one corrected UI-TARS Thought/Action pair for the same intended target.")
    value = value.replace("The previous GUI action JSON was rejected", "The previous UI-TARS action was rejected")
    return _to_absolute_history(value, resized_width, resized_height)


def transform_messages(messages: list[dict[str, Any]], resized_width: int, resized_height: int) -> list[dict[str, Any]]:
    output = copy.deepcopy(messages)
    for message in output:
        if message.get("role") == "system":
            message["content"] = NATIVE_SYSTEM_PROMPT
        elif isinstance(message.get("content"), str):
            message["content"] = transform_text(message["content"], resized_width, resized_height)
        elif isinstance(message.get("content"), list):
            for part in message["content"]:
                if isinstance(part, dict) and part.get("type") == "text":
                    part["text"] = transform_text(part.get("text", ""), resized_width, resized_height)
    return output


def loggable_messages(messages: list[dict[str, Any]], images: list[dict[str, Any]]) -> list[dict[str, Any]]:
    result, index = copy.deepcopy(messages), 0
    for message in result:
        for part in message.get("content", []) if isinstance(message.get("content"), list) else []:
            if isinstance(part, dict) and part.get("type") == "image_url":
                descriptor = images[index] if index < len(images) else {"error": "missing_descriptor"}
                index += 1
                part.clear()
                part.update({"type": "image", **descriptor})
    return result


class Proxy:
    def __init__(self, upstream: str, log_path: Path, served_model: str, timeout_seconds: float) -> None:
        self.upstream, self.log_path, self.served_model = upstream, log_path, served_model
        self.timeout = ClientTimeout(total=timeout_seconds)
        self.session: ClientSession | None = None
        self.lock, self.metrics = asyncio.Lock(), Counter()

    async def start(self, _app: web.Application) -> None:
        self.log_path.parent.mkdir(parents=True, exist_ok=True)
        self.session = ClientSession(timeout=self.timeout)

    async def stop(self, _app: web.Application) -> None:
        if self.session is not None:
            await self.session.close()

    async def write_log(self, payload: dict[str, Any]) -> None:
        async with self.lock:
            with self.log_path.open("a", encoding="utf-8") as handle:
                handle.write(json.dumps(payload, sort_keys=True, ensure_ascii=False) + "\n")

    async def health(self, _request: web.Request) -> web.Response:
        return web.json_response({"adapter_id": ADAPTER_ID, "served_model": self.served_model,
                                  "metrics": dict(self.metrics)})

    async def reset(self, request: web.Request) -> web.Response:
        if request.remote not in {"127.0.0.1", "::1", None}:
            raise web.HTTPForbidden()
        async with self.lock:
            self.log_path.write_text("", encoding="utf-8")
            self.metrics.clear()
            self.log_path.write_text(json.dumps({"schema_version": LOG_SCHEMA, "event": "formal_reset",
                                                  "adapter_id": ADAPTER_ID, "at_epoch": time.time()},
                                                 sort_keys=True) + "\n", encoding="utf-8")
        return web.json_response({"ok": True, "adapter_id": ADAPTER_ID})

    async def models(self, _request: web.Request) -> web.Response:
        assert self.session is not None
        url = self.upstream.rsplit("/v1/chat/completions", 1)[0] + "/v1/models"
        async with self.session.get(url) as response:
            return web.Response(status=response.status, body=await response.read(),
                                content_type=response.content_type)

    async def chat(self, request: web.Request) -> web.Response:
        request_id, started = uuid.uuid4().hex, time.monotonic()
        self.metrics["requests"] += 1
        try:
            payload = await request.json()
            messages = payload.get("messages")
            if not isinstance(messages, list):
                raise AdapterError("messages_must_be_array")
            images = image_descriptors(messages)
            if len(images) != 2:
                raise AdapterError(f"expected_exactly_two_images:{len(images)}")
            if any((row["width"], row["height"]) != (1280, 940) for row in images):
                raise AdapterError(f"unexpected_viewport:{[(row['width'], row['height']) for row in images]}")
            resized_height, resized_width = smart_resize(images[-1]["height"], images[-1]["width"])
            upstream_payload = copy.deepcopy(payload)
            upstream_payload["messages"] = transform_messages(messages, resized_width, resized_height)
            upstream_payload["model"] = self.served_model
            for key in ("tools", "tool_choice", "parallel_tool_calls", "response_format",
                        "enable_thinking", "logprobs", "top_logprobs", "return_token_ids"):
                upstream_payload.pop(key, None)
            log_messages = loggable_messages(upstream_payload["messages"], images)
            transformed_sha = sha256_bytes(json.dumps(log_messages, sort_keys=True, ensure_ascii=False,
                                                       separators=(",", ":")).encode())
        except (AdapterError, json.JSONDecodeError) as exc:
            self.metrics["adapter_input_errors"] += 1
            await self.write_log({"schema_version": LOG_SCHEMA, "event": "request_rejected",
                                  "adapter_id": ADAPTER_ID, "request_id": request_id, "error": str(exc)})
            return web.json_response({"error": {"message": f"ui_tars_adapter_input_error:{exc}"}}, status=400)

        assert self.session is not None
        try:
            async with self.session.post(self.upstream, json=upstream_payload) as response:
                raw_body, status, content_type = await response.read(), response.status, response.content_type
        except Exception as exc:
            self.metrics["upstream_transport_errors"] += 1
            await self.write_log({"schema_version": LOG_SCHEMA, "event": "request", "adapter_id": ADAPTER_ID,
                                  "request_id": request_id, "transformed_messages_sha256": transformed_sha,
                                  "images": images, "messages": log_messages, "upstream_status": 0,
                                  "error": type(exc).__name__,
                                  "elapsed_ms": round((time.monotonic() - started) * 1000)})
            return web.json_response({"error": {"message": f"ui_tars_upstream_transport:{type(exc).__name__}"}}, status=502)

        record = {"schema_version": LOG_SCHEMA, "event": "request", "adapter_id": ADAPTER_ID,
                  "request_id": request_id, "transformed_messages_sha256": transformed_sha,
                  "images": images, "messages": log_messages, "upstream_status": status,
                  "elapsed_ms": round((time.monotonic() - started) * 1000)}
        if status != 200:
            self.metrics[f"upstream_http_{status}"] += 1
            record.update({"raw_response_sha256": sha256_bytes(raw_body),
                           "raw_response_excerpt": raw_body[:1000].decode("utf-8", "replace")})
            await self.write_log(record)
            return web.Response(status=status, body=raw_body, content_type=content_type)

        try:
            data = json.loads(raw_body)
            choice = data["choices"][0]
            raw_text = str(choice["message"].get("content") or "")
            response_model = str(data.get("model") or "")
            envelope, parse_meta = parse_ui_tars_response(raw_text, images[-1]["width"], images[-1]["height"])
        except (KeyError, IndexError, TypeError, json.JSONDecodeError, AdapterError) as exc:
            self.metrics["model_parse_failures"] += 1
            try:
                data = json.loads(raw_body)
                raw_text = str(data.get("choices", [{}])[0].get("message", {}).get("content") or "")
                response_model = str(data.get("model") or "")
            except Exception:
                data, raw_text, response_model = {}, raw_body.decode("utf-8", "replace"), ""
            record.update({"response_model": response_model, "raw_model_response": raw_text,
                           "raw_model_response_sha256": sha256_bytes(raw_text.encode()),
                           "parse_success": False, "parse_error": str(exc),
                           "usage": data.get("usage") if isinstance(data, dict) else None})
            await self.write_log(record)
            return web.json_response(data)

        self.metrics["model_parse_successes"] += 1
        choice["message"]["content"] = json.dumps(envelope, ensure_ascii=False, separators=(",", ":"))
        record.update({"response_model": response_model, "raw_model_response": raw_text,
                       "raw_model_response_sha256": sha256_bytes(raw_text.encode()),
                       "parse_success": True, "parse_meta": parse_meta,
                       "canonical_envelope": envelope, "usage": data.get("usage")})
        await self.write_log(record)
        return web.json_response(data)


def build_app(proxy: Proxy) -> web.Application:
    app = web.Application(client_max_size=100 * 1024 * 1024)
    app.router.add_get("/health", proxy.health)
    app.router.add_post("/admin/reset", proxy.reset)
    app.router.add_get("/v1/models", proxy.models)
    app.router.add_post("/v1/chat/completions", proxy.chat)
    app.on_startup.append(proxy.start)
    app.on_cleanup.append(proxy.stop)
    return app


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--listen-port", type=int, required=True)
    parser.add_argument("--upstream", required=True)
    parser.add_argument("--log-path", type=Path, required=True)
    parser.add_argument("--served-model", required=True)
    parser.add_argument("--timeout-seconds", type=float, default=240)
    args = parser.parse_args()
    web.run_app(build_app(Proxy(args.upstream, args.log_path, args.served_model, args.timeout_seconds)),
                host="127.0.0.1", port=args.listen_port, access_log=None)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
