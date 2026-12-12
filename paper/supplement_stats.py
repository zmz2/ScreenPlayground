"""Recompute the quantities plotted in all eight supplementary panels."""

from collections import defaultdict
from hashlib import sha256
from math import isclose
import random
import numpy as np

from process_metrics import (
    DATA,
    read_csv,
    load_schemas,
    decode,
    near,
    task_effect,
    target,
    save,
)

INPUTS = DATA / "supplement"
OUTPUT = DATA.parents[1] / "artifacts" / "supplement_data"


def compare(value, row, field, tol=1e-10):
    assert isclose(value, float(row[field]), abs_tol=tol), (
        row["model_id"],
        field,
        value,
        row[field],
    )


def outcome_panels(terminal):
    tags = {
        r["interaction_demand"]: set(r["inclusion"].split("|"))
        for r in read_csv(INPUTS / "interaction_demand_mapping.csv")
    }
    for name in ("task_slice_heatmaps", "app_model_sr_heatmap"):
        rows = read_csv(INPUTS / (name + "_data.csv"))
        by_app = defaultdict(list)
        for row in rows:
            tasks = terminal[row["model_id"]]
            if name == "app_model_sr_heatmap":
                group = [t for t in tasks if t["app_id"] == row["app_id"]]
            elif row["panel"] == "horizon":
                group = [t for t in tasks if t["horizon"] == row["category"].lower()]
            elif row["category"] in ("Drag opportunity", "Press-key opportunity"):
                action = "drag" if row["category"].startswith("Drag") else "press"
                group = [
                    t for t in tasks if t[action + "_opportunity"].lower() == "true"
                ]
            else:
                group = [
                    t
                    for t in tasks
                    if tags[row["category"]].intersection(t["capabilities"].split("|"))
                ]
            count = sum(t["success"] == "true" for t in group)
            assert len(group) == int(row["task_count"]), (row, len(group))
            sr = 100 * count / len(group)
            compare(sr, row, "strict_sr_pct", 5.1e-5)
            row["strict_sr_pct"] = sr
            if name == "app_model_sr_heatmap":
                assert int(row["successes"]) == count
                by_app[row["app_id"]].append(sr)
            else:
                compare(sr, row, "display_sr_pct", 0.051)
                row["successes"] = count
        if by_app:
            for r in rows:
                values = by_app[r["app_id"]]
                compare(sum(values) / len(values), r, "app_mean_sr_pct", 1e-6)
        save(OUTPUT / (name + ".csv"), rows)


def ratio_interval(units, seed):
    blocks = defaultdict(lambda: [0, 0])
    for app, n, d in units:
        blocks[app][0] += n
        blocks[app][1] += d
    blocks = [blocks[a] for a in sorted(blocks)]
    rng = random.Random(seed)
    estimates = []
    for _ in range(2000):
        sample = [rng.choice(blocks) for _ in blocks]
        den = sum(d for n, d in sample)
        if den:
            estimates.append(sum(n for n, d in sample) / den)
    estimates.sort()
    return [estimates[int(q * (len(estimates) - 1))] for q in (0.025, 0.975)]


def process_panels(measurements, terminals, traces):
    stats = {}
    for model, tasks in measurements.items():
        tm = [t for t in terminals.values() if t["model_id"] == model]
        groups = {
            "explicit_finish_attempt_rate": [
                (r["app_id"], int(r["explicit_finish_attempt"]), 1) for r in tm
            ],
            "finish_precision": [
                (r["app_id"], int(r["final_check_post_finish"]), 1)
                for r in tm
                if r["explicit_finish_attempt"]
            ],
            "premature_finish_rate": [
                (r["app_id"], int(not r["final_check_pre_finish"]), 1)
                for r in tm
                if r["explicit_finish_attempt"]
            ],
            "completed_checkpoints_with_reattempt_rate": [
                (
                    t["app_id"],
                    t["completed_checkpoints_with_reattempt"],
                    t["completed_checkpoints"],
                )
                for t in tasks
                if t["completed_checkpoints"]
            ],
            "tail_action_share_after_last_checkpoint": [
                (t["app_id"], t["tail_steps_after_last_checkpoint"], t["actions"])
                for t in tasks
                if t["tail_steps_after_last_checkpoint"] is not None
            ],
            "full_prefix_terminal_conversion": [
                (t["app_id"], int(t["success"]), 1)
                for t in tasks
                if t["full_prefix_reached"]
            ],
        }
        for name, units in groups.items():
            n, d = sum(u[1] for u in units), sum(u[2] for u in units)
            seed = int(sha256((model + name).encode()).hexdigest()[:8], 16)
            stats[model, name] = (n, d, *ratio_interval(units, seed))

        ordered = [t for t in tasks if t["ordered_prefix_eligible"]]
        # One event row per completed checkpoint at an executed click.
        clicks = [
            r
            for (m, _), actions in traces.items()
            if m == model
            for r in actions
            if r["execute_ok"] and r["canonical_action"] == "click"
        ]

        def total(field, rows=tasks):
            return sum(t[field] for t in rows)

        stats[model, "click_task_effect_yield"] = (
            sum(len(r["new_checkpoint_ids"]) for r in clicks),
            sum(len(r["completed_checkpoint_ids"]) for r in clicks),
        )
        stats[model, "new_checkpoints_per_10_actions"] = (
            10 * total("checkpoint_gains"),
            total("actions"),
        )
        stats[model, "prefix_gain_per_10_actions"] = (
            10 * total("prefix_gain", ordered),
            total("actions", ordered),
        )
        stats[model, "same_action_same_target_retry_after_neutral"] = (
            total("same_action_target_retries"),
            total("target_eligible_neutral_opportunities"),
        )
        stats[model, "cycle_entry_task_rate_analyzable"] = (
            total("cycle_entry"),
            total("analyzable_cycle_trajectory"),
        )
        stats[model, "full_prefix_reach"] = (
            total("full_prefix_reached", ordered),
            len(ordered),
        )
    for panel in (
        "finish_calibration_six_systems",
        "late_stage_process_behavior",
        "fine_grained_process_proxy_matrix",
    ):
        rows = read_csv(INPUTS / (panel + "_data.csv"))
        for r in rows:
            metric = r.get("raw_metric_name", r["metric"])
            n, d, *ci = stats[r["model_id"], metric]
            assert (n, d) == (int(r["numerator"]), int(r["denominator"])), (
                metric,
                n,
                d,
                r,
            )
            if "ci_low" in r:
                compare(n / d, r, "estimate")
                compare(ci[0], r, "ci_low")
                compare(ci[1], r, "ci_high")
                r["estimate"], r["ci_low"], r["ci_high"] = n / d, *ci
            else:
                # The click percentage in the source data was rounded to four decimal places.
                value = (
                    round(100 * n / d, 4) / 100
                    if metric == "click_task_effect_yield"
                    else n / d
                )
                display = 1 - value if "avoid." in r["metric"] else value
                compare(value, r, "raw_estimate")
                compare(display, r, "display_estimate")
                r["raw_estimate"], r["display_estimate"] = value, display
        save(OUTPUT / (panel + ".csv"), rows)


def conditional_panels(traces, terminals):
    schemas = load_schemas()
    units = {
        k: defaultdict(list)
        for k in [
            "target_correction_after_neutral_clicks",
            "ordered_progress_continuation",
            "finish_timing_by_progress_state",
        ]
    }
    clicks, progress, finish = units.values()
    for (m, t), records in traces.items():
        count = len(schemas[t]["ids"])
        ordered = schemas[t]["class"] == "ORDERED_CHECKPOINTS" and schemas[t]["ordered"]
        for i, r in enumerate(records):
            later = records[i + 1 :]
            uid = f"{m}:{t}:{r['step']}"
            if (
                later
                and r["canonical_action"] == "click"
                and r["strict_task_neutral"]
                and target(r) is not None
            ):
                nxt = later[0]
                if nxt["canonical_action"] == "click":
                    same = near(r, nxt, 25)
                    assert same is not None
                    category = "Same-target retry" if same else "Retarget click"
                elif nxt["canonical_action"] in ("wait", "finish"):
                    category = "Wait/finish"
                else:
                    category = "Action switch"
                clicks[m].append(
                    (uid, r["app_id"], category, any(task_effect(z) for z in later[:3]))
                )
            if ordered and r["prefix_gain"] > 0 and r["ordered_prefix_after"] < count:
                step = next(
                    (j for j, z in enumerate(later) if z["prefix_gain"] > 0), None
                )
                retry = any(
                    (
                        z["action_id"] == r["action_id"]
                        or (
                            z["canonical_action"] == r["canonical_action"]
                            and near(z, r, 25)
                        )
                    )
                    and not z["new_checkpoint_ids"]
                    and z["prefix_gain"] <= 0
                    for z in later[:step]
                )
                progress[m].append(
                    (uid, r["app_id"], "", retry, None if step is None else step + 1)
                )
        end = terminals[m, t]
        if ordered and end["explicit_finish_attempt"]:
            depth = records[-1]["ordered_prefix_after"]
            category = (
                "No prefix"
                if not depth
                else "Full prefix"
                if depth == count
                else "Partial prefix"
            )
            finish[m].append(
                (
                    f"{m}:{t}:first_finish",
                    end["app_id"],
                    category,
                    end["final_check_post_finish"],
                )
            )

    apps = sorted(
        {r[1] for panel in units.values() for ms in panel.values() for r in ms}
    )
    ix = np.random.default_rng(20260728).integers(0, len(apps), size=(20000, len(apps)))
    for name, by_model in units.items():
        rows = read_csv(INPUTS / (name + "_data.csv"))
        check = {r[0]: r[2] for group in by_model.values() for r in group}
        assert {
            r["analysis_unit_id"]: r["category"] for r in rows if r["panel"] == "unit"
        } == check
        summary = []
        for r in rows:
            if r["panel"] == "unit":
                continue
            cat = r["category"]
            group = by_model[r["model_id"]]
            if r["panel"] == "b" and by_model is not progress:
                group = [v for v in group if v[2] == cat]

            def hit(v):
                if r["panel"] == "b":
                    return v[3]
                if by_model is progress:
                    return v[4] is not None and v[4] <= int(cat.split("@")[1])
                return v[2] == cat

            den = np.array([sum(v[1] == app for v in group) for app in apps])
            num = np.array([sum(v[1] == app and hit(v) for v in group) for app in apps])
            n, d = num.sum(), den.sum()
            assert (n, d) == (int(r["numerator"]), int(r["denominator"])), (n, d, r)
            lo, hi = np.quantile(num[ix].sum(1) / den[ix].sum(1), [0.025, 0.975])
            compare(n / d, r, "estimate")
            compare(lo, r, "ci_low")
            compare(hi, r, "ci_high")
            r["estimate"], r["ci_low"], r["ci_high"] = n / d, lo, hi
            summary.append(r)
        save(OUTPUT / (name + ".csv"), summary)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    terminal = defaultdict(list)
    registry = {r["task_key"]: r for r in read_csv(DATA / "terminal/task-registry.csv")}
    for r in read_csv(DATA / "terminal/task-model-long.csv"):
        terminal[r["model_id"]].append({**r, **registry[r["task_key"]]})
    outcome_panels(terminal)
    print("Verified 72 task slices and 378 application-level rates.")
    traces = defaultdict(list)
    measurements = defaultdict(list)
    terminals = {}

    def typed(name):
        for row in read_csv(DATA / "process" / (name + ".csv")):
            yield {k: decode(v) for k, v in row.items()}

    for row in typed("task-process-metrics"):
        measurements[row["model_id"]].append(row)
    for row in typed("terminal-evaluation-evidence"):
        terminals[row["model_id"], row["task_key"]] = row
    for row in typed("action-step-long"):
        traces[row["model_id"], row["task_key"]].append(row)
    for actions in traces.values():
        actions.sort(key=lambda r: r["step"])
    process_panels(measurements, terminals, traces)
    print("Verified 54 diagnostic cells and 36 finish/late-stage estimates.")
    conditional_panels(traces, terminals)
    print("Verified all conditional units, 102 rates and their intervals.")
    print(f"Tables: {OUTPUT}")


if __name__ == "__main__":
    main()
