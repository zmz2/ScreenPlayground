"""Draw data-driven versions of Figures 4–6 directly from reproduce.py's CSVs."""

import csv
from pathlib import Path

import matplotlib as mpl

mpl.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "artifacts" / "paper"
OUT = ROOT / "artifacts" / "plots"
OUT.mkdir(exist_ok=True, parents=True)
mpl.rcParams.update(
    {
        "font.family": "DejaVu Sans",
        "font.size": 10,
        "svg.fonttype": "none",
        "pdf.fonttype": 42,
        "axes.spines.right": False,
        "axes.spines.top": False,
        "axes.spines.left": False,
        "axes.edgecolor": "#9eaabb",
        "axes.titleweight": "bold",
        "axes.titlepad": 14,
        "text.color": "#18283e",
        "axes.labelcolor": "#18283e",
        "ytick.major.size": 0,
        "xtick.major.size": 0,
    }
)

BLUE, RED, TEAL, ORANGE = "#24558b", "#b34d50", "#167565", "#ac5c17"


def read(name):
    with (SOURCE / f"figure{name}.csv").open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def save(fig, number):
    for extension in ("pdf", "svg"):
        fig.savefig(
            OUT / f"figure{number}.{extension}", bbox_inches="tight", pad_inches=0.22
        )
    plt.close(fig)


def checkpoint():
    fig, (a, b) = plt.subplots(1, 2, figsize=(12.4, 4.2), layout="constrained")
    a.set_title("(a)  Checkpoint outcomes", loc="left")
    for j, row in enumerate(read("4a")[:2]):
        n = int(row["N"])
        y = 1 - j
        a.text(0, y + 0.28, row["Population"], weight="bold")
        a.text(100, y + 0.28, f"n = {n:,}", ha="right")
        start = 0
        for key, color in zip(["Successes", "Failures"], [TEAL, RED]):
            v = int(row[key])
            w = 100 * v / n
            a.barh(y, w, 0.43, left=start, color=color, label=key if j == 0 else None)
            a.text(
                start + w / 2,
                y,
                f"{w:.1f}%\n{v:,}",
                ha="center",
                va="center",
                color="white",
                weight="bold",
                size=9,
            )
            start += w
    a.set(
        ylim=(-0.42, 1.8),
        xlim=(0, 100),
        xlabel="Terminal outcome (%)",
        yticks=[],
        xticks=range(0, 101, 25),
    )
    a.legend(ncol=2, loc="upper left", frameon=False, borderaxespad=0)
    y = np.arange(5)
    b.set_title("(b)  Terminal disagreements", loc="left")
    for j, row in enumerate(read("4b")):
        values = [int(row[k]) for k in "ABCDE"]
        label = row["Outcome"].split("_")[0] + f"-only success (n = {sum(values)})"
        bars = b.barh(
            y + (2 * j - 1) * 0.18, values, 0.32, color=[BLUE, ORANGE][j], label=label
        )
        b.bar_label(bars, padding=3, size=9)
    b.set_yticks(
        y,
        [
            "Winner alone reached\na checkpoint",
            "Winner reached a\ndeeper prefix",
            "Same prefix depth",
            "More checkpoints\nin failed run",
            "Order not applicable",
        ],
    )
    b.set(
        xlim=(0, 24),
        ylim=(4.6, -1.35),
        xlabel="Number of tasks",
        xticks=range(0, 25, 5),
    )
    b.legend(ncol=2, loc="upper left", frameon=False, borderaxespad=0, fontsize=9)
    save(fig, 4)


def profile():
    left, right = read("5a"), read("5b")
    registry = ROOT / "paper/data/terminal/model-registry.csv"
    with registry.open(encoding="utf-8", newline="") as f:
        names = {
            r["model_id"]: r["display_name"].removesuffix("-Instruct")
            for r in csv.DictReader(f)
        }
    ids = list(dict.fromkeys(r["System ID"] for r in left))
    metric = "Metric (original key, current definition)"
    keys = list(dict.fromkeys(r[metric] for r in left))
    lookup = {(r["System ID"], r[metric]): float(r["Value"]) for r in left}
    v = np.array([[lookup[m, k] for k in keys] for m in ids])
    lo, hi = np.quantile(v, [0.10, 0.90], axis=0)
    shade = np.clip((v - lo) / (hi - lo), 0, 1)
    shade[:, [2, 3, 7]] = 1 - shade[:, [2, 3, 7]]
    ramp = LinearSegmentedColormap.from_list(
        "profile", ["#f6f9fc", "#97cdbd", "#126457"]
    )
    fig, (a, b) = plt.subplots(
        1, 2, figsize=(13.3, 4.4), width_ratios=(1.5, 1), layout="constrained"
    )
    a.set_title("(a)  Process profile", loc="left")
    a.imshow(shade, cmap=ramp, vmin=0, vmax=1, aspect="auto")
    a.set_xticks(
        range(8),
        [
            "Switch\n↑",
            "Rec@3\n↑",
            "Repeat\nentry ↓",
            "Repeat\nshare ↓",
            "Exit\nprog. ↑",
            "CP@5\n↑",
            "CP gain\n↑",
            "Tail\nshare ↓",
        ],
    )
    a.tick_params(axis="x", labelsize=9)
    a.set_yticks(range(len(ids)), [names[m] for m in ids])
    for (i, j), x in np.ndenumerate(v):
        a.text(
            j,
            i,
            f"{x:.2f}",
            ha="center",
            va="center",
            color="white" if shade[i, j] > 0.77 else "#112338",
        )
    a.set_xlabel(
        "Column-scaled colors. CP gain is per 10 actions. Other cells show ratios.",
        fontsize=9,
    )
    b.set_title("(b)  Response to neutral actions", loc="left")
    for j, (k, l, c, marker) in enumerate(
        zip(
            dict.fromkeys(r["Metric"] for r in right),
            ["Target persistence", "Same-target retry", "Switch", "Recovery@3"],
            [BLUE, RED, TEAL, ORANGE],
            ["o", "s", "^", "D"],
        )
    ):
        values = {
            r["System ID"]: float(r["Percent"]) for r in right if r["Metric"] == k
        }
        b.scatter(
            [values[m] for m in ids],
            np.arange(len(ids)) + 0.15 * (j - 1.5),
            label=l,
            color=c,
            marker=marker,
            s=38,
        )
    b.set(
        xticks=range(0, 101, 25),
        xlim=(0, 100),
        ylim=(len(ids) - 0.5, -0.5),
        xlabel="Conditional response rate (%)",
        yticks=range(len(ids)),
    )
    b.set_yticklabels([])
    b.grid(axis="x", alpha=0.25)
    b.set_axisbelow(True)
    b.legend(
        fontsize=9, frameon=False, ncol=2, loc="lower right", bbox_to_anchor=(1, 1.12)
    )
    save(fig, 5)


def timelines():
    rows = read("6_cases")
    fig, a = plt.subplots(figsize=(11, 6.5), layout="constrained")
    a.set_title("Qwen3-VL-4B   /   Action excerpts and full-run outcomes", loc="left")
    a.set(xlim=(-4.25, 7.55), ylim=(len(rows) - 0.14, -0.66))
    a.set_axis_off()
    for j, r in enumerate(rows):
        app = r["Task key"].split(":")[0]
        a.text(-4.1, j - 0.07, app.replace("-", " ").title(), weight="bold")
        a.text(-4.1, j + 0.18, r["Archived category"], size=8.6)
        steps = r["Displayed steps"].split()
        a.plot([0, len(steps) - 1], [j, j], color="#c0cbd2", zorder=0)
        for i, (step, action, mark) in enumerate(
            zip(
                steps,
                r["Displayed actions"].split(),
                r["Action markers"].split(),
                strict=True,
            )
        ):
            color = {"C": TEAL, "CR": TEAL, "N": BLUE, "A": "#637182"}[mark]
            a.scatter(i, j, color=color, s=510 if mark == "CR" else 370)
            a.text(
                i,
                j,
                mark,
                ha="center",
                va="center",
                color="white",
                weight="bold",
                size=9,
            )
            a.text(
                i,
                j + 0.33,
                f"{step} · {action.replace('input_text', 'type')}",
                ha="center",
                va="center",
                size=8.5,
            )
        yes = r["Run success"] == "true"
        a.text(
            7.38,
            j,
            "SUCCESS" if yes else "FAILURE",
            color=TEAL if yes else RED,
            va="center",
            ha="right",
            weight="bold",
        )
    a.text(
        -4.1,
        len(rows) - 0.16,
        "N  neutral      C  checkpoint      CR  recovery with a checkpoint      A  other executed action",
        size=9,
    )
    save(fig, 6)


if __name__ == "__main__":
    checkpoint()
    profile()
    timelines()
    print(f"Plots: {OUT}")
