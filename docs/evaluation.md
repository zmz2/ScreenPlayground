# Run an agent

[Home](../README.md) · [Model registry](../paper/data/terminal/model-registry.csv) · [Reproduce existing results](../paper/README.md)

## Start the applications

From the repository root, use Node.js 22.12 or later, npm and Python 3.12. The launcher uses the Python standard library. Playwright and browser dependencies are installed under `fake-apps/`.

```bash
npm --prefix fake-apps ci --ignore-scripts --no-audit --no-fund
npm --prefix fake-apps run browser
npm --prefix fake-apps run build
npm --prefix fake-apps run preview
```

Keep that terminal open. The default preview binds to `http://127.0.0.1:4173`. On a minimal Linux host, install Chromium's system libraries if Playwright reports missing dependencies. Some applications request remote resources such as images or the Code Editor's Pyodide runtime. The paper calculations do not use those resources.

## Try a recorded action sequence

Run `python3 examples/replay_museum.py` in a second terminal. The replay serves nine recorded actions and a finish declaration on loopback. The browser executes the actions against [Museum Flow](../fake-apps/config/rl-apps/museum-flow.json). The evaluator reads the resulting state. Compare this with `python3 examples/replay_museum.py --stop-early`, which declares success after only two actions. The checks cover both a confirmed success and an unconfirmed success declaration.

These are useful checks when you change the environment.

| Command | What it exercises |
| --- | --- |
| `npm --prefix fake-apps test` | Action schema, task controller, browser readiness and runner tests |
| `node tools/check_apps.mjs` | First task in each of the 42 apps |
| `node tools/check_apps.mjs --all` | All 840 seed-0 resets, initial screenshots and final-check calls |
| `python3 paper/check_predicates.py` | State-level evaluator fixtures, without the preview |
| `python3 tools/check_adapters.py` | Hosted request translation with a loopback response, without the preview |
| `python3 -m unittest discover -s scripts/ui_tars/tests` | Native UI-TARS action mapping, with `aiohttp` installed |

The full reset check prints any tasks whose terminal predicate already holds in the initial state. We observed 50 such cases in the release check. This is a pre-action diagnostic. The benchmark scores the state at termination and keeps the full task set. The reset check does not show that a policy can solve each task.

## Connect a model

The [launcher](../tools/evaluate.py) takes a **full** chat-completions URL. It sends screenshots and task observations to the endpoint you specify. Use a trusted service and account for model charges before using `--all`. For a remote service, provide `GUI_AGENT_QWEN_API_KEY` through your environment. Keep it out of URLs, command-line arguments and tracked files.

### Qwen-compatible vision endpoint

Start a compatible vision server separately. For example, if your local server exposes `Qwen3-VL-4B-Instruct` on port 8000, run the following.

```bash
python3 tools/evaluate.py \
  --model Qwen3-VL-4B-Instruct \
  --endpoint http://127.0.0.1:8000/v1/chat/completions \
  --task museum-flow__hard__005 --output runs/qwen4b
```

The endpoint must accept multimodal messages, the [GUI action tools](../tmp_GUI_Agent/src/agentAdapters/guiActionTools.mjs), required tool choice, disabled parallel tool calls and the Qwen thinking flag. Use `--model` for the exact name your inference server recognizes. Replace `--task museum-flow__hard__005` with `--all` to evaluate the [full list](../configs/benchmark_splits/qwen3vl4b/all_tasks_v1.json). The default concurrency is one. A task uses its own step budget. The matched comparison in the paper uses local 4B and 8B models under [V13](../configs/experiment_protocols/gui_rl_v13.json).

### Hosted profiles

Use `--hosted-profile` in place of `--model` for a recorded hosted configuration. Set `CHAT_URL` to your provider's full chat-completions endpoint and supply the credential separately. This example sends real requests.

```bash
python3 tools/evaluate.py --task museum-flow__hard__005 \
  --hosted-profile qwen37_plus --endpoint "$CHAT_URL" --output runs/qwen-plus
```

| Profile | Interface in the recorded evaluation |
| --- | --- |
| `qwen3vl_flash` | DashScope-compatible Qwen interface |
| `qwen37_plus`, `kimi_k2_5` | Model Studio tool calls |
| `gemini31_flash_lite`, `claude_haiku45`, `gpt56_luna` | Provider-specific OpenRouter request translation |

[Hosted settings](../configs/hosted_models.json) include the request model names, available snapshot identifiers and transport flags. The recorded `adapter` column describes the benchmark action family. For the three OpenRouter configurations the runner uses `builtin:hosted-fair-v2` to translate that family into provider requests. The [model registry](../paper/data/terminal/model-registry.csv) gives the evaluation identities. Model availability, routing and aliases can change. Use the archived outcome tables when reproducing the published numbers.

### UI-TARS native actions

UI-TARS uses [V15](../configs/experiment_protocols/gui_rl_v15.json). Its native actions use absolute coordinates on a 1288 × 952 smart-resized image. The local proxy maps these into the common action format before browser execution. For a local, unauthenticated UI-TARS server, run the proxy in another terminal.

```bash
python3 -m pip install -r scripts/ui_tars/requirements.txt
python3 scripts/ui_tars/ui_tars_action_proxy.py \
  --listen-port 8111 --upstream http://127.0.0.1:8000/v1/chat/completions \
  --served-model UI-TARS-1.5-7B --log-path artifacts/ui_tars/requests.jsonl
```

```bash
python3 tools/evaluate.py --protocol v15 --model UI-TARS-1.5-7B \
  --endpoint http://127.0.0.1:8111/v1/chat/completions \
  --task museum-flow__hard__005 --output runs/ui-tars
```

All three interfaces use reset seed 0, a 1280 × 940 browser viewport and two screenshot observations. The first action sees two copies of the initial frame. The controller hides checkpoint results and the terminal evaluator from the policy. Ordinary failures, including model-protocol violations, count as outcomes. Technical failures are identified separately. Keep the first valid outcome for a system and task. Never select attempts by reward or success.

## Read one run

The launcher writes a batch `summary.json` and a directory per execution under `--output`. A replay uses a unique directory under `artifacts/`. To inspect a completed run, find the directory containing both `events.jsonl` and `result.json`.

```bash
python3 paper/extract_rollout.py PATH_TO_ROLLOUT \
  --model-id my-agent --output artifacts/my-example
```

Use a new output directory. `task.csv` contains one summary and `actions.csv` contains one row per executed step when there are actions. A separate finish declaration does not increase that count. The extractor uses the saved seed-0 schemas. It rejects technical failures.

| File | Use |
| --- | --- |
| `events.jsonl` | Align `agent_action` and `step_result` by their 1-based step. Policy input 0 precedes step 1. Use the event's original `rewardDelta` for neutral-action analysis. |
| `report.json` | Follow each step's observation frame path, application events and state summaries. Finish-time reward can appear on the last reported step. |
| `result.json` | Read the final verdict, termination reason and checks before and after finish. |
| Screenshots | Use the referenced observation frames for what the agent saw. Runner captures can be taken at different times. |

Run directories may contain sensitive observations or provider responses. The default output locations are ignored by Git. Keep them local unless you have reviewed them for release.
