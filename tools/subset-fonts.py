#!/usr/bin/env python3
"""アプリで使っている文字だけを含む BIZ UDPGothic の woff2 を作る。

準備:  pip install fonttools brotli
       npm install --no-save @expo-google-fonts/biz-udpgothic
使い方: python3 tools/subset-fonts.py node_modules/@expo-google-fonts/biz-udpgothic
"""
import pathlib
import sys

from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = pathlib.Path(sys.argv[1])
OUT = ROOT / "assets" / "fonts"

targets = [ROOT / "index.html", ROOT / "manifest.webmanifest", *sorted((ROOT / "js").rglob("*.js"))]
chars = set()
for p in targets:
    if p.exists():
        chars |= set(p.read_text(encoding="utf-8"))
# 数字・英字・記号・かなは今後の文言変更に備えて常に入れる
chars |= {chr(c) for c in range(0x20, 0x7F)}
chars |= {chr(c) for c in range(0x3041, 0x30FF)}
chars |= set("、。，．・：；？！「」『』（）【】〔〕…―〜～→←↑↓⇒⇔○×△□●▲▼◎✓％＋－＝≦≧≠±√∞°′″①②③④⑤⑥⑦⑧⑨⑩０１２３４５６７８９")
chars = {c for c in chars if ord(c) >= 0x20}

OUT.mkdir(parents=True, exist_ok=True)
covered = None
for weight, src in (("Regular", "400Regular/BIZUDPGothic_400Regular.ttf"), ("Bold", "700Bold/BIZUDPGothic_700Bold.ttf")):
    opt = subset.Options()
    opt.flavor = "woff2"
    opt.layout_features = ["kern", "palt", "vert", "vrt2", "locl", "ccmp"]
    opt.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    font = subset.load_font(str(SRC / src), opt)
    cmap = set(font.getBestCmap())
    s = subset.Subsetter(opt)
    s.populate(unicodes=[ord(c) for c in chars])
    s.subset(font)
    dst = OUT / f"BIZUDPGothic-{weight}.woff2"
    subset.save_font(font, str(dst), opt)
    covered = {c for c in chars if ord(c) in cmap}
    print(f"{dst.relative_to(ROOT)}: {dst.stat().st_size / 1024:.0f} KB, {len(covered)} 文字")

(OUT / "chars.txt").write_text("".join(sorted(covered)), encoding="utf-8")
missing = sorted(c for c in chars - covered if ord(c) > 0x7F)
if missing:
    print("フォントに無い文字:", "".join(missing))
