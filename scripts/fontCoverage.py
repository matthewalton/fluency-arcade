"""
Regenerates the words-font data in src/fonts/ from the fonts' sources
(ADR 0003): the fill font file, Nunito ExtraBold subset to Google's latin and
latin-ext ranges minus what Jua draws; coverage.json, each font's codepoints,
which `pnpm check:packs` reads; and the fill face's unicode-range in fill.ts.
Run it after changing a pack's words font or the fill:

    uvx --from 'fonttools[woff]' python -I scripts/fontCoverage.py

Python because fontTools is the standard subsetter and no font library is
installed in the app; uvx runs it without adding a dependency.
"""

import json
import re
import subprocess
import tempfile
import urllib.request
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "src" / "fonts"
SOURCES = "https://github.com/google/fonts/raw/main/ofl"
# Each pack words font by family, as meta.json names it.
WORDS = {"Jua": f"{SOURCES}/jua/Jua-Regular.ttf"}
FILL = f"{SOURCES}/nunito/Nunito%5Bwght%5D.ttf"
FILL_WEIGHT = 800
# Google Fonts' latin and latin-ext subsets, from its css2 stylesheet.
LATIN = "0000-00FF 0131 0152-0153 02BB-02BC 02C6 02DA 02DC 0304 0308 0329 2000-206F 20AC 2122 2191 2193 2212 2215 FEFF FFFD"
LATIN_EXT = "0100-02BA 02BD-02C5 02C7-02CC 02CE-02D7 02DD-02FF 0304 0308 0329 1D00-1DBF 1E00-1E9F 1EF2-1EFF 2020 20A0-20AB 20AD-20C4 2113 2C60-2C7F A720-A7FF"


def codepoints(spec):
    out = set()
    for part in spec.split():
        start, _, end = part.partition("-")
        out.update(range(int(start, 16), int(end or start, 16) + 1))
    return out


def ranges(cps):
    cps, out, i = sorted(cps), [], 0
    while i < len(cps):
        j = i
        while j + 1 < len(cps) and cps[j + 1] == cps[j] + 1:
            j += 1
        out.append(f"{cps[i]:04X}" if i == j else f"{cps[i]:04X}-{cps[j]:04X}")
        i = j + 1
    return out


def download(url, folder):
    path = Path(folder) / url.rsplit("/", 1)[-1]
    urllib.request.urlretrieve(url, path)
    return TTFont(path)


with tempfile.TemporaryDirectory() as tmp:
    words = {family: set(download(url, tmp).getBestCmap()) for family, url in WORDS.items()}
    fill = instantiateVariableFont(download(FILL, tmp), {"wght": FILL_WEIGHT})

drawn = set().union(*words.values())
# Control characters and spaces draw nothing.
wanted = {
    c
    for c in (codepoints(LATIN) | codepoints(LATIN_EXT)) - drawn
    if c > 0x20 and not 0x7F <= c <= 0xA0
}
options = subset.Options()
options.flavor = "woff2"
options.layout_features = ["*"]
options.name_IDs = ["*"]
options.notdef_outline = True
subsetter = subset.Subsetter(options)
subsetter.populate(unicodes=wanted & set(fill.getBestCmap()))
subsetter.subset(fill)
fill.flavor = "woff2"
fill.save(FONTS / "Nunito-ExtraBold-fill.woff2")

fill_ranges = ranges(TTFont(FONTS / "Nunito-ExtraBold-fill.woff2").getBestCmap())
coverage = {"fill": fill_ranges, "words": {f: ranges(c) for f, c in words.items()}}
(FONTS / "coverage.json").write_text(json.dumps(coverage) + "\n")

fill_ts = FONTS / "fill.ts"
css = ", ".join(f"U+{r}" for r in fill_ranges)
fill_ts.write_text(
    re.sub(
        r'(prop: "unicode-range",\s*value:\s*)"[^"]*"',
        lambda m: f'{m.group(1)}"{css}"',
        fill_ts.read_text(),
    )
)

subprocess.run(
    ["pnpm", "exec", "prettier", "--write", "src/fonts/coverage.json", "src/fonts/fill.ts"],
    cwd=ROOT,
    check=True,
    stdout=subprocess.DEVNULL,
)
print(f"Fill: {len(fill_ranges)} ranges; words fonts: {', '.join(words)}")
