"""Recalculate ScreenPlayground camera-ready tables and process diagnostics.

Run python3 paper/reproduce.py from a checkout. Uses the Python standard library.
The two definitions of repetition are kept separate for Table 2 and Figure 5a.
"""

import csv
import json
import hashlib
import math
import random
import statistics
from collections import Counter, defaultdict
from pathlib import Path

from process_metrics import rebuild, save, serial, load_schemas

root = Path(__file__).resolve().parent
out = root.parent / "artifacts" / "paper"
out.mkdir(exist_ok=True, parents=True)
reports = root / "data"
d = reports / "process"
overall = reports / "terminal"
split = json.loads(
    (root.parent / "configs/benchmark_splits/qwen3vl4b/all_tasks_v1.json").read_text(
        encoding="utf-8"
    )
)
keys = {
    f"{t['app_id']}:{t['template_id']}:{split['evaluation_seed']}"
    for t in split["tasks"]
}


def read(path):
    with path.open(encoding="utf-8-sig", newline="") as src:
        yield from csv.DictReader(src)


def write(filename, names, data):
    with (out / filename).open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(names)
        w.writerows(data)


def check_interval(rows, seed, count, outcomes):
    """Follow the exact percentile indices and RNG of the corresponding archived script.
    Each input is an app and one value. Compute block statistics once, then resample apps.
    """
    grouped = defaultdict(list)
    for app, value in rows:
        grouped[app].append(value)
    blocks = [(math.fsum(grouped[app]), len(grouped[app])) for app in sorted(grouped)]
    rng = random.Random(seed)
    stats = []
    for _ in range(count):
        sample = [rng.choice(blocks) for _ in blocks]
        stats.append(math.fsum(v for v, _ in sample) / sum(n for _, n in sample))
    stats.sort()
    base = count if outcomes else count - 1
    return stats[int(0.025 * base)], stats[int(0.975 * base)]


def close(a, b, eps=1e-12):
    if abs(a - float(b)) > eps:
        raise ValueError((a, b))


# Table 1 • All nine submitted systems
registry = list(read(overall / "model-registry.csv"))
all_rows = list(read(overall / "task-model-long.csv"))
states = {r["model_id"]: r for r in read(overall / "overall-sr.csv")}
table1 = []
assert len(states) == len(registry) == 9
assert {r["task_key"] for r in all_rows} == keys
assert all(
    r["protocol_id"] == m["protocol_id"] and r["freeze_id"] == m["freeze_id"]
    for m in registry
    for r in all_rows
    if m["model_id"] == r["model_id"]
)
assert len(all_rows) == 7560 and len({r["task_key"] for r in all_rows}) == 840
assert len({(r["model_id"], r["task_key"]) for r in all_rows}) == 7560
for m in registry:
    model = m["model_id"]
    rows = [x for x in all_rows if x["model_id"] == model]
    assert len(rows) == 840 and all(x["technical_failure"] == "false" for x in rows)
    vals = [(r["app_id"], int(r["success"] == "true")) for r in rows]
    assert len({k for k, _ in vals}) == 42
    n = sum(v for _, v in vals)
    median = statistics.median(int(r["executed_steps"]) for r in rows)
    lo, hi = check_interval(vals, 0, 20000, True)
    ref = states[model]
    assert (n, 20000, 0) == (
        int(ref["strict_success"]),
        int(ref["bootstrap_iters"]),
        int(ref["bootstrap_seed"]),
    )
    for x, c in [(lo, "app_bootstrap_lo"), (hi, "app_bootstrap_hi")]:
        close(x, ref[c], 5.01e-7)
    table1.append(
        [
            m["display_name"],
            f"{100 * n / len(rows):.2f}",
            f"[{lo * 100:.1f}, {hi * 100:.1f}]",
            f"{median:g}",
            n,
            len(rows),
            m["provider"],
            m["freeze_id"],
            m["coordinate_space"],
            m["comparability_tier"],
            m["protocol_id"],
        ]
    )
write(
    "table1.csv",
    [
        "System",
        "Overall SR (%)",
        "95% APP-block CI (%)",
        "Median executed steps",
        "Successes",
        "Tasks",
        "Provider",
        "Freeze ID",
        "Coordinate space",
        "Comparability tier",
        "Protocol ID",
    ],
    table1,
)

# Table 2 • Each task must support the metric in both arms. Original cycles.
models = [
    "qwen3vl4b",
    "qwen3vl8b",
    "qwen3vl_flash",
    "ui_tars_1_5_7b",
    "qwen37_plus",
    "kimi_k2_5",
]
tasks = defaultdict(dict)
measurements = rebuild()
save(out / "task-process-metrics.csv", measurements)
print("Verified 5,040 task records from 30,822 action records across six systems.")
for row in measurements:
    tasks[row["model_id"]][row["task_key"]] = {k: serial(v) for k, v in row.items()}


for model in models:
    assert set(tasks[model]) == keys
    assert all(
        tasks[model][r["task_key"]]["success"] == r["success"]
        for r in all_rows
        if r["model_id"] == model
    )


def measure(r, k):
    if k == "cycle_entry":
        return float(r["cycle_entry"] == "true") if int(r["actions"]) else None
    a, b = {
        "retry_per_neutral": (
            "same_action_target_retries",
            "target_eligible_neutral_opportunities",
        ),
        "cycle_step_share": ("cycle_steps", "actions"),
        "checkpoint_gains_per_action": ("checkpoint_gains", "actions"),
        "tail_step_share": ("tail_steps_after_last_checkpoint", "actions"),
        "reattempt_steps_per_completed_checkpoint": (
            "unique_reattempt_steps",
            "completed_checkpoints",
        ),
    }[k]
    if r[a] != "NA" and int(r[b]):
        return int(r[a]) / int(r[b])
    return None


table2 = []
for ref in read(d / "tierA-paired-process-comparison.csv"):
    metric = ref["metric"]
    diffs = []
    for key, four in tasks[models[0]].items():
        a, b = measure(four, metric), measure(tasks[models[1]][key], metric)
        if a is not None and b is not None:
            diffs.append((four["app_id"], b - a))
    seed = int(hashlib.sha256(metric.encode()).hexdigest()[:8], 16)
    delta = statistics.mean(v for _, v in diffs)
    lo, hi = check_interval(diffs, seed, 2000, False)
    assert len(diffs) == int(ref["denominator"])
    for v, c in [
        (delta, "paired_mean_delta"),
        (lo, "app_block_bootstrap_ci_low"),
        (hi, "app_block_bootstrap_ci_high"),
    ]:
        close(v, ref[c])
    pp = metric not in (
        "checkpoint_gains_per_action",
        "reattempt_steps_per_completed_checkpoint",
    )
    factor = 100 if pp else 1
    table2.append(
        [
            metric,
            "pp" if pp else "native",
            len(diffs),
            factor * delta,
            factor * lo,
            factor * hi,
            2000,
            seed,
        ]
    )
write(
    "table2.csv",
    [
        "Metric",
        "Unit",
        "Eligible pairs",
        "8B minus 4B",
        "95% low",
        "95% high",
        "Bootstrap draws",
        "Metric seed",
    ],
    table2,
)
print("Table 1 and 2 checked against archived results: 9 outcomes, 6 paired metrics.")

# Figure 4 • Fractions and category counts from the six-system process set.
six = [r for m in models for r in tasks[m].values()]
ordered = [r for r in six if r["ordered_prefix_eligible"] == "true"]
assert len(ordered) == 682 * 6
schemas = load_schemas()
event_rows = list(read(reports / "events/task-model-event-summary.csv"))
events = []
assert len(event_rows) == len(six)
for r in event_rows:
    task = tasks[r["model_id"]][r["task_key"]]
    n = len(schemas[r["task_key"]]["ids"])
    assert int(r["defined_event_count"]) == n
    assert r["strict_success"] == task["success"]
    assert int(r["observed_unique_event_count"]) == int(task["completed_checkpoints"])
    if task["ordered_prefix_eligible"] == "true":
        assert int(r["ordered_prefix_count"]) == int(task["prefix_gain"])
    complete = int(task["completed_checkpoints"]) == n
    assert complete == (r["full_event_set_reached"] == "true")
    if complete:
        events.append(r)
# Confirm the additional rows are precisely runs on single-checkpoint tasks.
full = {
    (r["model_id"], r["task_key"])
    for r in ordered
    if r["full_prefix_reached"] == "true"
}
multi = {
    (r["model_id"], r["task_key"])
    for r in events
    if r["full_ordered_prefix_reached"] == "true"
}
single = [r for r in events if r["defined_event_count"] == "1"]
assert full == multi and len(full) + len(single) == len(events)
print(
    f"Full ordered prefix: {len(full)}. Additional single-checkpoint runs: {len(single)}."
)
f4a = []
for name, rows, field in [
    ("No ordered prefix", [r for r in ordered if r["prefix_gain"] == "0"], "success"),
    (
        "Full ordered prefix",
        [r for r in ordered if r["full_prefix_reached"] == "true"],
        "success",
    ),
    ("All named events (different population, not plotted)", events, "strict_success"),
]:
    yes = sum(r[field] == "true" for r in rows)
    f4a.append([name, len(rows), yes, len(rows) - yes, yes / len(rows)])
assert [row[1:4] for row in f4a] == [
    [2474, 388, 2086],
    [435, 269, 166],
    [870, 581, 289],
]
print(
    "Figure 4a: 388/2474 without an ordered prefix, 269/435 with a full prefix (166 failed)."
)
write("figure4a.csv", ["Population", "N", "Successes", "Failures", "SR"], f4a)
discordant = list(read(reports / "events/tierA-discordant-event-paths-77.csv"))
expected = {
    key: (
        "8B_only_success"
        if tasks["qwen3vl8b"][key]["success"] == "true"
        else "4B_only_success"
    )
    for key in keys
    if tasks["qwen3vl8b"][key]["success"] != tasks["qwen3vl4b"][key]["success"]
}
assert len(discordant) == len(expected) == 77
assert {r["task_key"]: r["discordant_group"] for r in discordant} == expected


# Both systems face the same task and have the same checkpoint denominator.
# Comparing integer counts is equivalent to comparing coverage fractions.
def category(key, outcome):
    winner, loser = tasks["qwen3vl8b"][key], tasks["qwen3vl4b"][key]
    if outcome == "4B_only_success":
        winner, loser = loser, winner
    hit, missed = (
        int(winner["completed_checkpoints"]),
        int(loser["completed_checkpoints"]),
    )
    if hit > 0 and missed == 0:
        return "A"
    if winner["ordered_prefix_eligible"] == "true":
        win, lose = int(winner["prefix_gain"]), int(loser["prefix_gain"])
        if win > lose:
            return "B"
        if win == lose:
            return "C"
    if missed > hit:
        return "D"
    return "E"


counts = Counter()
for row in discordant:
    group = row["discordant_group"]
    component = category(row["task_key"], group)
    assert component == row["event_path_category"][0]
    counts[group, component] += 1
assert [counts["8B_only_success", k] for k in "ABCDE"] == [20, 6, 21, 4, 4]
assert [counts["4B_only_success", k] for k in "ABCDE"] == [10, 4, 7, 0, 1]
write(
    "figure4b.csv",
    ["Outcome", "A", "B", "C", "D", "E"],
    [
        [group] + [counts[group, c] for c in "ABCDE"]
        for group in ("8B_only_success", "4B_only_success")
    ],
)

by = defaultdict(lambda: defaultdict(list))
for r in read(d / "action-step-long.csv"):
    m = r["model_id"]
    if m not in models:
        continue
    xy = (
        None
        if r["normalized_x"] in ("", "NA") or r["normalized_y"] in ("", "NA")
        else tuple(round(float(r["normalized_" + axis]) * 1000) for axis in "xy")
    )
    effect = (
        r["semantic_effect"] == "true"
        or r["progress_effect"] == "true"
        or r["new_checkpoint_ids"] not in ("", "[]", "NA", "null")
        or (r["prefix_gain"] not in ("", "NA") and float(r["prefix_gain"]) > 0)
    )
    by[m][r["task_key"]].append(
        (
            int(r["step"]),
            r["canonical_action"],
            xy,
            r["strict_task_neutral"] == "true",
            effect,
        )
    )


def near(a, b):
    return (
        a[1] == b[1]
        and a[2] is not None
        and b[2] is not None
        and math.dist(a[2], b[2]) <= 25
    )


def repetitions(rows, updated):
    rows = sorted(rows)
    candidates = []
    for p in (1, 2, 3):
        n = 3 if p == 1 else 2 * p
        for s in range(0, len(rows) - n + 1):
            w = rows[s : s + n]
            if not all(a[3] for a in w):
                continue
            if p == 1:
                if not all(near(a, w[0]) for a in w):
                    continue
            else:
                if updated and any(a[2] is None for a in w):
                    continue
                if not all(a[1:3] == w[i % p][1:3] for i, a in enumerate(w)):
                    continue

            def match(k):
                if updated and p == 1:
                    return near(rows[k], rows[s])
                return rows[k][1:3] == rows[s + (k - s) % p][1:3]

            end = s + n
            while end < len(rows) and rows[end][3] and match(end):
                end += 1
            exit_seen = end < len(rows) and not match(end)
            made_progress = exit_seen and any(r[4] for r in rows[end : end + 3])
            candidates.append((s, end, p, exit_seen, made_progress))
    occupied = set()
    for s, e, p, ex, pr in sorted(
        candidates, key=lambda c: (c[0], -(c[1] - c[0]), c[2])
    ):
        area = set(range(s, e))
        if area & occupied:
            continue
        occupied |= area
        yield e - s, ex, pr


def calculate(m, updated):
    traces = by[m]
    cs = [list(repetitions(rows, updated)) for rows in traces.values()]
    counts = [
        sum(bool(c) for c in cs),
        len(cs),
        sum(n for c in cs for n, _, _ in c),
        sum(map(len, traces.values())),
        sum(pr for c in cs for _, _, pr in c),
        sum(ex for c in cs for _, ex, _ in c),
    ]
    return [(counts[i], counts[i + 1]) for i in (0, 2, 4)]


heat = {
    (r["model_id"], r["metric"]): r
    for r in read(d / "process_diagnostic_heatmap_data.csv")
}
metrics = list(dict.fromkeys(x[1] for x in heat))
flows = {
    (r["model_id"], r["metric"]): r for r in read(d / "neutral_response_flow_data.csv")
}
f5b = list(dict.fromkeys(x[1] for x in flows))


def response(m):
    pers = [0, 0]
    retry = [0, 0]
    switch = [0, 0]
    rec = [0, 0]
    for rows in by[m].values():
        rows = sorted(rows)
        for i, a in enumerate(rows):
            if not a[3]:
                continue
            rec[1] += 1
            rec[0] += int(any(x[4] for x in rows[i + 1 : i + 4]))
            if i + 1 == len(rows):
                continue
            nxt = rows[i + 1]
            observed = a[2] is not None and nxt[2] is not None
            if observed:
                pers[1] += 1
                retry[1] += 1
                pers[0] += int(math.dist(a[2], nxt[2]) <= 25)
                retry[0] += int(near(a, nxt))
            if observed or a[1] != nxt[1]:
                switch[1] += 1
                switch[0] += int(not near(a, nxt))
    return dict(
        zip(
            [
                "target_persistence_after_neutral",
                "same_action_same_target_retry_after_neutral",
                "strategy_switch_after_neutral",
                "naturalistic_recovery_at_3",
            ],
            [pers, retry, switch, rec],
        )
    )


def remaining(m):
    sub = list(tasks[m].values())
    elig = [x for x in sub if x["checkpoint_eligible"] == "true"]
    pos = [x for x in sub if int(x["actions"]) > 0]
    tail = [
        x
        for x in elig
        if int(x["actions"]) > 0 and x["tail_steps_after_last_checkpoint"] != "NA"
    ]
    return [
        (
            sum(
                x["first_checkpoint_step"] != "NA"
                and int(x["first_checkpoint_step"]) <= 5
                for x in elig
            ),
            len(elig),
        ),
        (
            10 * sum(int(x["checkpoint_gains"]) for x in pos),
            sum(int(x["actions"]) for x in pos),
        ),
        (
            sum(int(x["tail_steps_after_last_checkpoint"]) for x in tail),
            sum(int(x["actions"]) for x in tail),
        ),
    ]


res = []
new5a = []
new5b = []
for m in models:
    f = response(m)
    for metric in f5b:
        n, dn = f[metric]
        close(n / dn, flows[m, metric]["estimate"])
        assert dn == int(flows[m, metric]["denominator"])
        new5b.append([m, metric, n, dn, 100 * n / dn])
    for u in (False, True):
        pairs = calculate(m, u)
        res.append(
            [
                m,
                "target repeats" if u else "original cycles",
                *(x for v in pairs for x in [v[0], v[1], v[0] / v[1]]),
            ]
        )
        row = [
            f["strategy_switch_after_neutral"],
            f["naturalistic_recovery_at_3"],
            *pairs,
            *remaining(m),
        ]
        for key, (n, dn) in zip(metrics, row):
            if not u:
                close(n / dn, heat[m, key]["raw_estimate"])
            else:
                new5a.append([m, key, n, dn, n / dn, f"{n / dn:.2f}"])
write(
    "figure5a.csv",
    [
        "System ID",
        "Metric (original key, current definition)",
        "Numerator incl. multiplier",
        "Denominator",
        "Value",
        "Display",
    ],
    new5a,
)
write(
    "figure5b.csv",
    ["System ID", "Metric", "Numerator", "Denominator", "Percent"],
    new5b,
)
write(
    "figure5_repeats.csv",
    [
        "System ID",
        "Definition",
        "Entry runs",
        "Analyzable runs",
        "Entry rate",
        "Repeat steps",
        "Total steps",
        "Step share",
        "Progress after exit within 3 actions",
        "Observed exits",
        "Exit progress",
    ],
    res,
)
# Figure 6 • Keep the archived case order. Update only the Task Planner display window.
cases = defaultdict(list)
for r in read(d / "loop_and_recovery_examples_data.csv"):
    cases[r["task_key"]].append(r)
table6 = []
marks = {}
for r in read(d / "action-step-long.csv"):
    if r["model_id"] == "qwen3vl4b" and r["task_key"] in cases:
        gained = bool(json.loads(r["new_checkpoint_ids"]))
        mark = "C" if gained else "N" if r["strict_task_neutral"] == "true" else "A"
        marks[r["task_key"], int(r["step"])] = mark
for i, (key, case) in enumerate(cases.items(), 1):
    steps = (
        list(range(5, 11))
        if key == "task-planner:task-planner__hard__003:0"
        else [int(x["step"]) for x in case]
    )
    actions = {a[0]: a for a in by["qwen3vl4b"][key]}
    if key == "task-planner:task-planner__hard__003:0":
        assert [actions[j][1:3] for j in steps[:3]] == [
            actions[j][1:3] for j in steps[3:]
        ]
        assert all(actions[j][3] for j in steps)
    symbols = [marks[key, step] for step in steps]
    for item in case:
        j = int(item["step"])
        if item["recovery_marker"] == "True" and j in steps:
            assert marks[key, j] == "C"
            assert any(marks[key, prev] == "N" for prev in range(max(1, j - 3), j))
            symbols[steps.index(j)] = "CR"
    table6.append(
        [
            i,
            key,
            case[0]["case_type"],
            " ".join(str(s) for s in steps),
            " ".join(actions[s][1] for s in steps),
            " ".join(symbols),
            tasks["qwen3vl4b"][key]["success"],
        ]
    )
write(
    "figure6_cases.csv",
    [
        "Row",
        "Task key",
        "Archived category",
        "Displayed steps",
        "Displayed actions",
        "Action markers",
        "Run success",
    ],
    table6,
)
assert len(table6) == 8 and len(new5a) == 48 and len(new5b) == 24
print(
    "Recomputed 48 Figure 5a values, 24 Figure 5b rates, and listed 8 Figure 6 cases."
)

print(f"Results: {out}")
