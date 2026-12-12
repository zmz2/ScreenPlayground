# Reproduce the ScreenPlayground results

[Home](../README.md) · [Run a new evaluation](../docs/evaluation.md) · [Task list](../configs/benchmark_splits/qwen3vl4b/all_tasks_v1.json) · [Model registry](data/terminal/model-registry.csv)

The compact records contain the paper's nine-system evaluation. Six systems have the action-level records used for process analysis. The scripts below read local files and write to `artifacts/`. No API calls, GPU or inference server are needed.

## Start with the paper numbers

Run from the repository root with Python 3.12. Keep assertions enabled because they check recalculated values against the archived records.

```bash
python3 paper/reproduce.py
```

This command recalculates Tables 1–2 and the data for Figures 4–6. It first checks that every system has exactly one terminal outcome per task. It then derives new checkpoint hits, ordered progress and neutral-action flags from 30,822 action rows. All 31 fields of the 5,040 task summaries are checked before aggregation.

| Paper item | Start here | Computation | Output in `artifacts/paper/` |
| --- | --- | --- | --- |
| Table 1 | [Terminal outcomes](data/terminal/task-model-long.csv) | Successes, median executed steps and application-block intervals for nine systems | `table1.csv` |
| Table 2 | [Actions](data/process/action-step-long.csv) | Task-level rates, matched differences and paired application-block intervals | `task-process-metrics.csv`, `table2.csv` |
| Figure 4a | [Eligibility and checkpoint IDs](data/events/event-schema-inventory-840.csv) | Prefix progress against the terminal verdict | `figure4a.csv` |
| Figure 4b | [Event counts by task](data/events/task-model-event-summary.csv) | Reclassify the 77 matched tasks with different outcomes | `figure4b.csv` |
| Figure 5a | [Action records](data/process/action-step-long.csv) | Eight measures per system, including the target-repeat rule | `figure5a.csv`, `figure5_repeats.csv` |
| Figure 5b | [Neutral-response reference](data/process/neutral_response_flow_data.csv) | Recount four behaviors with their own opportunity sets | `figure5b.csv` |
| Figure 6 | [Case selection](data/process/loop_and_recovery_examples_data.csv) | Read the displayed actions, label events and attach the **full run** verdict | `figure6_cases.csv` |

The [task calculations](process_metrics.py) and [aggregation code](reproduce.py) are separate so you can inspect an individual run before comparing systems.

### Trace one result

In [the 840-task inventory](data/events/event-schema-inventory-840.csv), 682 tasks have an eligible ordered sequence, 154 have a single event and four have an unordered event set. Multiplying the 682 eligible tasks by six systems gives **4,092 ordered task–system records**. Figure 4a shows two subsets.

| Recorded progress | Runs | Passed | Failed | Pass rate |
| --- | ---: | ---: | ---: | ---: |
| No ordered prefix | 2,474 | 388 | 2,086 | 15.7% |
| Full ordered prefix | 435 | 269 | 166 | 61.8% |

The remaining 1,183 runs have partial progress. A different query, “all named events reached,” includes another 435 single-checkpoint runs. That query yields 581 successes in 870 runs. To locate the 166 failures, filter `task-process-metrics.csv` by `full_prefix_reached=true` and `success=false`.

For Figure 4b the first applicable category wins. A means that only the successful run reached a checkpoint. B gives the successful run a deeper ordered prefix. C indicates equal prefix depths. D means the failed run reached more distinct checkpoints. E covers the remaining cases. The [task-level classifications](data/events/tierA-discordant-event-paths-77.csv) split into 55 8B-only and 22 4B-only successes.

## Draw the figures

The pinned environment was checked with Python 3.12. On Windows, use `.venv\Scripts\activate` in place of the activation line.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r paper/requirements.txt
python paper/reproduce.py
python paper/figures/plot.py
python paper/figures/build.py
python paper/figures/verify.py
python paper/supplement_stats.py
python paper/supplement.py --all
```

- **To change the data**, [plot.py](figures/plot.py) draws PDF and SVG versions of Figures 4–6 in `artifacts/plots/` using only the recalculated CSVs. These plots use a layout designed for inspection.
- **To reproduce the publication layout**, [build.py](figures/build.py) typesets the supplied [vector artwork](figures/source/) into `artifacts/figures/`. [verify.py](figures/verify.py) checks the printed values, positions, markers, text sizes and contrast against the calculated data. The paper uses outlined copies of this artwork.
- **For supplementary analyses**, [supplement_stats.py](supplement_stats.py) recalculates and checks the panel data. [supplement.py](supplement.py) draws the eight PDF/SVG pairs from the [archived plotting records](data/supplement/). See `artifacts/supplement_data/` and `artifacts/supplement/`.

| Supplementary analysis | Verified quantities |
| --- | --- |
| Task slices and application heatmaps | 72 slice estimates and 378 application–system rates |
| Fine-grained diagnostics | 54 metrics, including display transformations |
| Click correction, ordered continuation and finish timing | Per-opportunity classifications plus 102 summary estimates and intervals |
| Finish calibration and late-stage behavior | 36 estimates and intervals |

In the conditional plots, recovery after a neutral click is conditioned on the immediate response category. Finish confirmation is conditioned on progress at the first finish. Each category has its own denominator.

Figures 1–2 are explanatory illustrations. Figure 3 illustrates a Museum Flow task. Use the [browser replay](../examples/replay_museum.py) to inspect its three checkpoints.

## How the measures work

- **Identity.** The key is `app_id:template_id:seed`, paired with `model_id`. Seed 0 is used throughout. Zero-action ordinary failures remain in the terminal denominator. The [task registry](data/terminal/task-registry.csv) provides the common difficulty, horizon and interaction annotations.
- **Progress.** A checkpoint first counts when `stageProgress.completed` is true. Prefix depth is the number of consecutive IDs from the start of the declared sequence present in the cumulative completed set. Only rows marked `ORDERED_CHECKPOINTS` with explicit order are eligible. The recorded inventory fixes the order used for this analysis.
- **Neutrality.** A strict neutral action executed successfully, produced no semantic effect, progress effect or new checkpoint, and has a nonpositive step reward. A task effect is any of the three effects or an increase in prefix depth.
- **Targets.** Scale each axis to 0–1000, round to integers and compare Euclidean distance to 25. Persistence requires two observed targets. Retry also requires the same action type. A different type counts as a switch even when coordinates are absent. A last action has no immediate successor.
- **Recovery.** Look for a task effect in the next three executed actions. All strict neutral actions enter the denominator, including those near termination.
- **Repetitions.** Find maximal non-overlapping neutral sequences of periods 1, 2 and 3, with minimum lengths 3, 4 and 6. Table 2 uses the recorded cycle rule. Figure 5a requires observed targets for periods 2–3 and applies the distance threshold to both detection and extension of period 1. `figure5_repeats.csv` lists both definitions. Progress after exit uses only observed pattern exits.
- **Checkpoint timing.** CP@5 uses all checkpoint-eligible runs. Figure 5a pools checkpoint gains across actions and multiplies the ratio by 10. Its tail share pools steps after the last new checkpoint over actions in runs with a hit. Table 2 first computes each run's rate, then averages 8B minus 4B on jointly eligible tasks.
- **Uncertainty.** Resample applications as blocks. Table 1 uses 20,000 draws with seed 0. Table 2 uses 2,000 paired draws with a deterministic metric-specific seed, exported alongside each interval. The supplementary conditional analyses use 20,000 draws. Finish calibration and late-stage rates use 2,000.
- **Scope.** Only the local Qwen3-VL-4B/8B pair shares the matched protocol and deployment. Other system comparisons are descriptive. The [protocols](../configs/experiment_protocols/) and [hosted profiles](../configs/hosted_models.json) describe the model-facing settings.

## Test the terminal predicates

With Python and Node.js installed, run the following command from the repository root. No npm install or browser is needed for this check.

```bash
python3 paper/check_predicates.py
```

The [fixture script](check_predicates.py) reads all 840 task definitions, constructs the predeclared counterexamples from the [fixture and mutation records](data/predicates/) and calls the [runtime evaluator](../fake-apps/src/shared/evaluation/finalCheckEvaluator.mjs). The supported subset contains 521 satisfying fixtures and 761 rejected mutations. This is a state-level check of the predicates. The [browser example](../examples/replay_museum.py) covers interaction with the interface.

## Record scope

The compact tables preserve the paper's terminal outcomes, checkpoint evidence and action-level measurements. Within each trajectory `action_id` is a local integer representing exact equality of the original action identifiers. It is meaningful only inside that trajectory. Comparisons of targets use the separate coordinate columns. `NA` denotes missing or inapplicable evidence.

The release excludes model weights, provider request bodies, private logs and the full screenshot archive. New runs can produce their own screenshots and logs. [extract_rollout.py](extract_rollout.py) aligns actions and rewards by executed step and uses the saved task schema. See the [log example](../docs/evaluation.md#read-one-run).
