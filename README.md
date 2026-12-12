<div align="center">

# ScreenPlayground

**A Controlled Visual-Browser Testbed for Process-Aware GUI-Agent Evaluation**

**AAAI 2027** · Mingzhou Zhang\*, Runliang Niu\*, Qianli Xing, Qi Wang†

<sub>\* Equal contribution &nbsp; · &nbsp; † Corresponding author</sub>

[Reproduce the paper](paper/README.md) &nbsp;·&nbsp; [Run a browser example](#try-a-browser-task) &nbsp;·&nbsp; [Evaluate an agent](docs/evaluation.md) &nbsp;·&nbsp; [中文](README.zh-CN.md)

</div>

**How far did the agent get before it failed?** ScreenPlayground gives a GUI agent screenshots and a task. While the agent acts, the application records named checkpoints. A separate evaluator checks the final application state and, where required, its event log. The agent never sees the checkpoint results or the scoring rules.

![A GUI agent interacts with a resettable browser. Hidden evaluation records checkpoint progress, terminal outcomes and action-level behavior.](docs/assets/framework.png)

**42 browser applications** · **840 tasks** · **9 evaluated systems** · **30,822 executed actions in the six-system process analysis**

In the paper, 435 runs completed the full ordered checkpoint sequence. **166 of those runs still failed the final check.** You can trace this result back to individual tasks without running a model.

## Reproduce the main results

Use Python 3.12 from the repository root. This step uses only the standard library and the included records.

```bash
git clone https://github.com/zmz2/ScreenPlayground.git
cd ScreenPlayground
python3 paper/reproduce.py
```

Look in `artifacts/paper/`. Start with `figure4a.csv` to see how the denominators differ.

| Question | Where to look |
| --- | --- |
| How often did each system succeed? | `table1.csv` · [7,560 terminal outcomes](paper/data/terminal/task-model-long.csv) |
| What changed between the matched 4B and 8B systems? | `table2.csv`, `figure4b.csv` · [77 disagreements](paper/data/events/tierA-discordant-event-paths-77.csv) |
| What happened after a neutral action? | `figure5a.csv`, `figure5b.csv` · [metric definitions](paper/README.md#how-the-measures-work) |
| Which action windows appear in the paper? | `figure6_cases.csv` · [action records](paper/data/process/action-step-long.csv) |

The [reproduction guide](paper/README.md) also covers the eight supplementary plots, vector figures, bootstrap settings and evaluator fixtures.

## Try a browser task

Create a P1 work order for the exhibit with the lowest health score, then move that order to *In Progress*. The example replays a fixed sequence in a real Chromium page. No model, API key or GPU is needed.

<p align="center"><img src="docs/assets/museum.png" alt="Museum Flow case. Select the exhibit on step 2, create the priority-one order on step 6 and start it on step 9." width="620"></p>

With Node.js 22.12+ and npm, start the applications in one terminal.

```bash
npm --prefix fake-apps ci --ignore-scripts --no-audit --no-fund
npm --prefix fake-apps run browser
npm --prefix fake-apps run build
npm --prefix fake-apps run preview
```

Leave the preview running on `127.0.0.1:4173`. From the repository root in a second terminal, try both endings.

```bash
python3 examples/replay_museum.py
python3 examples/replay_museum.py --stop-early
```

| Replay | First checkpoint hits | Agent declaration | Evaluator |
| --- | --- | --- | --- |
| Complete | Steps 2, 6 and 9 | Success | Pass |
| Stop after selecting the exhibit | Step 2 | Success | Fail |

Each command prints the path to its screenshots and event log. Both commands exit successfully when the evaluator returns the expected verdict. The example is a demonstration and is excluded from the reported statistics.

## Evaluate your own agent

For a local vision endpoint that supports the [GUI tools](tmp_GUI_Agent/src/agentAdapters/guiActionTools.mjs), keep the preview running and replace the model identifier with the name served by your endpoint.

```bash
python3 tools/evaluate.py --task museum-flow__hard__005 \
  --model YOUR_MODEL --endpoint http://127.0.0.1:8000/v1/chat/completions
```

See [evaluation and logs](docs/evaluation.md) for hosted request profiles, UI-TARS, the full task set and extracting metrics from a new run.

## Inside the repository

| Path | Contents |
| --- | --- |
| [Applications](fake-apps/src/apps/) · [Task specifications](fake-apps/config/rl-apps/) | The interfaces, task instructions, reset requirements, budgets and terminal predicates |
| [Controller](fake-apps/src/shared/controller.js) · [Evaluator](fake-apps/src/shared/evaluation/finalCheckEvaluator.mjs) | Checkpoint instrumentation and independent final checks |
| [Runner](tmp_GUI_Agent/src/) · [Protocols](configs/experiment_protocols/) | Playwright, screenshots, policy adapters and execution settings |
| [Paper](paper/) | Compact outcome and action records, analysis code, figures and tests |

## Citation

```bibtex
@inproceedings{zhang2027screenplayground,
  title     = {{ScreenPlayground}: A Controlled Visual-Browser Testbed for
               Process-Aware {GUI}-Agent Evaluation},
  author    = {Zhang, Mingzhou and Niu, Runliang and Xing, Qianli and Wang, Qi},
  booktitle = {Proceedings of the AAAI Conference on Artificial Intelligence},
  year      = {2027},
  url       = {https://github.com/zmz2/ScreenPlayground}
}
```

## License

[MIT](LICENSE). Third-party dependencies and external assets retain their respective licenses.
