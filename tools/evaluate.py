#!/usr/bin/env python3
"""Run the ScreenPlayground seed-0 task set against a vision endpoint."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
TASKS = ROOT / "configs/benchmark_splits/qwen3vl4b/all_tasks_v1.json"
HOSTED = json.loads((ROOT / "configs/hosted_models.json").read_text(encoding="utf-8"))
RUNNER = ROOT / "tmp_GUI_Agent/scripts/runConcurrentBenchmark.mjs"


def apply_frozen_evaluation_protocol(env, path):
    """Apply model-facing settings that must not vary by provider/concurrency."""
    protocol = json.loads(path.read_text(encoding="utf-8"))
    observation = protocol["observation"]
    policy = protocol["evaluation_policy"]
    action = protocol["action"]
    transport_retries = protocol["transport_retries"]
    if protocol.get("status") != "frozen":
        raise RuntimeError(
            f"Protocol {path.name} must be frozen before formal evaluation"
        )
    standard_transport_retries = int(
        transport_retries.get(
            "standard_transport_max_retries", transport_retries.get("max_retries", 2)
        )
    )
    max_context_tokens = int(policy.get("max_context_tokens", 12000))
    keep_recent_turns = int(policy.get("keep_recent_turns", 6))
    if (
        standard_transport_retries < 0
        or max_context_tokens <= 0
        or keep_recent_turns <= 0
    ):
        raise RuntimeError("Frozen retry/context values must be positive and finite")
    if "provider_rate_limit_max_retries" in transport_retries:
        if (
            sorted(transport_retries.get("provider_rate_limit_statuses", []))
            != [429, 503]
            or int(transport_retries["provider_rate_limit_max_retries"]) != 10
        ):
            raise RuntimeError(
                "Frozen hosted-provider rate-limit retry contract must be 429/503 with ten retries"
            )
    action_transport = action.get("transport", "json")
    if action_transport not in {"json", "tools"}:
        raise RuntimeError(f"Unsupported frozen action transport: {action_transport}")
    if action_transport == "tools":
        required_tool_contract = {
            "tool_choice": "required",
            "parallel_tool_calls": False,
            "tool_call_count": 1,
            "schema_constrained_decoding": True,
        }
        mismatches = {
            key: (action.get(key), expected)
            for key, expected in required_tool_contract.items()
            if action.get(key) != expected
        }
        if mismatches:
            raise RuntimeError(
                "Frozen tool-action contract is incomplete: "
                + json.dumps(mismatches, sort_keys=True)
            )
    env.pop("QWEN_RETRIES", None)
    env.update(
        {
            "GUI_AGENT_PROTOCOL_ID": protocol["protocol_id"],
            "GUI_AGENT_PROTOCOL_HASH": hashlib.sha256(path.read_bytes()).hexdigest(),
            "GUI_AGENT_STATELESS_POLICY": "1",
            "GUI_AGENT_VIEWPORT_WIDTH": str(observation["viewport"]["width"]),
            "GUI_AGENT_VIEWPORT_HEIGHT": str(observation["viewport"]["height"]),
            "GUI_AGENT_MAX_IMAGES_IN_CONTEXT": str(observation["images_per_request"]),
            "GUI_AGENT_MAX_CONTEXT_TOKENS": str(max_context_tokens),
            "GUI_AGENT_KEEP_RECENT_TURNS": str(keep_recent_turns),
            "GUI_AGENT_QWEN_TEMPERATURE": str(policy["temperature"]),
            "GUI_AGENT_QWEN_TOP_P": str(policy["top_p"]),
            "GUI_AGENT_MAX_OUTPUT_TOKENS": str(policy["max_output_tokens"]),
            "GUI_AGENT_QWEN_RETRIES": str(standard_transport_retries),
            "GUI_AGENT_ACTION_REPAIR_RETRIES": str(action["action_repair_retries"]),
            "GUI_AGENT_ACTION_TRANSPORT": action_transport,
            "GUI_AGENT_STRICT_ACTION_JSON": "1",
            "GUI_AGENT_STRUCTURED_JSON_OUTPUT": "0",
            "GUI_AGENT_COORDINATE_SPACE": "normalized_1000",
            "GUI_AGENT_CAPTURE_LOGPROBS": "0",
        }
    )
    return protocol


def apply_hosted_transport(env, profile):
    """Translate the common action request to a hosted provider contract."""
    env.update(
        {
            "GUI_AGENT_QWEN_TIMEOUT_MS": "60000",
            "GUI_AGENT_SEED": "0",
            "GUI_AGENT_REQUEST_FLAVOR": profile["request_flavor"],
            "GUI_AGENT_OUTPUT_TOKEN_FIELD": profile["output_token_field"],
            "GUI_AGENT_SEND_MODEL_SEED": str(int(profile["send_model_seed"])),
            "GUI_AGENT_SEND_PARALLEL_TOOL_CALLS": str(
                int(profile["send_parallel_tool_calls"])
            ),
            "GUI_AGENT_QWEN_TEMPERATURE": str(profile["temperature"]),
            "GUI_AGENT_QWEN_TOP_P": str(profile["top_p"]),
            "GUI_AGENT_MAX_OUTPUT_TOKENS": str(profile["max_tokens"]),
            "GUI_AGENT_OPENROUTER_PROVIDER_JSON": json.dumps(
                profile["openrouter_provider"]
            ),
            "GUI_AGENT_TRANSPORT_PROFILE_JSON": json.dumps(
                profile["transport_profile"]
            ),
        }
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    scope = parser.add_mutually_exclusive_group(required=True)
    scope.add_argument(
        "--task", help="One template ID, for example museum-flow__hard__005"
    )
    scope.add_argument("--all", action="store_true", help="Run all 840 tasks once")
    parser.add_argument(
        "--endpoint", required=True, help="Full /v1/chat/completions URL"
    )
    model = parser.add_mutually_exclusive_group(required=True)
    model.add_argument("--model", help="Name recognized by your inference server")
    model.add_argument(
        "--hosted-profile",
        choices=sorted(HOSTED),
        help="Use the recorded model identifier and provider request format",
    )
    parser.add_argument(
        "--protocol",
        choices=("v13", "v15"),
        default="v13",
        help="v13 = tool calls, v15 = UI-TARS through the included proxy",
    )
    parser.add_argument(
        "--base-url", default=os.environ.get("BASE_URL", "http://127.0.0.1:4173")
    )
    parser.add_argument("--output", type=Path, default=ROOT / "runs")
    parser.add_argument("--concurrency", type=int, default=1)
    args = parser.parse_args()
    adapter = "builtin:qwen"
    if args.hosted_profile:
        if args.protocol != "v13":
            parser.error("--hosted-profile requires v13")
        profile = HOSTED[args.hosted_profile]
        args.model = profile["model"]
        adapter = profile["adapter"]
    endpoint = urlsplit(args.endpoint)
    if (
        endpoint.scheme not in {"http", "https"}
        or not endpoint.hostname
        or endpoint.username
        or endpoint.query
        or endpoint.fragment
        or not endpoint.path.endswith("/chat/completions")
    ):
        parser.error(
            "Provide a full chat/completions URL without embedded credentials or query parameters"
        )
    if args.concurrency < 1:
        parser.error("--concurrency must be positive")
    split = json.loads(TASKS.read_text(encoding="utf-8"))
    selected = [t for t in split["tasks"] if args.all or t["template_id"] == args.task]
    if not selected:
        parser.error(f"Unknown template: {args.task}")

    env = os.environ.copy()
    key = env.get("GUI_AGENT_QWEN_API_KEY")
    if not key and endpoint.hostname not in {"localhost", "127.0.0.1", "::1"}:
        parser.error("Set GUI_AGENT_QWEN_API_KEY for a remote endpoint")
    env.update(
        {
            "GUI_AGENT_QWEN_ENDPOINT": args.endpoint,
            "GUI_AGENT_QWEN_MODEL": args.model,
            "GUI_AGENT_QWEN_TIMEOUT_MS": "180000",
            "GUI_AGENT_QWEN_API_KEY": key or "EMPTY",
            "DASHSCOPE_API_KEY": key or "EMPTY",
            "GUI_AGENT_REQUEST_FLAVOR": "qwen",
            "GUI_AGENT_POLICY_VERSION": f"screenplayground-{args.protocol}",
        }
    )
    protocol = apply_frozen_evaluation_protocol(
        env, ROOT / f"configs/experiment_protocols/gui_rl_{args.protocol}.json"
    )
    if adapter == "builtin:hosted-fair-v2":
        apply_hosted_transport(env, profile)
    limits = protocol["environment"]
    cmd = [
        "node",
        str(RUNNER),
        "--apps",
        ",".join(sorted({t["app_id"] for t in selected})),
        "--seeds",
        str(split["evaluation_seed"]),
        "--max-steps",
        str(limits["fallback_max_steps"]),
        "--hard-max-steps",
        str(limits["hard_max_steps"]),
        "--max-per-app",
        "100",
        "--adapter",
        adapter,
        "--model",
        args.model,
        "--concurrency",
        str(args.concurrency),
        "--base-url",
        args.base_url,
        "--output-root",
        str(args.output.resolve()),
    ]
    if args.task:
        cmd += ["--template-ids", args.task]
    subprocess.run(cmd, cwd=ROOT, env=env, check=True)


if __name__ == "__main__":
    main()
