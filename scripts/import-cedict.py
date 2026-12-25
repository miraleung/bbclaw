"""Build the local Mandarin word index from an upstream CC-CEDICT .gz file."""
import gzip
import json
import re
import sys
from pathlib import Path
from unicodedata import normalize

def tone(syllable):
    syllable = syllable.replace("u:", "ü").replace("U:", "Ü")
    match = re.fullmatch(r"(.+)([1-5])", syllable)
    if not match:
        return syllable
    body, number = match.groups()
    if number == "5":
        return body
    lower = body.lower()
    for vowel in ("a", "e", "ou"):
        if vowel in lower:
            index = lower.index(vowel)
            break
    else:
        index = next((i for i in reversed(range(len(body))) if lower[i] in "iouümn"), None)
        if index is None:
            return syllable
    accent = "̄́̌̀"[int(number)-1]
    return normalize("NFC", body[:index+1] + accent + body[index+1:])

rows = []
with gzip.open(sys.argv[1], "rt", encoding="utf-8-sig") as source:
    for line in source:
        if not line.strip() or line.startswith("#"):
            continue
        traditional, simplified, pinyin, meanings = re.fullmatch(r"(\S+) (\S+) \[(.*?)\] /(.*)/", line.strip()).groups()
        rows.append([simplified, traditional, " ".join(map(tone,pinyin.split())), meanings.replace("/", " · ")])
Path("assets/mandarin/words.json").write_text(json.dumps(rows,ensure_ascii=False,separators=(",",":")), encoding="utf-8")
print(len(rows))
