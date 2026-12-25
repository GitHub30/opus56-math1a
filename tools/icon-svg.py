#!/usr/bin/env python3
"""アイコン（assets/icons/icon.svg）を作る。文字は輪郭にして埋め込むので、どの環境でも同じ形になる。

使い方: python3 tools/icon-svg.py node_modules/@expo-google-fonts/biz-udpgothic
"""
import pathlib
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
font = TTFont(pathlib.Path(sys.argv[1]) / "700Bold/BIZUDPGothic_700Bold.ttf")
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()


def text(s, cx, base, cap):
    """文字列 s を、中央 cx・下端 base・大文字の高さ cap で輪郭にする"""
    k = cap / font["glyf"][cmap[ord("I")]].yMax
    x = cx - sum(glyphs[cmap[ord(c)]].width for c in s) * k / 2
    d = ""
    for c in s:
        g = glyphs[cmap[ord(c)]]
        pen = SVGPathPen(glyphs, lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
        g.draw(TransformPen(pen, (k, 0, 0, -k, x, base)))
        d += pen.getCommands()
        x += g.width * k
    return d


BLUE = "#0062ae"
body = (
    f'<path fill="#fff" d="{text("IA", 32, 34.5, 23)}"/>'
    f'<path fill="#fff" d="M0 42.5h64v8H0z"/>'
    f'<path fill="{BLUE}" stroke="#fff" stroke-width="3.6" d="M25.3 39.8h13.4v13.4H25.3z"/>'
)
svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{}</svg>\n'
out = ROOT / "assets" / "icons"
out.mkdir(parents=True, exist_ok=True)
(out / "icon.svg").write_text(
    svg.format(f'<clipPath id="r"><rect width="64" height="64" rx="12"/></clipPath><g clip-path="url(#r)"><path fill="{BLUE}" d="M0 0h64v64H0z"/>{body}</g>'),
    encoding="utf-8",
)
(out / "icon-full.svg").write_text(svg.format(f'<path fill="{BLUE}" d="M0 0h64v64H0z"/>{body}'), encoding="utf-8")
