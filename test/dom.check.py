#!/usr/bin/env python3
"""Renders every view in headless Chrome and fails on raw or double-escaped HTML entities in the visible text.
Usage: python3 test/dom.check.py   (needs google-chrome)"""
import subprocess, re, html, os, sys
root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
base = "file://" + root + "/index.html"
views = ["#demo"] + ["#demo-%s-%d" % (t, i) for t in ("cv", "letter", "sheet") for i in range(0, 16)]
bad = 0
for v in views:
    out = subprocess.run(["google-chrome", "--headless=new", "--no-sandbox", "--disable-gpu", "--virtual-time-budget=3000", "--dump-dom", base + v],
                         capture_output=True, text=True).stdout
    out = re.sub(r"<(script|style)[\s\S]*?</\1>", "", out)
    out = re.sub(r"<textarea[^>]*>([\s\S]*?)</textarea>", lambda m: " " + m.group(1) + " ", out)
    text = html.unescape(re.sub(r"<[^>]+>", " ", out))
    m = re.search(r"&[a-zA-Z#0-9]+;", text)
    if m:
        bad += 1; print("FAIL", v, "entity shown:", m.group(0))
    if "undefined" in text or "[object" in text or "NaN" in text:
        bad += 1; print("FAIL", v, "undefined/NaN shown")
    if len(text.strip()) < 200:
        bad += 1; print("FAIL", v, "empty render")
print("dom check:", "FAILED %d" % bad if bad else "ok (%d views)" % len(views))
sys.exit(1 if bad else 0)
