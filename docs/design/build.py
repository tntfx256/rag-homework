#!/usr/bin/python3 -I
"""Folds src/ into index.dc.html, one file that opens anywhere: a double-click, Safari, or a preview pane that can't load side files.

Edit src/, then run: python3 -I docs/design/build.py
"""
import os
import re

here = os.path.dirname(os.path.abspath(__file__))


def read(name):
    with open(os.path.join(here, "src", name), encoding="utf-8") as f:
        return f.read().rstrip("\n")


def fold(match):
    text = read(match.group(1))
    if "</script" in text.lower():
        raise SystemExit(f"{match.group(1)}: </script would end the block early")
    return text


page = re.sub(r"/\*BUILD:([\w.]+)\*/", fold, read("index.html"))
with open(os.path.join(here, "index.dc.html"), "w", encoding="utf-8") as f:
    f.write(page + "\n")
print(f"index.dc.html: {len(page.encode()):,} bytes")
