"""Fail if index.html and es/index.html have drifted apart.

Compares, section by section, how many list items each page has and which external links they
point to. Text is allowed to differ (it's a translation); structure and URLs are not.

Run locally with: python3 .github/check-sync.py
"""
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent


def outline(page):
    html = (root / page).read_text(encoding="utf-8")
    sections = re.findall(r"<section\b.*?</section>", html, re.S)
    links = re.findall(r'href="(https?://[^"]+|mailto:[^"]+)"', html)
    return [s.count("<li") for s in sections], links


en_items, en_links = outline("index.html")
es_items, es_links = outline("es/index.html")
problems = []

if en_items != es_items:
    problems.append(f"List items per section differ: English {en_items}, Spanish {es_items}")
for url in sorted(set(en_links) ^ set(es_links)):
    where = "English" if url in en_links else "Spanish"
    problems.append(f"Only in {where}: {url}")

if problems:
    print("index.html and es/index.html are out of sync:")
    print("\n".join(f"  - {p}" for p in problems))
    sys.exit(1)
print(f"English and Spanish match: {sum(en_items)} list items in {len(en_items)} sections, {len(set(en_links))} links.")
