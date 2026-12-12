"""Per-trajectory measurements for both recorded and new executions."""

import csv
from collections import defaultdict
import json
import math
from pathlib import Path
import statistics

DATA = Path(__file__).resolve().parent / "data"


def read_csv(path):
    with open(path, newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def decode(v):
    if v in ("", "NA"):
        return None
    if v == "true":
        return True
    if v == "false":
        return False
    try:
        return json.loads(v)
    except json.JSONDecodeError:
        return v


def serial(v):
    if v is None:
        return "NA"
    if isinstance(v, bool):
        return str(v).lower()
    if isinstance(v, (list, dict, tuple)):
        return json.dumps(v, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return str(v)


def save(path, rows, names=None):
    if names is None:
        names = list(rows[0])
    with path.open("w", newline="", encoding="utf-8") as out:
        writer = csv.DictWriter(out, fieldnames=names, lineterminator="\n")
        writer.writeheader()
        for row in rows:
            writer.writerow({k: serial(row[k]) for k in names})


def load_schemas():
    schema_rows = read_csv(DATA / "events/event-schema-inventory-840.csv")
    return {
        r["task_key"]: {
            "ids": json.loads(r["event_ids"]),
            "class": r["analysis_class"],
            "ordered": r["explicit_order_available"] == "true",
        }
        for r in schema_rows
    }


def target(row):
    if row["normalized_x"] is None or row["normalized_y"] is None:
        return None
    return round(float(row["normalized_x"]) * 1000), round(
        float(row["normalized_y"]) * 1000
    )


def near(a, b, epsilon):
    if a is None or b is None:
        return None
    ta, tb = target(a), target(b)
    if ta is None or tb is None:
        return None
    return math.dist(ta, tb) <= epsilon


def task_effect(row):
    return bool(
        row["semantic_effect"]
        or row["progress_effect"]
        or row["new_checkpoint_ids"]
        or (row["prefix_gain"] is not None and row["prefix_gain"] > 0)
    )


def strategy_switch(current, nxt):
    if nxt is None:
        return None
    if nxt["canonical_action"] != current["canonical_action"]:
        return True
    same_target = near(current, nxt, 25)
    return None if same_target is None else not same_target


def annotate_trace(rows, schema):
    """Derive the action flags from cumulative checkpoint evidence in execution order."""
    ids = schema["ids"]
    ordered = schema["class"] == "ORDERED_CHECKPOINTS" and schema["ordered"]
    seen = set()
    first = last = full = None
    depth = 0
    for index, row in enumerate(rows, 1):
        assert row["step"] == index
        completed = set(row["completed_checkpoint_ids"])
        assert seen <= completed <= set(ids)
        gained = sorted(completed - seen)
        if gained:
            first = first or index
            last = index
        seen = completed
        before = depth
        if ordered:
            while depth < len(ids) and ids[depth] in completed:
                depth += 1
            if depth == len(ids) and full is None:
                full = index
        semantic = (
            row["execute_ok"] is True
            and row["semantic_effect"] is False
            and row["progress_effect"] is False
            and not gained
        )
        neutral = (
            semantic and row["reward_delta"] is not None and row["reward_delta"] <= 0
        )
        row.update(
            new_checkpoint_ids=gained,
            ordered_prefix_before=before if ordered else None,
            ordered_prefix_after=depth if ordered else None,
            prefix_gain=depth - before if ordered else None,
            semantic_neutral=semantic,
            strict_task_neutral=neutral,
        )
    for row in rows:
        row.update(
            first_named_checkpoint_step=first,
            last_new_checkpoint_step=last,
            full_prefix_reached_step=full,
        )


def summarize(facts, actions, schemas):
    """Apply the paper's task-level definitions. Keep tasks with no actions."""
    traces = {key: [] for key in facts}
    for row in actions:
        traces[(row["model_id"], row["task_key"])].append(row)
    for rows in traces.values():
        rows.sort(key=lambda r: r["step"])

    # When the next action or target is unavailable, keep the comparison undefined.
    neutral_rows = []
    for key, rows in traces.items():
        for definition in (
            "semantic_neutral",
            "strict_task_neutral",
            "visual_and_task_neutral",
        ):
            for i, row in enumerate(rows):
                if row.get(definition) is not True:
                    continue
                nxt = rows[i + 1] if i + 1 < len(rows) else None
                same_action = (
                    None
                    if nxt is None
                    else nxt["canonical_action"] == row["canonical_action"]
                )
                exact = near(row, nxt, 0)
                n15, n25, n50 = (
                    near(row, nxt, 15),
                    near(row, nxt, 25),
                    near(row, nxt, 50),
                )
                retry = (
                    None if same_action is None or n25 is None else same_action and n25
                )
                latency = next(
                    (
                        j
                        for j, future in enumerate(rows[i + 1 :], 1)
                        if task_effect(future)
                    ),
                    None,
                )
                neutral_rows.append(
                    {
                        "model_id": key[0],
                        "task_key": key[1],
                        "app_id": row["app_id"],
                        "neutral_definition": definition,
                        "step": int(row["step"]),
                        "next_action": nxt["canonical_action"] if nxt else None,
                        "same_action_after_neutral": same_action,
                        "same_exact_target_after_neutral": exact,
                        "same_near_target_eps15": n15,
                        "same_near_target_eps25": n25,
                        "same_near_target_eps50": n50,
                        "target_persistence_after_neutral": n25,
                        "same_action_same_target_retry_after_neutral": retry,
                        "strategy_switch_after_neutral": strategy_switch(row, nxt),
                        "wait_after_neutral": None
                        if nxt is None
                        else nxt["canonical_action"] == "wait",
                        "finish_after_neutral": None
                        if nxt is None
                        else nxt["canonical_action"] == "finish",
                        "recovery_latency": latency,
                        "recovery_at_1": latency is not None and latency <= 1,
                        "recovery_at_3": latency is not None and latency <= 3,
                        "recovery_at_5": latency is not None and latency <= 5,
                        "unrecovered_before_termination": latency is None,
                        "success": row["success"],
                    }
                )

    # Repetitive task-neutral action cycles: maximal, non-overlapping, no stateChanged use.
    cycles, occupied = [], defaultdict(set)
    for key, rows in traces.items():
        candidates = []
        for period in (1, 2, 3):
            minimum = 3 if period == 1 else 2 * period
            for start in range(0, len(rows) - minimum + 1):
                window = rows[start : start + minimum]
                if not all(r["strict_task_neutral"] is True for r in window):
                    continue
                signatures = [(r["canonical_action"], target(r)) for r in window]
                if period == 1:
                    if not all(
                        r["canonical_action"] == window[0]["canonical_action"]
                        and near(r, window[0], 25) is True
                        for r in window
                    ):
                        continue
                elif not all(
                    signatures[i] == signatures[i % period] for i in range(minimum)
                ):
                    continue
                end = start + minimum
                base = signatures[:period]
                while end < len(rows):
                    row = rows[end]
                    if row["strict_task_neutral"] is not True:
                        break
                    if (row["canonical_action"], target(row)) != base[
                        (end - start) % period
                    ]:
                        break
                    end += 1
                candidates.append((start, end, period, base))
        candidates.sort(key=lambda x: (x[0], -(x[1] - x[0]), x[2]))
        for start, end, period, base in candidates:
            indices = set(range(start, end))
            if indices & occupied[key]:
                continue
            occupied[key] |= indices
            following = rows[end] if end < len(rows) else None
            pattern_exit = (
                following is not None
                and (following["canonical_action"], target(following))
                != base[(end - start) % period]
            )
            cycles.append(
                {
                    "episode_id": f"{key[0]}::{key[1]}::{rows[start]['step']}-{rows[end - 1]['step']}",
                    "model_id": key[0],
                    "task_key": key[1],
                    "app_id": rows[0]["app_id"],
                    "diagnostic_name": "repetitive_task_neutral_action_cycle",
                    "period": period,
                    "entry_step": int(rows[start]["step"]),
                    "exit_step": int(rows[end - 1]["step"]),
                    "length": end - start,
                    "pattern_exit": pattern_exit if following else None,
                    "progress_after_exit_at_3": (
                        any(task_effect(r) for r in rows[end : end + 3])
                        if following
                        else None
                    ),
                    "success": rows[0]["success"],
                }
            )

    # Unique checkpoint-associated reattempt action steps.
    reattempt_candidates = {}
    for key, rows in traces.items():
        first = {}
        for row in rows:
            for checkpoint in row["new_checkpoint_ids"] or []:
                first.setdefault(checkpoint, row)
        for checkpoint, origin in first.items():
            for row in rows:
                if int(row["step"]) <= int(origin["step"]):
                    continue
                matched = row["action_id"] == origin["action_id"] or (
                    row["canonical_action"] == origin["canonical_action"]
                    and near(row, origin, 25) is True
                )
                terminal_transition = bool(row["success"]) and int(row["step"]) == len(
                    rows
                )
                if (
                    matched
                    and not row["new_checkpoint_ids"]
                    and not (row["prefix_gain"] is not None and row["prefix_gain"] > 0)
                    and not terminal_transition
                ):
                    step_key = (key[0], key[1], int(row["step"]))
                    item = reattempt_candidates.setdefault(
                        step_key,
                        {
                            "episode_id": f"{key[0]}::{key[1]}::{row['step']}",
                            "model_id": key[0],
                            "task_key": key[1],
                            "app_id": row["app_id"],
                            "reattempt_step": int(row["step"]),
                            "matched_checkpoint_ids": [],
                            "action": row["canonical_action"],
                            "x": row["x"],
                            "y": row["y"],
                            "action_id": row["action_id"],
                            "success": row["success"],
                        },
                    )
                    item["matched_checkpoint_ids"].append(checkpoint)
    reattempts = list(reattempt_candidates.values())
    for item in reattempts:
        item["matched_checkpoint_ids"] = sorted(set(item["matched_checkpoint_ids"]))

    def index(items):
        grouped = defaultdict(list)
        for item in items:
            grouped[item["model_id"], item["task_key"]].append(item)
        return grouped

    neutral_by_key = index(
        r for r in neutral_rows if r["neutral_definition"] == "strict_task_neutral"
    )
    cycles_by_key = index(cycles)
    reattempts_by_key = index(reattempts)
    task_metrics = []
    for key in facts:
        rows = traces[key]
        schema = schemas[key[1]]
        strict = neutral_by_key[key]
        task_cycles = cycles_by_key[key]
        cycle_steps = occupied[key]
        checkpoint_steps = [int(r["step"]) for r in rows if r["new_checkpoint_ids"]]
        full_step = next(
            (
                int(r["full_prefix_reached_step"])
                for r in rows
                if r["full_prefix_reached_step"] is not None
            ),
            None,
        )
        completed_ids = sorted(
            {c for r in rows for c in (r["new_checkpoint_ids"] or [])}
        )
        task_reattempts = reattempts_by_key[key]
        checkpoints_with_reattempt = {
            c for r in task_reattempts for c in r["matched_checkpoint_ids"]
        }
        task_metrics.append(
            {
                "model_id": key[0],
                "task_key": key[1],
                "app_id": facts[key]["app_id"],
                "success": facts[key]["success"] == "true",
                "actions": len(rows),
                "analyzable_cycle_trajectory": len(rows) > 0,
                "neutral_opportunities": len(strict),
                "target_eligible_neutral_opportunities": sum(
                    r["same_near_target_eps25"] is not None for r in strict
                ),
                "same_action_target_retries": sum(
                    r["same_action_same_target_retry_after_neutral"] is True
                    for r in strict
                ),
                "target_persistence": sum(
                    r["target_persistence_after_neutral"] is True for r in strict
                ),
                "strategy_switch_eligible": sum(
                    r["strategy_switch_after_neutral"] is not None for r in strict
                ),
                "strategy_switches": sum(
                    r["strategy_switch_after_neutral"] is True for r in strict
                ),
                "recoveries_3": sum(r["recovery_at_3"] for r in strict),
                "recovery_latency_median": (
                    statistics.median(
                        r["recovery_latency"] for r in strict if r["recovery_latency"]
                    )
                    if any(r["recovery_latency"] for r in strict)
                    else None
                ),
                "cycle_entry": bool(task_cycles),
                "cycle_steps": len(cycle_steps),
                "cycle_count": len(task_cycles),
                "checkpoint_eligible": bool(schema["ids"]),
                "ordered_prefix_eligible": (
                    schema["class"] == "ORDERED_CHECKPOINTS" and schema["ordered"]
                ),
                "first_checkpoint_step": checkpoint_steps[0]
                if checkpoint_steps
                else None,
                "checkpoint_gains": sum(
                    len(r["new_checkpoint_ids"] or []) for r in rows
                ),
                "prefix_gain": (
                    sum(r["prefix_gain"] for r in rows if r["prefix_gain"] is not None)
                    if schema["class"] == "ORDERED_CHECKPOINTS" and schema["ordered"]
                    else None
                ),
                "completed_checkpoints": len(completed_ids),
                "unique_reattempt_steps": len(task_reattempts),
                "completed_checkpoints_with_reattempt": len(checkpoints_with_reattempt),
                "tail_steps_after_last_checkpoint": (
                    len(rows) - checkpoint_steps[-1] if checkpoint_steps else None
                ),
                "tail_steps_after_full_prefix": len(rows) - full_step
                if full_step is not None
                else None,
                "full_prefix_reached": full_step is not None,
                "last_checkpoint_step": checkpoint_steps[-1]
                if checkpoint_steps
                else None,
                "full_prefix_step": full_step,
                "median_steps_between_checkpoint_gains": (
                    statistics.median(
                        b - a for a, b in zip(checkpoint_steps, checkpoint_steps[1:])
                    )
                    if len(checkpoint_steps) > 1
                    else None
                ),
            }
        )
    return task_metrics


def rebuild():
    """Reconstruct and verify every task-level record used in the process analysis."""
    records = DATA / "process"
    actions = [
        {k: decode(v) for k, v in row.items()}
        for row in read_csv(records / "action-step-long.csv")
    ]
    models = {a["model_id"] for a in actions}
    facts = {
        (r["model_id"], r["task_key"]): r
        for r in read_csv(DATA / "terminal/task-model-long.csv")
        if r["model_id"] in models
    }
    schemas = load_schemas()
    traces = defaultdict(list)
    for action in actions:
        traces[action["model_id"], action["task_key"]].append(action)
    for (_, key), rows in traces.items():
        derived = [dict(r) for r in rows]
        annotate_trace(derived, schemas[key])
        for orig, row in zip(rows, derived):
            for field in row:
                assert orig[field] == row[field], (
                    key,
                    orig["step"],
                    field,
                    orig[field],
                    row[field],
                )
    recomputed = summarize(facts, actions, schemas)
    reference = {
        (r["model_id"], r["task_key"]): r
        for r in read_csv(records / "task-process-metrics.csv")
    }
    assert len(recomputed) == len(reference) == 5040 and len(actions) == 30822
    for row in recomputed:
        key = row["model_id"], row["task_key"]
        assert row["actions"] == int(facts[key]["executed_steps"])
        for field, value in row.items():
            expected = decode(reference[key][field])
            assert value == expected, (key, field, value, expected)
    return recomputed
