"""Check final text, artwork, and original audit tables. Run after build.py."""

import csv
from functools import lru_cache
from math import isclose
import re
import pymupdf as fitz
from build import ROOT, SOURCE, SHIFT, label

# IDs and row order in the audit CSVs.
SYSTEMS = {
    "qwen3vl4b": "Qwen3-VL-4B",
    "qwen3vl8b": "Qwen3-VL-8B",
    "qwen3vl_flash": "Qwen3-VL-Flash",
    "ui_tars_1_5_7b": "UI-TARS-1.5-7B",
    "qwen37_plus": "Qwen3.7-Plus",
    "kimi_k2_5": "Kimi K2.5",
}


def rows(name):
    with (ROOT.parent / "paper" / f"figure{name}.csv").open(encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def close(a, b):
    assert isclose(a, b, abs_tol=0.0001), (a, b)


def check4(text, shapes):
    for j, rec in enumerate(rows("4a")[:2]):
        n, s, f = (int(rec[key]) for key in ("N", "Successes", "Failures"))
        assert s + f == n
        start = 8 + j * 6
        assert text[start : start + 6] == [
            rec["Population"],
            f"n = {n:,}",
            f"{s / n:.1%}",
            f"{s:,}",
            f"{f / n:.1%}",
            f"{f:,}",
        ]
        for k, count in enumerate([s, f]):
            close(shapes[6 + 2 * j + k]["rect"].width, 183 * count / n)
    bars = iter(shapes[24:33])
    outcomes = rows("4b")
    totals = [0, 0]
    for col, key in enumerate("ABCDE"):
        for group, rec in enumerate(outcomes):
            count = int(rec[key])
            totals[group] += count
            assert text[[33, 37, 41, 45, 48][col] + group] == str(count)
            if count:
                bar = next(bars)
                close(bar["rect"].width, count * 158 / 24)
                close(bar["rect"].y0, 49.9 + col * 22 + 8.2 * group)
                assert bar["fill"] == shapes[group + 3]["fill"]
    assert totals == [55, 22] and text[5].startswith(f"{sum(totals)} ")
    assert text[6:8] == [
        f"{model}-only success (n = {count})"
        for model, count in zip(("8B", "4B"), totals)
    ]


def check5(text, shapes):
    assert text[12:18] == list(SYSTEMS.values())
    matrix, points = rows("5a"), rows("5b")
    assert len(matrix) == 48 and len(points) == 24
    for i, r in enumerate(matrix):
        assert SYSTEMS[r["System ID"]] == text[12 + i // 8]
        assert (
            text[18 + i]
            == r["Display"]
            == f"{int(r['Numerator incl. multiplier']) / int(r['Denominator']):.2f}"
        )
    plot = shapes[50]["rect"]
    for i, rec in enumerate(points):
        row, col = divmod(i, 4)
        assert SYSTEMS[rec["System ID"]] == text[12 + row]
        symbol = shapes[65 + 6 * col + row]
        assert symbol["fill"] == shapes[[346, 348, 347, 349][col]]["fill"]
        rect = symbol["rect"]
        value = (rect.x0 + rect.x1 - 2 * plot.x0) / (2 * plot.width)
        close(value, int(rec["Numerator"]) / int(rec["Denominator"]))
        close(value * 100, float(rec["Percent"]))
        assert plot.y0 + row * 21.36 < rect.y0 < rect.y1 < plot.y0 + (row + 1) * 21.36


def check6(text, shapes):
    data = rows("6_cases")
    assert len(data) == 8
    run = iter(text[2:110])
    marks = iter(shapes[25:66])
    for row, rec in enumerate(data):
        _title, app, outcome = next(run), next(run), next(run)
        assert rec["Task key"].split(":")[0].replace("-", "") == app.lower().replace(
            " ", ""
        ).replace("-", "")
        assert outcome == ("SUCCESS" if rec["Run success"] == "true" else "FAILURE")
        if row == 4:
            assert next(run) == "T1-T2-T3, twice"
        for step, action, marker in zip(
            rec["Displayed steps"].split(),
            rec["Displayed actions"].split(),
            rec["Action markers"].split(),
            strict=True,
        ):
            event, tag = next(run), next(run)
            mark = next(marks)
            assert event == marker
            assert (mark["rect"].width > 13) == (event == "CR")
            assert tag == step + ":" + {"click": "clk", "input_text": "type"}[action]
        if row == 7:
            assert next(run) == "Full"
    assert not list(run) and not list(marks)


@lru_cache(maxsize=None)
def lum(rgb):
    def linear(v):
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    return sum(linear(c / 255) * w for c, w in zip(rgb, (0.2126, 0.7152, 0.0722)))


def contrast(page, spans):
    """Compare every glyph's ink to the artwork behind it at 360 dpi, in memory."""
    runs = re.compile(rb"q\n[\d. ]+ rg\n1 0 0 1 [\d.]+ [\d.]+ cm\nBT\n.*?\nET\nQ", re.S)
    content = page.read_contents()
    (index,) = page.get_contents()
    samples = []
    with (
        fitz.open(stream=page.parent.tobytes(), filetype="pdf") as graphics,
        fitz.open(stream=page.parent.tobytes(), filetype="pdf") as ink,
    ):
        bg = graphics[0]
        fg = ink[0]
        graphics.update_stream(index, runs.sub(b"", content))
        assert not bg.get_texttrace()
        for s, run in zip(spans, runs.findall(content), strict=True):
            ink.update_stream(index, run)
            opts = dict(
                clip=fitz.Rect(s["bbox"]) + (-1, -1, 1, 1), matrix=fitz.Matrix(5, 5)
            )
            mask = fg.get_pixmap(**opts, colorspace=fitz.csGRAY, alpha=True).samples[
                1::2
            ]
            rgb = bg.get_pixmap(**opts).samples
            colors = {rgb[k * 3 : k * 3 + 3] for k, a in enumerate(mask) if a > 100}
            assert len(colors) == 1, (label(s), colors)
            fg_lum = lum(bytes(round(c * 255) for c in s["color"]))
            samples.append((lum(colors.pop()) + 0.05) / (fg_lum + 0.05))
    assert min(samples) > 4.5
    return min(samples)


def verify(number):
    filename = f"Fig{number}.pdf"
    with fitz.open(SOURCE / filename) as src, fitz.open(ROOT / filename) as dst:
        original, final = src[0], dst[0]
        src_runs, dst_runs = original.get_texttrace(), final.get_texttrace()
        src_shapes, dst_shapes = original.get_drawings(), final.get_drawings()

        def glyphs(spans):
            return [(s["font"], [(c[0], c[1]) for c in s["chars"]]) for s in spans]

        assert glyphs(src_runs) == glyphs(dst_runs)
        if number == 5:
            rule = dst_shapes[-1]
            assert rule["type"] == "s" and rule["stroke_opacity"] == 1
            cells = dst_shapes[2:10]
            assert (
                cells[2]["rect"].x0
                < rule["rect"].x0
                < rule["rect"].x1
                < cells[3]["rect"].x1
            )
            for span_id, cell in zip((1, 3, 75, 76, 5, 7, 9, 11), cells):
                code, _, origin, rect = dst_runs[span_id]["chars"][-1]
                assert code in (8593, 8595)
                close(origin[1], 47.05)
                close((rect[0] + rect[2]) / 2, (cell["rect"].x0 + cell["rect"].x1) / 2)
        assert (
            len(src_shapes) + (number == 5) == len(dst_shapes)
            and not final.get_images()
        )
        width = {4: 504, 5: 504, 6: 238.5}[number]
        close(final.rect.width, width)
        close(final.rect.height, width * original.rect.height / original.rect.width)
        sizes = [s["size"] * width / final.rect.width for s in dst_runs]
        assert min(sizes) >= 9
        boxes = [fitz.Rect(s["bbox"]) for s in dst_runs]
        for j, b in enumerate(boxes):
            assert final.rect.contains(b)
            assert all(not b.intersects(t) for t in boxes[:j])
        for i, (old, new) in enumerate(zip(src_shapes, dst_shapes)):
            assert old["type"] == new["type"]
            if number == 6:
                assert [item[0] for item in old["items"]] == [
                    item[0] for item in new["items"]
                ]
            else:
                shift = SHIFT if number == 5 and old["rect"].x0 > 325 else 0
                for a, b in zip(old["rect"] + (shift, 0, shift, 0), new["rect"]):
                    close(a, b)
        {4: check4, 5: check5, 6: check6}[number](
            list(map(label, dst_runs)), dst_shapes
        )
        ratio = contrast(final, dst_runs)
        print(
            f"{filename}   {width:g} x {final.rect.height:g} pt   {min(sizes):.2f}–{max(sizes):.2f} pt   "
            f"{len(dst_runs)} text runs, {len(dst_shapes)} paths, min text contrast {ratio:.2f} to 1"
        )


if __name__ == "__main__":
    for i in (4, 5, 6):
        verify(i)
