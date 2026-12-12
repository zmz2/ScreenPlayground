"""Exercise provider translation with an in-memory response on the loopback interface."""

import os
import subprocess

from evaluate import (
    ROOT,
    HOSTED,
    apply_frozen_evaluation_protocol,
    apply_hosted_transport,
)

TESTS = ROOT / "scripts/hosted_eval/tests"


def main():
    subprocess.run(["node", TESTS / "test_adapter_selection.mjs"], check=True)
    for model, profile in HOSTED.items():
        if profile["adapter"] != "builtin:hosted-fair-v2":
            continue
        env = {"PATH": os.environ["PATH"], "GUI_AGENT_QWEN_MODEL": profile["model"]}
        apply_frozen_evaluation_protocol(
            env, ROOT / "configs/experiment_protocols/gui_rl_v13.json"
        )
        apply_hosted_transport(env, profile)
        for script in (
            "test_provider_translation.mjs",
            "test_offline_adapter_smoke.mjs",
        ):
            subprocess.run(["node", TESTS / script], check=True, env=env)
        print(f"Verified {model}")


if __name__ == "__main__":
    main()
