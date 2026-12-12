#!/usr/bin/env python3
"""Drive a real browser with recorded actions and check its independent verdict."""

import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading

ROOT = Path(__file__).resolve().parents[1]
TASK = "museum-flow__hard__005"
# Demonstration coordinates on the normalized 0..1000 grid. No score is supplied.
ACTIONS = [
    ("click", {"point": [87, 301]}),  # open the exhibit panel
    ("click", {"point": [497, 412]}),  # select E-221
    ("click", {"point": [918, 206]}),  # new work order
    ("click", {"point": [497, 495]}),  # select priority
    ("click", {"point": [497, 605]}),  # P1
    ("click", {"point": [658, 673]}),  # create
    ("click", {"point": [892, 915]}),  # inspect the queue
    ("scroll", {"deltaX": 0, "deltaY": 150}),
    ("click", {"point": [892, 947]}),  # advance
]
FINISH = ("finish", {"status": "success", "reason": "End of the example."})


class Replay(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        request = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        images = [
            part
            for msg in request["messages"]
            if isinstance(msg["content"], list)
            for part in msg["content"]
            if part["type"] == "image_url"
        ]
        i = len(self.server.requests)
        self.server.requests.append(
            (
                len(images),
                request.get("temperature"),
                request.get("top_p"),
                request.get("max_tokens"),
                request.get("tool_choice"),
                request.get("parallel_tool_calls"),
                request.get("seed"),
            )
        )
        if i >= len(self.server.actions):
            self.send_error(400, "No more actions to replay")
            return
        name, args = self.server.actions[i]
        function = {
            "name": "gui_" + name,
            "arguments": json.dumps(dict(args, reasoning=f"Replay input {i + 1}.")),
        }
        call = {"type": "function", "id": f"call_{i + 1}", "function": function}
        message = {"role": "assistant", "content": None, "tool_calls": [call]}
        response = {"choices": [{"message": message, "finish_reason": "tool_calls"}]}
        data = json.dumps(response).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--stop-early",
        action="store_true",
        help="Declare success after just two actions and expect a failure",
    )
    args = parser.parse_args()
    actions = (ACTIONS[:2] if args.stop_early else ACTIONS) + [FINISH]
    base = ROOT / "artifacts"
    base.mkdir(exist_ok=True)
    out = Path(tempfile.mkdtemp(dir=base, prefix="museum-"))
    with ThreadingHTTPServer(("127.0.0.1", 0), Replay) as server:
        server.requests = []
        server.actions = actions
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            subprocess.run(
                [
                    sys.executable,
                    str(ROOT / "tools/evaluate.py"),
                    "--model",
                    "local-replay",
                    "--task",
                    TASK,
                    "--output",
                    str(out),
                    "--endpoint",
                    f"http://127.0.0.1:{server.server_port}/v1/chat/completions",
                ],
                cwd=ROOT,
                env=dict(os.environ, GUI_AGENT_QWEN_API_KEY="local-replay"),
                check=True,
                timeout=180,
            )
        finally:
            server.shutdown()
    print("Evidence:", out)
    assert server.requests == [(2, 0, 1, 512, "required", False, 0)] * len(actions), (
        server.requests
    )
    (result_path,) = out.rglob("result.json")
    result = json.loads(result_path.read_text(encoding="utf-8"))
    assert result["templateId"] == TASK
    seen = set()
    checkpoints = []
    with (result_path.parent / "events.jsonl").open(encoding="utf-8") as log:
        steps = [e for e in map(json.loads, log) if e["type"] == "step_result"]
    assert len(steps) == len(actions) - 1
    for step, (kind, _) in zip(steps, actions):
        assert step["actionType"] == kind and step["executeOk"]
        for stage in step["stageProgress"]:
            if stage["completed"] and stage["id"] not in seen:
                seen.add(stage["id"])
                checkpoints.append(step["step"])
                print(f"Step {step['step']}: {stage['label']}")
    print("Terminal success:", result["success"])
    assert checkpoints == ([2] if args.stop_early else [2, 6, 9]), checkpoints
    assert (
        result["finalCheckSuccessPreFinish"]
        == result["finalCheckSuccessPostFinish"]
        == (not args.stop_early)
    )
    assert (
        result["success"] == (not args.stop_early)
        and result["status"] != "technical_failure"
    )


if __name__ == "__main__":
    main()
