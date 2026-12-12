#!/usr/bin/env python3
"""Rebuild the predeclared counterexamples and run the actual JS evaluator."""
import csv
from hashlib import sha256
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data" / "predicates"


def read(name):
    with (DATA / f"predicate_{name}.csv").open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def mutate(fixture, plan, condition):
    """Alter just the named target. The archived digest fixes the exact new state."""
    kind = plan["mutation_category"]
    store, path, *event = plan["target"].split(":")
    parts = path.split(".")
    obj = fixture[store]
    for field in parts[:-1]:
        obj = obj[field]
    field = parts[-1]
    value = obj[field]
    if kind == "field_remove":
        del obj[field]
    elif kind == "event_remove_required_event":
        obj[field] = [e for e in value if e["name"] != ":".join(event)]
    elif kind == "numeric_boundary_crossing":
        obj[field] = value - 1
    elif kind == "length_one_fewer":
        obj[field] = value[:-1]
    elif kind == "membership_remove_required":
        obj[field] = []
    elif kind == "equality_forbidden_value":
        obj[field] = condition["value"]
    elif kind == "equality_wrong_value":
        if isinstance(value, bool):
            obj[field] = not value
        elif isinstance(value, int):
            obj[field] = value + 1
        else:
            obj[field] = "fixture-value" if value is None else "fixture-not-" + value
    else:
        raise ValueError(kind)


def main():
    tasks = {}
    for path in sorted((ROOT.parent / "fake-apps/config/rl-apps").glob("*.json")):
        app = json.loads(path.read_text(encoding="utf-8"))
        for task in app["task"]["templates"]:
            tasks[f"{app['appId']}/{task['id']}"] = (task["finalCheck"], app["openenv"]["storeKey"])

    support = {r["task_key"]: r for r in read("task_support")}
    positives = {r["task_key"]: r for r in read("positive_fixtures")}
    assert len(tasks) == 840 and tasks.keys() == positives.keys() == support.keys()
    cases = []
    for key, row in positives.items():
        assert support[key]["support_status"] == row["support_status"]
        if row["support_status"] != "CANDIDATE_SUPPORTED":
            continue
        assert row["positive_pass"] == row["evaluator_ok"] == "TRUE"
        assert sha256(row["fixture_json"].encode()).hexdigest() == row["fixture_sha256"]
        spec, store = tasks[key]
        cases.append([key, spec, store, json.loads(row["fixture_json"]), None])
    assert len(cases) == 521

    manifest = read("mutation_manifest")
    digest = sha256((DATA / "predicate_mutation_manifest.csv").read_bytes()).hexdigest()
    results = {r["mutation_id"]: r for r in read("mutation_results")}
    assert len(manifest) == len(results) == 761
    for plan in manifest:
        mid, key = plan["mutation_id"], plan["task_key"]
        row = results.pop(mid)
        assert row["task_key"] == key and plan["planned_before_execution"] == "TRUE"
        assert row["manifest_sha256_before_execution"] == digest
        assert row["evaluator_ok"] == row["mutation_rejected"] == "TRUE"
        assert row["evaluator_passed"] == "FALSE"
        assert positives[key]["fixture_sha256"] == plan["positive_fixture_sha256"]
        spec, store = tasks[key]
        i = int(plan["target_index"])
        fixture = json.loads(positives[key]["fixture_json"])
        mutate(fixture, plan, spec.get("conditions", [spec])[i])
        serialized = json.dumps(fixture, ensure_ascii=False, separators=(",", ":"))
        assert sha256(serialized.encode()).hexdigest() == plan["mutated_fixture_sha256"], mid
        cases.append([mid, spec, store, fixture, i])

    subprocess.run(["node", str(ROOT / "evaluate_predicates.mjs")],
                   input=json.dumps(cases).encode(), check=True)


if __name__ == "__main__":
    main()
