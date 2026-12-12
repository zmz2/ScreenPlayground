"""Convert one finished browser run into action and task records without copying prompts."""

import argparse
import json
from pathlib import Path

from process_metrics import annotate_trace, load_schemas, save, serial, summarize

ALIASES = {
    "type": "input_text",
    "input": "input_text",
    "keypress": "press_key",
    "key": "press_key",
    "done": "finish",
    "submit": "finish",
}


def extract(folder, model, schemas):
    result = json.loads((folder / "result.json").read_text(encoding="utf-8"))
    if result["status"] == "technical_failure":
        raise ValueError("Technical failure. No benchmark outcome can be extracted.")
    app = result["appId"]
    task = f"{app}:{result['templateId']}:{result['seed']}"
    schema = schemas[task]
    facts = {(model, task): {"app_id": app, "success": serial(result["success"])}}
    steps, actions, frames = {}, {}, {}
    with (folder / "events.jsonl").open(encoding="utf-8") as stream:
        for line in stream:
            event = json.loads(line)
            if event["type"] == "agent_action":
                actions[event["step"]] = event["action"]
            elif event["type"] == "agent_policy_input":
                # The first observation is numbered 0, the first executed action 1.
                frames[event["step_number"] + 1] = event.get("screenshot_sha256")
            elif event["type"] == "step_result":
                if event["step"] in steps:
                    raise ValueError("Duplicate executed step in events.jsonl")
                steps[event["step"]] = event
    if sorted(steps) != list(range(1, result["stepCount"] + 1)):
        raise ValueError("Executed steps do not agree with result.json")

    completed, action_ids, rows = set(), {}, []
    for index in sorted(steps):
        step = steps[index]
        action = step["actionType"].lower().replace("-", "_")
        # Keep exact action equality local to this trajectory. Never export typed content.
        signature = serial(actions[index])
        action_id = action_ids.setdefault(signature, len(action_ids) + 1)
        coords = step["actionCoords"] or {}
        x, y = coords.get("x"), coords.get("y")
        current = {s["id"] for s in step["stageProgress"] if s["completed"] is True}
        completed.update(current)
        # The final report can include finish-time reward. Use only the executed step here.
        reward = step["rewardDelta"]
        changed = (
            frames[index] != frames[index + 1]
            if frames.get(index) and frames.get(index + 1)
            else None
        )
        rows.append(
            {
                "model_id": model,
                "task_key": task,
                "app_id": app,
                "step": index,
                "canonical_action": ALIASES.get(action, action),
                "action_id": action_id,
                "execute_ok": step["executeOk"],
                "x": x,
                "y": y,
                "normalized_x": x / 1280 if x is not None else None,
                "normalized_y": y / 940 if y is not None else None,
                "state_changed": step["stateChanged"],
                "observable_changed": step["observableChanged"],
                "semantic_effect": step["semanticEffect"],
                "progress_effect": step["progressEffect"],
                "reward_delta": reward,
                "completed_checkpoint_ids": sorted(completed),
                "stop_reason": result["stopReason"],
                "success": result["success"],
                "L2_screenshot_change": changed,
            }
        )
    annotate_trace(rows, schema)
    for r in rows:
        changed = r["L2_screenshot_change"]
        r["visual_and_task_neutral"] = (
            r["strict_task_neutral"] and not changed if changed is not None else None
        )
    return rows, summarize(facts, rows, schemas)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "rollout", type=Path, help="Directory containing events.jsonl and result.json"
    )
    parser.add_argument("--model-id", required=True, help="Label for this new run")
    parser.add_argument(
        "--output", type=Path, required=True, help="A new directory for these CSVs"
    )
    args = parser.parse_args()
    actions, task = extract(args.rollout, args.model_id, load_schemas())
    args.output.mkdir(parents=True, exist_ok=False)
    if actions:
        save(args.output / "actions.csv", actions)
    save(args.output / "task.csv", task)
    print(
        f"{len(actions)} actions, {task[0]['checkpoint_gains']} checkpoints, success={task[0]['success']}"
    )


if __name__ == "__main__":
    main()
