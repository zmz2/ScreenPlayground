#!/usr/bin/env python3
"""Draw the eight supplementary plots from the released CSV records."""

from __future__ import annotations

import argparse
import csv
import math
from collections import Counter
from pathlib import Path

import matplotlib as mpl

mpl.use("Agg")
mpl.rcParams.update(
    {
        "font.family": "DejaVu Sans",
        "font.size": 8.5,
        "axes.linewidth": 0.7,
        "pdf.fonttype": 42,
        "ps.fonttype": 42,
        "svg.fonttype": "none",
        "savefig.facecolor": "white",
    }
)
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.ticker import PercentFormatter


ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "data" / "supplement"
OUTPUT = ROOT.parent / "artifacts" / "supplement"

NINE_MODELS = [
    "qwen3vl4b",
    "qwen3vl8b",
    "qwen3vl_flash",
    "ui_tars_1_5_7b",
    "qwen37_plus",
    "kimi_k2_5",
    "gemini31_flash_lite",
    "claude_haiku45",
    "gpt56_luna",
]
SIX_MODELS = NINE_MODELS[:6]
SHORT_NAMES = {
    "qwen3vl4b": "Qwen-4B",
    "qwen3vl8b": "Qwen-8B",
    "qwen3vl_flash": "Qwen-Flash",
    "ui_tars_1_5_7b": "UI-TARS",
    "qwen37_plus": "Qwen-Plus",
    "kimi_k2_5": "Kimi",
    "gemini31_flash_lite": "Gemini",
    "claude_haiku45": "Claude",
    "gpt56_luna": "GPT",
}
SUCCESS_TOTALS = {
    "qwen3vl4b": 180,
    "qwen3vl8b": 213,
    "qwen3vl_flash": 195,
    "ui_tars_1_5_7b": 161,
    "qwen37_plus": 283,
    "kimi_k2_5": 233,
    "gemini31_flash_lite": 285,
    "claude_haiku45": 73,
    "gpt56_luna": 243,
}
COLORS = ["#0072B2", "#E69F00", "#009E73", "#CC79A7", "#D55E00", "#56B4E9"]
MARKERS = ["o", "s", "^", "D", "P", "X"]

FILES = {
    "task_slices": "task_slice_heatmaps_data.csv",
    "applications": "app_model_sr_heatmap_data.csv",
    "fine_grained": "fine_grained_process_proxy_matrix_data.csv",
    "target_correction": "target_correction_after_neutral_clicks_data.csv",
    "ordered_progress": "ordered_progress_continuation_data.csv",
    "finish_timing": "finish_timing_by_progress_state_data.csv",
    "finish_calibration": "finish_calibration_six_systems_data.csv",
    "late_stage": "late_stage_process_behavior_data.csv",
}


def fail(message: str) -> None:
    raise AssertionError(message)


def read_rows(key: str, required: set[str]) -> list[dict[str, str]]:
    path = SOURCE / FILES[key]
    if not path.is_file():
        fail(f"missing source CSV: {path.relative_to(ROOT.parent)}")
    with path.open(newline="", encoding="utf-8-sig") as stream:
        reader = csv.DictReader(stream)
        fields = set(reader.fieldnames or [])
        missing = required - fields
        if missing:
            fail(f"{path.name} missing columns: {sorted(missing)}")
        rows = list(reader)
    if not rows:
        fail(f"{path.name} has no data rows")
    return rows


def integer(value: str, label: str) -> int:
    if value in {"", "NA", None}:
        fail(f"missing integer: {label}")
    result = int(value)
    if result < 0:
        fail(f"negative integer: {label}")
    return result


def number(value: str, label: str) -> float:
    if value in {"", "NA", None}:
        fail(f"missing numeric value: {label}")
    result = float(value)
    if not math.isfinite(result):
        fail(f"non-finite numeric value: {label}")
    return result


def probability_summary(row: dict[str, str], label: str) -> tuple[int, int, float, float, float]:
    numerator = integer(row["numerator"], f"{label}.numerator")
    denominator = integer(row["denominator"], f"{label}.denominator")
    estimate = number(row["estimate"], f"{label}.estimate")
    low = number(row["ci_low"], f"{label}.ci_low")
    high = number(row["ci_high"], f"{label}.ci_high")
    if denominator <= 0 or numerator > denominator:
        fail(f"invalid ratio counts: {label}")
    if not (0 <= low <= estimate <= high <= 1):
        fail(f"invalid probability/CI: {label}")
    if not math.isclose(estimate, numerator / denominator, abs_tol=5e-7):
        fail(f"estimate does not equal numerator/denominator: {label}")
    if row.get("eligibility_status") != "ELIGIBLE" or row.get("availability_status") != "AVAILABLE":
        fail(f"unexpected eligibility/availability: {label}")
    return numerator, denominator, estimate, low, high


def save(fig: plt.Figure, stem: str) -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for extension in ("pdf", "svg"):
        path = OUTPUT / f"{stem}.{extension}"
        fig.savefig(path, bbox_inches="tight", pad_inches=0.035, facecolor="white")
        if not path.is_file() or path.stat().st_size < 1000:
            fail(f"empty or undersized output: {path.relative_to(ROOT.parent)}")
    plt.close(fig)


def heatmap(
    ax: plt.Axes,
    matrix: np.ndarray,
    ylabels: list[str],
    xlabels: list[str],
    *,
    vmin: float,
    vmax: float,
    annotate: bool,
) -> mpl.image.AxesImage:
    image = ax.imshow(matrix, cmap="Blues", vmin=vmin, vmax=vmax, aspect="auto")
    ax.set_xticks(range(len(xlabels)), xlabels)
    ax.set_yticks(range(len(ylabels)), ylabels)
    ax.tick_params(length=0)
    ax.set_xticks(np.arange(-0.5, len(xlabels), 1), minor=True)
    ax.set_yticks(np.arange(-0.5, len(ylabels), 1), minor=True)
    ax.grid(which="minor", color="white", linewidth=0.9)
    ax.tick_params(which="minor", bottom=False, left=False)
    for spine in ax.spines.values():
        spine.set_visible(False)
    if annotate:
        for row in range(matrix.shape[0]):
            for column in range(matrix.shape[1]):
                ax.text(
                    column,
                    row,
                    f"{matrix[row, column]:.1f}",
                    ha="center",
                    va="center",
                    fontsize=7.2,
                    color="#10253F",
                )
    return image


def build_task_slices() -> None:
    rows = read_rows(
        "task_slices",
        {"panel", "model_id", "model", "category", "task_count", "strict_sr_pct", "display_sr_pct", "categories_overlap"},
    )
    if len(rows) != 72 or Counter(row["model_id"] for row in rows) != Counter({model: 8 for model in NINE_MODELS}):
        fail("task-slice rows must be 9 models x 8 slices")
    if {row["model_id"] for row in rows} != set(NINE_MODELS):
        fail("task-slice model set mismatch")
    horizon = ["Short", "Medium", "Long"]
    interactions = [
        "Navigation & discovery",
        "Text & form entry",
        "State modification",
        "Drag opportunity",
        "Press-key opportunity",
    ]
    expected_n = {
        "Short": 472,
        "Medium": 237,
        "Long": 131,
        "Navigation & discovery": 668,
        "Text & form entry": 226,
        "State modification": 139,
        "Drag opportunity": 52,
        "Press-key opportunity": 82,
    }
    lookup: dict[tuple[str, str], dict[str, str]] = {}
    for row in rows:
        key = (row["model_id"], row["category"])
        if key in lookup:
            fail(f"duplicate task-slice row: {key}")
        lookup[key] = row
        category = row["category"]
        if category not in expected_n or integer(row["task_count"], str(key)) != expected_n[category]:
            fail(f"task-slice denominator mismatch: {key}")
        value = number(row["strict_sr_pct"], str(key))
        displayed = number(row["display_sr_pct"], str(key))
        if not (0 <= value <= 100) or not math.isclose(displayed, round(value, 1), abs_tol=5e-7):
            fail(f"task-slice displayed value mismatch: {key}")
        expected_panel = "horizon" if category in horizon else "interaction_demand"
        if row["panel"] != expected_panel:
            fail(f"task-slice panel mismatch: {key}")
    for model in NINE_MODELS:
        if sum(integer(lookup[(model, category)]["task_count"], model) for category in horizon) != 840:
            fail(f"horizon slices do not sum to 840: {model}")
    hmatrix = np.array([[number(lookup[(m, c)]["strict_sr_pct"], f"{m}:{c}") for c in horizon] for m in NINE_MODELS])
    imatrix = np.array([[number(lookup[(m, c)]["strict_sr_pct"], f"{m}:{c}") for c in interactions] for m in NINE_MODELS])
    fig, (left, right) = plt.subplots(
        1, 2, figsize=(7.2, 3.25), gridspec_kw={"width_ratios": [0.80, 1.30], "wspace": 0.18}
    )
    image = heatmap(
        left,
        hmatrix,
        [SHORT_NAMES[m] for m in NINE_MODELS],
        ["Short\nn=472", "Medium\nn=237", "Long\nn=131"],
        vmin=0,
        vmax=50,
        annotate=True,
    )
    left.set_title("(a) Horizon", loc="left", weight="bold", pad=6)
    heatmap(
        right,
        imatrix,
        ["" for _ in NINE_MODELS],
        ["Navigation\nn=668", "Text/form\nn=226", "State mod.\nn=139", "Drag\nn=52", "Press-key\nn=82"],
        vmin=0,
        vmax=50,
        annotate=True,
    )
    right.set_yticks([])
    right.set_title("(b) Interaction demand (overlapping)", loc="left", weight="bold", pad=6)
    color_axis = fig.add_axes([0.935, 0.14, 0.014, 0.70])
    bar = fig.colorbar(image, cax=color_axis)
    bar.set_label("Strict success rate (%)")
    fig.subplots_adjust(left=0.12, right=0.90, bottom=0.08, top=0.90)
    save(fig, "task_slice_heatmaps")


def build_applications() -> None:
    rows = read_rows(
        "applications",
        {"sort_order", "app_id", "app_mean_sr_pct", "model_id", "model", "successes", "task_count", "strict_sr_pct"},
    )
    if len(rows) != 378 or len({row["app_id"] for row in rows}) != 42:
        fail("application data must contain 42 apps x 9 models")
    if {row["model_id"] for row in rows} != set(NINE_MODELS):
        fail("application model set mismatch")
    if Counter(row["model_id"] for row in rows) != Counter({model: 42 for model in NINE_MODELS}):
        fail("application rows per model mismatch")
    lookup: dict[tuple[str, str], dict[str, str]] = {}
    for row in rows:
        key = (row["app_id"], row["model_id"])
        if key in lookup:
            fail(f"duplicate application row: {key}")
        lookup[key] = row
        successes = integer(row["successes"], str(key))
        task_count = integer(row["task_count"], str(key))
        sr = number(row["strict_sr_pct"], str(key))
        if task_count != 20 or successes > task_count or not math.isclose(sr, 100 * successes / task_count, abs_tol=5e-7):
            fail(f"application count/rate mismatch: {key}")
    for model in NINE_MODELS:
        if sum(integer(row["successes"], model) for row in rows if row["model_id"] == model) != SUCCESS_TOTALS[model]:
            fail(f"application successes do not match frozen total: {model}")
    apps = sorted({row["app_id"] for row in rows}, key=lambda app: integer(lookup[(app, NINE_MODELS[0])]["sort_order"], app))
    if [integer(lookup[(app, NINE_MODELS[0])]["sort_order"], app) for app in apps] != list(range(1, 43)):
        fail("application sort order is not 1..42")
    matrix = np.array([[number(lookup[(app, model)]["strict_sr_pct"], f"{app}:{model}") for model in NINE_MODELS] for app in apps])
    fig, ax = plt.subplots(figsize=(7.2, 6.0))
    image = heatmap(
        ax,
        matrix,
        apps,
        [SHORT_NAMES[m] for m in NINE_MODELS],
        vmin=0,
        vmax=100,
        annotate=False,
    )
    ax.xaxis.tick_top()
    ax.tick_params(axis="x", labelrotation=32, pad=2)
    for label in ax.get_xticklabels():
        label.set_ha("left")
        label.set_rotation_mode("anchor")
        label.set_fontsize(7.3)
    for label in ax.get_yticklabels():
        label.set_fontsize(7.0)
    bar = fig.colorbar(image, ax=ax, fraction=0.025, pad=0.02)
    bar.set_label("Strict success rate (%)")
    fig.subplots_adjust(left=0.20, right=0.94, bottom=0.015, top=0.91)
    save(fig, "app_model_sr_heatmap")


def build_fine_grained() -> None:
    rows = read_rows(
        "fine_grained",
        {
            "model_id", "display_name", "group", "metric", "raw_metric_name", "numerator", "denominator",
            "action_count", "raw_estimate", "display_estimate", "display_unit", "transformation",
            "availability_status",
        },
    )
    metric_order = ["Click", "New CP/10", "Prefix gain/10", "Retry avoid.", "Cycle avoid.", "CP reattempt avoid.", "Full prefix", "Prefix->success", "Finish precision"]
    aliases = {"Prefix→success": "Prefix->success", "Prefixâ†’success": "Prefix->success"}
    for row in rows:
        row["_metric"] = aliases.get(row["metric"], row["metric"])
    if len(rows) != 54 or {row["model_id"] for row in rows} != set(SIX_MODELS):
        fail("fine-grained matrix must contain 6 systems x 9 metrics")
    if Counter(row["model_id"] for row in rows) != Counter({model: 9 for model in SIX_MODELS}):
        fail("fine-grained rows per model mismatch")
    if {row["_metric"] for row in rows} != set(metric_order):
        fail(f"fine-grained metric set mismatch: {sorted({row['_metric'] for row in rows})}")
    lookup: dict[tuple[str, str], dict[str, str]] = {}
    for row in rows:
        key = (row["model_id"], row["_metric"])
        if key in lookup:
            fail(f"duplicate fine-grained row: {key}")
        lookup[key] = row
        if row["availability_status"] != "AVAILABLE":
            fail(f"fine-grained row unavailable: {key}")
        raw = number(row["raw_estimate"], f"{key}.raw")
        shown = number(row["display_estimate"], f"{key}.display")
        if row["display_unit"] == "percent":
            if not (0 <= raw <= 1 and 0 <= shown <= 1):
                fail(f"fine-grained percentage outside [0,1]: {key}")
        if row["transformation"] == "1 - observed raw rate" and not math.isclose(shown, 1 - raw, abs_tol=5e-10):
            fail(f"fine-grained avoidance transformation mismatch: {key}")
    values = np.array([[number(lookup[(model, metric)]["display_estimate"], f"{model}:{metric}") for metric in metric_order] for model in SIX_MODELS])
    low = values.min(axis=0)
    high = values.max(axis=0)
    normalized = np.divide(values - low, high - low, out=np.full_like(values, 0.5), where=high > low)
    fig, ax = plt.subplots(figsize=(7.2, 3.2))
    ax.imshow(normalized, cmap="Blues", vmin=0, vmax=1, aspect="auto")
    for row_index, model in enumerate(SIX_MODELS):
        for column_index, metric in enumerate(metric_order):
            source_row = lookup[(model, metric)]
            value = values[row_index, column_index]
            text = f"{100 * value:.1f}" if source_row["display_unit"] == "percent" else f"{value:.2f}"
            ax.text(column_index, row_index, text, ha="center", va="center", fontsize=8.0, color="#10253F")
    column_labels = ["Click", "New\nCP/10", "Prefix\ngain/10", "Retry\navoid.", "Cycle\navoid.", "CP reattempt\navoid.", "Full\nprefix", "Prefix->\nsuccess", "Finish\nprecision"]
    ax.set_xticks(range(9), column_labels, fontsize=7.2)
    ax.xaxis.tick_top()
    ax.set_yticks(range(6), [SHORT_NAMES[m] for m in SIX_MODELS], fontsize=8.2)
    ax.tick_params(length=0, pad=4)
    for boundary in [2.5, 5.5]:
        ax.axvline(boundary, color="#40566D", linewidth=1.0)
    ax.set_xticks(np.arange(-0.5, 9, 1), minor=True)
    ax.set_yticks(np.arange(-0.5, 6, 1), minor=True)
    ax.grid(which="minor", color="white", linewidth=1)
    ax.tick_params(which="minor", bottom=False, left=False)
    for spine in ax.spines.values():
        spine.set_visible(False)
    fig.subplots_adjust(left=0.13, right=0.99, top=0.78, bottom=0.03)
    save(fig, "fine_grained_process_proxy_matrix")


def summary_lookup(rows: list[dict[str, str]], panels: set[str]) -> dict[tuple[str, str, str], dict[str, str]]:
    summary_rows = [row for row in rows if row["panel"] in panels]
    lookup: dict[tuple[str, str, str], dict[str, str]] = {}
    for row in summary_rows:
        key = (row["model_id"], row["panel"], row["category"])
        if key in lookup:
            fail(f"duplicate summary row: {key}")
        probability_summary(row, ":".join(key))
        lookup[key] = row
    return lookup


def dot_ci(ax: plt.Axes, lookup: dict[tuple[str, str, str], dict[str, str]], categories: list[str], panel: str, xlabel: str, small: int = 0) -> None:
    for model_index, model in enumerate(SIX_MODELS):
        for category_index, category in enumerate(categories):
            row = lookup[(model, panel, category)]
            _, denominator, estimate, low, high = probability_summary(row, f"{model}:{panel}:{category}")
            y = model_index + (category_index - (len(categories) - 1) / 2) * 0.17
            ax.errorbar(
                estimate,
                y,
                xerr=[[estimate - low], [high - estimate]],
                fmt="o",
                color=COLORS[category_index],
                markerfacecolor="none" if denominator < small else COLORS[category_index],
                markersize=4.5,
                capsize=2,
                linewidth=1.1,
                label=category if model_index == 0 else None,
            )
            if denominator < 1:
                fail("zero denominator reached dot plot")
    ax.set(yticks=range(6), yticklabels=[SHORT_NAMES[m] for m in SIX_MODELS], ylim=(5.6, -0.6), xlim=(0, 1), xlabel=xlabel)
    ax.xaxis.set_major_formatter(PercentFormatter(1))
    ax.grid(axis="x", color="#D8D8D8", linewidth=0.65)
    ax.spines[["top", "right", "left"]].set_visible(False)
    ax.tick_params(axis="y", length=0)


def build_target_correction() -> None:
    rows = read_rows(
        "target_correction",
        {
            "model_id", "task_key", "app_id", "analysis_unit_id", "panel", "condition", "category",
            "numerator", "denominator", "estimate", "ci_low", "ci_high", "eligibility_status", "availability_status",
        },
    )
    if {row["model_id"] for row in rows} != set(SIX_MODELS):
        fail("target-correction system set mismatch")
    units = [row for row in rows if row["panel"] == "unit"]
    if len(units) != 12941 or any(row["estimate"] != "NA" for row in units):
        fail("target-correction unit rows or explicit NA values changed")
    lookup = summary_lookup(rows, {"a", "b"})
    cats = ["Same-target retry", "Retarget click", "Action switch", "Wait/finish"]
    if set(lookup) != {(m, "a", c) for m in SIX_MODELS for c in cats} | {(m, "b", c) for m in SIX_MODELS for c in cats[:3]}:
        fail("target-correction summary grid mismatch")
    for model in SIX_MODELS:
        eligible = [row for row in units if row["model_id"] == model]
        if sum(integer(lookup[(model, "a", category)]["numerator"], f"{model}:a:{category}") for category in cats) != len(eligible):
            fail(f"target response counts do not partition eligible opportunities: {model}")
        for category in cats[:3]:
            category_n = sum(row["category"] == category for row in eligible)
            if integer(lookup[(model, "b", category)]["denominator"], f"{model}:b:{category}") != category_n:
                fail(f"target recovery denominator is not category-specific: {model}:{category}")
    fig, (left, right) = plt.subplots(1, 2, figsize=(7.2, 3.2), gridspec_kw={"width_ratios": [1.0, 1.15]})
    for model_index, model in enumerate(SIX_MODELS):
        offset = 0.0
        total = 0.0
        for category_index, category in enumerate(cats):
            row = lookup[(model, "a", category)]
            _, _, estimate, _, _ = probability_summary(row, f"{model}:a:{category}")
            left.barh(
                model_index,
                estimate,
                left=offset,
                color=COLORS[category_index],
                edgecolor="white",
                hatch=["", "//", "..", "xx"][category_index],
                label=category if model_index == 0 else None,
                height=0.62,
            )
            offset += estimate
            total += estimate
        if not math.isclose(total, 1.0, abs_tol=1e-6):
            fail(f"target response distribution does not sum to one: {model}")
    left.set(yticks=range(6), yticklabels=[SHORT_NAMES[m] for m in SIX_MODELS], xlim=(0, 1), xlabel="Response distribution")
    left.xaxis.set_major_formatter(PercentFormatter(1))
    left.invert_yaxis()
    left.set_title("(a) Response after task-neutral click", loc="left", weight="bold")
    left.spines[["top", "right", "left"]].set_visible(False)
    left.tick_params(axis="y", length=0)
    dot_ci(right, lookup, cats[:3], "b", "Recovery within 3 actions")
    right.set_yticklabels([])
    right.set_title("(b) Recovery conditional on response", loc="left", weight="bold")
    handles, labels = left.get_legend_handles_labels()
    fig.legend(handles, labels, ncol=4, loc="lower center", frameon=False, fontsize=7.2)
    fig.subplots_adjust(left=0.12, right=0.99, top=0.91, bottom=0.22, wspace=0.20)
    save(fig, "target_correction_after_neutral_clicks")


def build_ordered_progress() -> None:
    rows = read_rows(
        "ordered_progress",
        {
            "model_id", "task_key", "app_id", "analysis_unit_id", "panel", "condition", "category",
            "numerator", "denominator", "estimate", "ci_low", "ci_high", "eligibility_status", "availability_status",
        },
    )
    if {row["model_id"] for row in rows} != set(SIX_MODELS):
        fail("ordered-progress system set mismatch")
    units = [row for row in rows if row["panel"] == "unit"]
    if len(units) != 1886 or any(row["estimate"] != "NA" for row in units):
        fail("ordered-progress unit rows or explicit NA values changed")
    lookup = summary_lookup(rows, {"a", "b"})
    cats = ["continuation@1", "continuation@3", "continuation@5"]
    if set(lookup) != {(m, "a", c) for m in SIX_MODELS for c in cats} | {(m, "b", "reattempt") for m in SIX_MODELS}:
        fail("ordered-progress summary grid mismatch")
    fig, (left, right) = plt.subplots(1, 2, figsize=(7.2, 3.2), gridspec_kw={"width_ratios": [1.25, 0.9]})
    for model_index, model in enumerate(SIX_MODELS):
        values = [probability_summary(lookup[(model, "a", category)], f"{model}:a:{category}") for category in cats]
        estimates = [value[2] for value in values]
        if estimates != sorted(estimates):
            fail(f"continuation rates are not monotonic: {model}")
        left.errorbar(
            [1, 3, 5],
            estimates,
            yerr=[[value[2] - value[3] for value in values], [value[4] - value[2] for value in values]],
            color=COLORS[model_index],
            marker=MARKERS[model_index],
            label=SHORT_NAMES[model],
            capsize=2,
            markersize=4.2,
        )
    left.set(xticks=[1, 3, 5], ylim=(0, 1), xlabel="Subsequent executed actions", ylabel="Next-prefix continuation")
    left.yaxis.set_major_formatter(PercentFormatter(1))
    left.grid(axis="y", color="#D8D8D8", linewidth=0.65)
    left.set_title("(a) Continuation after nonterminal prefix gain", loc="left", weight="bold")
    for model_index, model in enumerate(SIX_MODELS):
        row = lookup[(model, "b", "reattempt")]
        _, _, estimate, low, high = probability_summary(row, f"{model}:b:reattempt")
        right.errorbar(
            estimate,
            model_index,
            xerr=[[estimate - low], [high - estimate]],
            fmt=MARKERS[model_index],
            color=COLORS[model_index],
            markerfacecolor=COLORS[model_index],
            markersize=4.5,
            capsize=2,
            linewidth=1.1,
        )
    right.set(yticks=range(6), yticklabels=[], ylim=(5.6, -0.6), xlim=(0, 1), xlabel="Reattempt before next prefix")
    right.xaxis.set_major_formatter(PercentFormatter(1))
    right.grid(axis="x", color="#D8D8D8", linewidth=0.65)
    right.spines[["top", "right", "left"]].set_visible(False)
    right.set_title("(b) Reattempt before continuation", loc="left", weight="bold")
    handles, labels = left.get_legend_handles_labels()
    fig.legend(handles, labels, ncol=3, loc="lower center", frameon=False, fontsize=7.2)
    fig.subplots_adjust(left=0.10, right=0.99, top=0.90, bottom=0.25, wspace=0.23)
    save(fig, "ordered_progress_continuation")


def build_finish_timing() -> None:
    rows = read_rows(
        "finish_timing",
        {
            "model_id", "task_key", "app_id", "analysis_unit_id", "panel", "condition", "category",
            "numerator", "denominator", "estimate", "ci_low", "ci_high", "eligibility_status", "availability_status",
        },
    )
    if {row["model_id"] for row in rows} != set(SIX_MODELS):
        fail("finish-timing system set mismatch")
    units = [row for row in rows if row["panel"] == "unit"]
    if len(units) != 1426 or any(row["estimate"] != "NA" for row in units):
        fail("finish-timing unit rows or explicit NA values changed")
    lookup = summary_lookup(rows, {"a", "b"})
    cats = ["No prefix", "Partial prefix", "Full prefix"]
    if set(lookup) != {(m, p, c) for m in SIX_MODELS for p in ("a", "b") for c in cats}:
        fail("finish-timing summary grid mismatch")
    for model in SIX_MODELS:
        eligible = [row for row in units if row["model_id"] == model]
        if sum(integer(lookup[(model, "a", category)]["numerator"], f"{model}:a:{category}") for category in cats) != len(eligible):
            fail(f"finish-state counts do not partition eligible first-finish cases: {model}")
        for category in cats:
            category_n = sum(row["category"] == category for row in eligible)
            if integer(lookup[(model, "b", category)]["denominator"], f"{model}:b:{category}") != category_n:
                fail(f"finish confirmation denominator is not category-specific: {model}:{category}")
    fig, (left, right) = plt.subplots(1, 2, figsize=(7.2, 3.2), gridspec_kw={"width_ratios": [1.0, 1.15]})
    for model_index, model in enumerate(SIX_MODELS):
        offset = 0.0
        total = 0.0
        for category_index, category in enumerate(cats):
            row = lookup[(model, "a", category)]
            _, _, estimate, _, _ = probability_summary(row, f"{model}:a:{category}")
            left.barh(
                model_index,
                estimate,
                left=offset,
                color=COLORS[category_index],
                edgecolor="white",
                hatch=["", "//", ".."][category_index],
                label=category if model_index == 0 else None,
                height=0.62,
            )
            offset += estimate
            total += estimate
        if not math.isclose(total, 1.0, abs_tol=1e-6):
            fail(f"finish-state distribution does not sum to one: {model}")
    left.set(yticks=range(6), yticklabels=[SHORT_NAMES[m] for m in SIX_MODELS], xlim=(0, 1), xlabel="Progress state at first finish")
    left.xaxis.set_major_formatter(PercentFormatter(1))
    left.invert_yaxis()
    left.set_title("(a) Ordered-prefix state at first finish", loc="left", weight="bold")
    left.spines[["top", "right", "left"]].set_visible(False)
    left.tick_params(axis="y", length=0)
    dot_ci(right, lookup, cats, "b", "Evaluator confirmation", small=20)
    right.set_yticklabels([])
    right.set_title("(b) Confirmation conditional on progress state", loc="left", weight="bold")
    handles, labels = left.get_legend_handles_labels()
    fig.legend(handles, labels, ncol=3, loc="lower center", frameon=False, fontsize=7.2)
    fig.subplots_adjust(left=0.12, right=0.99, top=0.91, bottom=0.22, wspace=0.20)
    save(fig, "finish_timing_by_progress_state")


def build_finish_calibration() -> None:
    rows = read_rows(
        "finish_calibration",
        {"model_id", "model", "metric", "display_metric", "numerator", "denominator", "estimate", "ci_low", "ci_high", "availability_status", "eligibility_rule"},
    )
    metrics = ["explicit_finish_attempt_rate", "finish_precision", "premature_finish_rate"]
    if len(rows) != 18 or {row["model_id"] for row in rows} != set(SIX_MODELS):
        fail("finish-calibration must contain 6 systems x 3 metrics")
    lookup = {(row["model_id"], row["metric"]): row for row in rows}
    if set(lookup) != {(m, metric) for m in SIX_MODELS for metric in metrics}:
        fail("finish-calibration grid mismatch")
    for key, row in lookup.items():
        if row["availability_status"] != "AVAILABLE":
            fail(f"finish-calibration unavailable: {key}")
        probability_summary({**row, "eligibility_status": "ELIGIBLE"}, ":".join(key))
    for model in SIX_MODELS:
        finish = lookup[(model, "finish_precision")]
        premature = lookup[(model, "premature_finish_rate")]
        if finish["denominator"] != premature["denominator"]:
            fail(f"finish denominators differ: {model}")
        if integer(finish["numerator"], model) + integer(premature["numerator"], model) != integer(finish["denominator"], model):
            fail(f"finish outcomes do not partition denominator: {model}")
    y = np.arange(6)
    fig, (left, right) = plt.subplots(1, 2, figsize=(7.2, 3.25), gridspec_kw={"width_ratios": [0.95, 1.25]})
    attempt = [probability_summary({**lookup[(m, "explicit_finish_attempt_rate")], "eligibility_status": "ELIGIBLE"}, m) for m in SIX_MODELS]
    for index, values in enumerate(attempt):
        estimate, low, high = values[2:]
        left.errorbar(
            100 * estimate,
            index,
            xerr=[[100 * (estimate - low)], [100 * (high - estimate)]],
            fmt=MARKERS[index],
            color=COLORS[index],
            markersize=5.1,
            capsize=2.2,
            linewidth=1.2,
        )
    left.set(yticks=y, yticklabels=[SHORT_NAMES[m] for m in SIX_MODELS])
    left.invert_yaxis()
    left.set_xlim(0, 60)
    left.set_xlabel("Executions with explicit finish (%)")
    left.set_title("(a) Finish-attempt frequency", loc="left", weight="bold")
    left.grid(axis="x", color="#D8D8D8", linewidth=0.65)
    left.spines[["top", "right", "left"]].set_visible(False)
    left.tick_params(axis="y", length=0)
    confirmed = np.array([100 * number(lookup[(m, "finish_precision")]["estimate"], m) for m in SIX_MODELS])
    premature = 100 - confirmed
    right.barh(y, confirmed, color="#3B7EA1", edgecolor="#2A2A2A", linewidth=0.45, height=0.62, label="Evaluator-confirmed")
    right.barh(y, premature, left=confirmed, color="#D9D9D9", edgecolor="#2A2A2A", linewidth=0.45, hatch="////", height=0.62, label="Premature")
    for index, model in enumerate(SIX_MODELS):
        right.text(101.5, index, f"n={lookup[(model, 'finish_precision')]['denominator']}", va="center", fontsize=7.3)
    right.set(yticks=y, yticklabels=[])
    right.invert_yaxis()
    right.set_xlim(0, 115)
    right.set_xlabel("Outcome conditional on finish attempt (%)")
    right.set_title("(b) Conditional finish outcomes", loc="left", weight="bold")
    right.grid(axis="x", color="#D8D8D8", linewidth=0.65)
    right.spines[["top", "right", "left"]].set_visible(False)
    right.legend(ncol=2, loc="lower center", bbox_to_anchor=(0.5, -0.31), frameon=False)
    fig.subplots_adjust(left=0.12, right=0.99, top=0.91, bottom=0.24, wspace=0.18)
    save(fig, "finish_calibration_six_systems")


def build_late_stage() -> None:
    rows = read_rows(
        "late_stage",
        {"model_id", "model", "metric", "display_metric", "numerator", "denominator", "estimate", "ci_low", "ci_high", "availability_status", "eligibility_rule"},
    )
    metric_order = [
        "completed_checkpoints_with_reattempt_rate",
        "tail_action_share_after_last_checkpoint",
        "full_prefix_terminal_conversion",
    ]
    if len(rows) != 18 or {row["model_id"] for row in rows} != set(SIX_MODELS):
        fail("late-stage data must contain 6 systems x 3 metrics")
    lookup = {(row["model_id"], row["metric"]): row for row in rows}
    if set(lookup) != {(m, metric) for m in SIX_MODELS for metric in metric_order}:
        fail("late-stage grid mismatch")
    for key, row in lookup.items():
        if row["availability_status"] != "AVAILABLE":
            fail(f"late-stage row unavailable: {key}")
        probability_summary({**row, "eligibility_status": "ELIGIBLE"}, ":".join(key))
    y = np.arange(6)
    fig, axes = plt.subplots(1, 3, figsize=(7.2, 3.15), sharey=True)
    for axis, metric in zip(axes, metric_order):
        group = [lookup[(model, metric)] for model in SIX_MODELS]
        for index, row in enumerate(group):
            _, _, estimate, low, high = probability_summary({**row, "eligibility_status": "ELIGIBLE"}, f"{SIX_MODELS[index]}:{metric}")
            axis.errorbar(
                100 * estimate,
                index,
                xerr=[[100 * (estimate - low)], [100 * (high - estimate)]],
                fmt=MARKERS[index],
                color=COLORS[index],
                markersize=5,
                capsize=2,
                linewidth=1.2,
            )
        title = group[0]["display_metric"].replace("Checkpoint reattempt", "Checkpoint\nreattempt").replace("Post-checkpoint action share", "Post-checkpoint\naction share").replace("Full-prefix conversion", "Full-prefix\nconversion")
        axis.set_title(title, weight="bold", pad=5)
        axis.set_xlim(0, 100)
        axis.set_xlabel("Estimate (%)")
        axis.grid(axis="x", color="#D8D8D8", linewidth=0.65)
        axis.spines[["top", "right", "left"]].set_visible(False)
        axis.tick_params(axis="y", length=0)
    axes[0].set_yticks(y, [SHORT_NAMES[m] for m in SIX_MODELS])
    axes[0].invert_yaxis()
    axes[1].tick_params(labelleft=False)
    axes[2].tick_params(labelleft=False)
    fig.subplots_adjust(left=0.12, right=0.99, bottom=0.15, top=0.87, wspace=0.23)
    save(fig, "late_stage_process_behavior")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--all", action="store_true", help="regenerate all supplementary outputs")
    parser.add_argument("--task-slices", action="store_true")
    parser.add_argument("--applications", action="store_true")
    parser.add_argument("--fine-grained", action="store_true")
    parser.add_argument("--conditional", action="store_true")
    parser.add_argument("--late-stage", action="store_true")
    args = parser.parse_args()
    if not any(vars(args).values()):
        parser.error("select --all or at least one output group")
    return args


def main() -> None:
    args = parse_args()
    if args.all or args.task_slices:
        build_task_slices()
    if args.all or args.applications:
        build_applications()
    if args.all or args.fine_grained:
        build_fine_grained()
    if args.all or args.conditional:
        build_target_correction()
        build_ordered_progress()
        build_finish_timing()
        build_finish_calibration()
    if args.all or args.late_stage:
        build_late_stage()
    print("PASS: regenerated selected supplementary outputs from packaged CSV records")


if __name__ == "__main__":
    main()
