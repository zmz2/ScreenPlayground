"""Re-typeset the vector artwork for Figures 4–6, in PDF print points."""

from pathlib import Path
import re

import pymupdf as fitz

SOURCE = Path(__file__).resolve().parent / "source"
ROOT = SOURCE.parents[2] / "artifacts" / "figures"
BODY = 9.10
SHIFT = -2.8  # move Fig 5b as a unit for the rightmost tick
W6, H6 = 238.5, 357.75
LEFT, RESULT = 3.0, 213.35
TOP, PITCH = 13.55, 38.35
NODES5 = [83.84, 108.32, 132.80, 157.28, 181.76]
NODES6 = [72, 93.4, 114.8, 136.2, 157.6, 181.2]

# Original glyph runs (including the precise TJ kerning arrays) are retained.
TEXT = re.compile(
    rb"q\n1 0 -0 1 ([\d.]+) ([\d.]+) cm\nBT\n(/F[12]) ([\d.]+) Tf\n0 0 Td\s*(\[.*?\]\s*TJ)\nET\nQ",
    re.S,
)
PATH = re.compile(rb"^((?:[\d.]+ )+)([mlc])$", re.M)
GROUP6 = re.compile(rb"q 0 0 288 432 re W n (.*?)\nQ", re.S)
DARKER = {
    "637183": "526476",
    "974a3e": "8b4035",  # Fig 4
    "657487": "4c6076",
    "aa584c": "99483d",
    "397b61": "296d53",
    "c28c56": "96561e",  # Fig 6 annotation
}


def label(span):
    return "".join(chr(ch[0]) for ch in span["chars"])


def color(span):
    old = bytes(round(v * 255) for v in span["color"]).hex()
    return " ".join(f"{b / 255:.7f}" for b in bytes.fromhex(DARKER.get(old, old)))


def figure4(i, text, x, y, mid):
    if i in (0, 4):
        return x, 11.6, 10, 0
    if i in (8, 14):
        return x, y + 0.15, 9.35, 0
    if i in (9, 15):
        return 190, y + 0.15, BODY, 1
    if 10 <= i <= 13 or 16 <= i <= 19:
        return mid, y + 0.12, 9.2 if "%" in text else BODY, 0.5
    if i in (25, 50):
        return (98.5 if i == 25 else 404), 176.2, 9.25, 0.5
    if 20 <= i <= 30:
        return mid, 165.55, BODY, 0.5
    if i in (31, 35, 39, 43):
        return x, y - 0.13, BODY, 0
    if i in (32, 36, 40, 44):
        return x, y + 0.5, BODY, 0
    return x, y + 0.2, BODY, 0


def figure5(i, text, x, y, mid):
    if i < 12:
        centers = [95.0, 126.2, 215.01, 244.71, 274.41, 304.11]
        baseline = 47.05 if i in (1, 3, 7) else 26.1 if i in (4, 8, 10) else 37.65
        return ([96.21, 125.91][i // 2] if i in (1, 3) else centers[i // 2]), baseline, BODY, 0.5
    if i < 18:
        return 76.32, 65.50 + (i - 12) * 21.36, BODY, 1
    if i < 66:
        row, col = divmod(i - 18, 8)
        return 96.21 + col * 29.7, 65.50 + row * 21.36, BODY, 0.5
    if i < 71:
        return 331.2 + SHIFT + (i - 66) * 41.4, 192.05, BODY, 0.5
    if i == 71:
        return 414 + SHIFT, 205.70, 9.25, 0.5
    if i in (72, 73):
        return x + (SHIFT if i == 73 else 0), y, 10, 0
    if i == 74:
        return 170.46, 26.1, BODY, 0.5
    if i in (75, 76):
        return (155.61, 185.31)[i - 75], 37.65, BODY, 0.5
    if i in (78, 79):
        return mid, y + 0.22, BODY, 0.5
    return x + (SHIFT if i >= 81 else 0), y + 0.22, BODY, 0


def row_top(row):
    return TOP + row * PITCH


def nodes(row):
    return NODES6 if row == 4 else NODES5


def figure6(i, text, x, y, mid):
    if i < 2:
        return (LEFT, RESULT)[i], 9.6, BODY, (0, 0.5)[i]
    if i >= 110:
        return [(LEFT, 331.9), (LEFT, 342.9), (72.0, 342.9), (172.5, 342.9), (LEFT, 353.9)][
            i - 110
        ] + (BODY, 0)
    row = int((y - 20) // 46)
    top = row_top(row)
    if text in ("FAILURE", "SUCCESS"):
        return RESULT, top + 22.9, 9.25, 0.5
    if text == "T1-T2-T3, twice":
        return 151.9, top + 9.3, BODY, 0.5
    if text == "Full":
        return NODES5[2], top + 9.3, BODY, 0.5
    if x < 8:
        return (LEFT, top + 9.3, 9.60, 0) if y - 46 * row < 35 else (LEFT, top + 22.9, BODY, 0)
    col = round((mid - 100) * (len(nodes(row)) - 1) / 112)
    center = nodes(row)[col]
    if ":" in text:
        return center, top + (35.1 if row == 4 else 34.6), BODY, 0.5
    return center, top + 22.9, (BODY if text == "CR" else 9.30), 0.5


def typeset(page, number, content):
    spans = page.get_texttrace()
    assert len(TEXT.findall(content)) == len(spans) == {4: 51, 5: 85, 6: 115}[number]
    records = iter(enumerate(spans))
    place = {4: figure4, 5: figure5, 6: figure6}[number]
    height = H6 if number == 6 else page.rect.height

    def replace(match):
        i, span = next(records)
        x, y = span["chars"][0][2]
        width = span["bbox"][2] - x
        assert (
            abs(x - float(match[1])) < 0.001 and abs(y - page.rect.height + float(match[2])) < 0.001
        )
        anchor, baseline, size, align = place(i, label(span), x, y, x + width / 2)
        glyphs = match[5]
        if number == 5 and i in (5, 9, 11, 75, 76):
            # The original arrow follows its label within a single PDF string.
            # Place it directly below its metric, keeping the original glyphs.
            width = span["chars"][-2][2][0] - x
            dx = (width * size / span["size"] - size / 2) / 2
            glyphs = glyphs.replace(
                b"\x00 !", b"\x00 ) ] TJ\n" + f"{dx:.6f} -9.40 Td\n".encode() + b"[ (!"
            )
        left = anchor - align * width * size / span["size"]
        header = f"q\n{color(span)} rg\n1 0 0 1 {left:.6f} {height - baseline:.6f} cm\nBT\n"
        if number == 6 and size == 9.60:
            header += "-0.11 Tc\n"  # keep the last title clear of the green Full label
        return (
            header.encode() + match[3] + f" {size:.2f} Tf\n0 0 Td\n".encode() + glyphs + b"\nET\nQ"
        )

    return TEXT.sub(replace, content)


def map_path(data, transform):
    def replace(match):
        values = list(map(float, match[1].split()))
        pairs = [transform(x, y) for x, y in zip(values[::2], values[1::2])]
        return " ".join(f"{x:.6f} {y:.6f}" for x, y in pairs).encode() + b" " + match[2]

    return PATH.sub(replace, data)


def grid4(data):
    # Open the 5-task gridline behind the three numeral "4" labels.
    line = b"357.916667 133 m\n357.916667 24.5 l"
    breaks = [(133, 101.1), (93.0, 65.3), (57.2, 43.3), (35.2, 24.5)]
    assert data.count(line) == 1
    return data.replace(
        line, b"\n".join(f"357.916667 {a} m\n357.916667 {b} l".encode() for a, b in breaks)
    )


def accent(data, source, target, operator):
    # Change only the exact source colour and operator, including its legend.
    triple = rb"\s+".join(re.escape(x.encode()) for x in source.split())
    rgb = " ".join(f"{b / 255:.7f}" for b in bytes.fromhex(target))
    updated, count = re.subn(triple + rb"\s+" + operator, rgb.encode() + b" " + operator, data)
    assert count
    return updated


def move_panel5(data):
    data = accent(data, "0.4509803922 0.6156862745 0.737254902", "688fb0", b"rg")
    data = accent(data, "0.7568627451 0.5411764706 0.3764705882", "b57d54", b"rg")
    # The rectangle at 331.2 is also the clip origin for markers and grid.
    data = data.replace(
        b"331.2 43.2 165.6 128.16 re", f"{331.2 + SHIFT} 43.2 165.6 128.16 re".encode()
    )

    def shift(match):
        return (
            map_path(match[0], lambda x, y: (x + SHIFT, y))
            if 325 < float(match[1].split()[0]) < 500
            else match[0]
        )

    return (
        PATH.sub(shift, data)
        + b"\nq /A2 gs 0.54 0.63 0.72 RG 0.48 w 142.4 194.1 m 198.52 194.1 l S Q\n"
    )


def shape6(index, data, rect):
    # Source paths within each group are shifted from the original frame
    # directly to their final printed coordinates, preserving their curves.
    cx, cy = (rect.x0 + rect.x1) / 2, (rect.y0 + rect.y1) / 2

    def ellipse(x, y, rx, ry):
        return lambda a, b: (
            x + (a - cx) * 2 * rx / rect.width,
            y + (b - cy) * 2 * ry / rect.height,
        )

    def line(x1, y1, x2, y2):
        return lambda a, b: (x1 if a == rect.x0 else x2, y1 if abs(b - rect.y0) < 0.001 else y2)

    if index in (1, 2):
        start = 0 if index == 1 else 3
        a, b = NODES6[start], NODES6[start + 2]
        move = ellipse((a + b) / 2, row_top(4) + 19.65, (b - a) / 2 + 7.95, 7.55)
    elif index in range(3, 11):
        row = index - 3
        y = row_top(row) + 19.65
        move = line(nodes(row)[0], y, nodes(row)[-1], y)
    elif index == 11:
        move = ellipse(65.0, 339.95, 3.35, 3.35)
    elif index in (12, 23) or 15 <= index <= 21:
        y = TOP if index == 12 else 322.1 if index == 23 else row_top(index - 14)
        move = line(LEFT, y, W6 - LEFT, y)
    elif index in (13, 14):
        start = 2 * (index - 13)
        move = line(NODES5[start] - 8.7, TOP + 36.35, NODES5[start + 1] + 8.7, TOP + 36.35)
    elif index == 22:
        move = line(NODES5[2], row_top(7) + 10.8, NODES5[2], row_top(7) + 13.1)
    elif index == 24:
        move = line(153.5, 340.5, 166.5, 340.5)
    elif 25 <= index <= 65:
        row = round((cy - 44) / 46)
        col = round((cx - 100) * (len(nodes(row)) - 1) / 112)
        move = ellipse(nodes(row)[col], row_top(row) + 19.65, 8.8 if index == 33 else 6.0, 6.0)
    else:
        assert index == 66

        def move(x, y):
            return (
                NODES5[2] + 7.25 + (x - 164.900464) * 0.735,
                row_top(1) + 19.65 + y - 90,
            )

    def to_page(x, y):
        a, b = move(x, 432 - y)
        return a, H6 - b

    data = map_path(data, to_page)
    return b"q " + data + b"\nQ"


def geometry6(page, data):
    drawings = page.get_drawings()
    assert len(drawings) == 68 and len(GROUP6.findall(data)) == 66
    groups = iter(range(1, 67))

    def replace(match):
        index = next(groups)
        return shape6(index, match[1], drawings[index]["rect"])

    data = data.replace(b"288 0 l\n288 432 l\n0 432 l", f"{W6} 0 l\n{W6} {H6} l\n0 {H6} l".encode())
    data = accent(data, "0.7137254902 0.7607843137 0.8078431373", "91a2b3", b"RG")
    data = accent(data, "0.7607843137 0.5490196078 0.337254902", "b27943", b"RG")
    return GROUP6.sub(replace, data)


def build(number):
    ROOT.mkdir(parents=True, exist_ok=True)
    name = f"Fig{number}.pdf"
    with fitz.open(SOURCE / name) as doc:
        page = doc[0]
        content = typeset(page, number, page.read_contents())
        if number == 4:
            content = grid4(content)
        if number == 5:
            content = move_panel5(content)
        if number == 6:
            content = geometry6(page, content)
            page.set_mediabox(fitz.Rect(0, 0, W6, H6))
        (stream,) = page.get_contents()
        doc.update_stream(stream, content)
        doc.save(ROOT / name, deflate=True, garbage=4, no_new_id=True)


if __name__ == "__main__":
    for n in (4, 5, 6):
        build(n)
