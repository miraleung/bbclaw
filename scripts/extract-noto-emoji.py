#!/usr/bin/env python3
"""Extract authentic Google Noto Color Emoji SVGs from noto-color-emoji.woff2.

Reads the WOFF2 Brotli stream, parses cmap (fmt 12), GSUB (LookupType 4 ligatures),
hhea/hmtx, and the OpenType `SVG ` table (handling gzipped SVG documents).
For any audited emoji missing from the bundled WOFF2, falls back to downloading
the official Apache-2.0 SVG from googlefonts/noto-emoji.
"""

from __future__ import annotations

import brotli
import gzip
import json
import os
import re
import struct
import subprocess
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WOFF2_PATH = ROOT / "assets" / "vendor" / "emoji" / "noto-color-emoji.woff2"
OUT_DIR = ROOT / "assets" / "emoji"

KNOWN_WOFF2_TAGS = [
    "cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post",
    "cvt ", "fpgm", "glyf", "loca", "prep", "CFF ", "VORG", "EBDT",
    "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea",
    "vmtx", "BASE", "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH",
    "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt", "avar",
    "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar",
    "gvar", "hsty", "just", "lcar", "mort", "morx", "opbd", "prop",
    "trak", "Zapf", "Silf", "Glat", "Gloc", "Feat", "Sill",
]

SVG_NS = "http://www.w3.org/2000/svg"
XLINK_NS = "http://www.w3.org/1999/xlink"

ET.register_namespace("", SVG_NS)
ET.register_namespace("xlink", XLINK_NS)


def read_uint_base128(buf: bytes, pos: int) -> tuple[int, int]:
    acc = 0
    for _ in range(5):
        b = buf[pos]
        pos += 1
        acc = (acc << 7) | (b & 0x7F)
        if not (b & 0x80):
            return acc, pos
    raise ValueError("Invalid UIntBase128 in WOFF2 header")


def parse_woff2_tables(woff2_bytes: bytes) -> dict[str, bytes]:
    if woff2_bytes[:4] != b"wOF2":
        raise ValueError("Not a valid WOFF2 file")
    (
        _sig, _flavor, _length, num_tables, _reserved,
        _total_sfnt, total_compressed, *_rest,
    ) = struct.unpack(">IIIHHIIHHIIIII", woff2_bytes[:48])
    pos = 48
    table_meta = []
    cur = 0
    for _ in range(num_tables):
        flags = woff2_bytes[pos]
        pos += 1
        tag_idx = flags & 0x3F
        if tag_idx == 63:
            tag = woff2_bytes[pos:pos + 4].decode("latin1")
            pos += 4
        else:
            tag = KNOWN_WOFF2_TAGS[tag_idx]
        orig_len, pos = read_uint_base128(woff2_bytes, pos)
        transform = (flags >> 6) & 3
        has_tlen = (transform != 3) if tag in ("glyf", "loca") else (transform != 0)
        if has_tlen:
            trans_len, pos = read_uint_base128(woff2_bytes, pos)
        else:
            trans_len = orig_len
        table_meta.append((tag, cur, trans_len))
        cur += trans_len
    decomp = brotli.decompress(woff2_bytes[pos:pos + total_compressed])
    return {tag: decomp[offset:offset + length] for tag, offset, length in table_meta}


def parse_cmap_fmt12(cmap: bytes) -> dict[int, int]:
    _ver, num_sub = struct.unpack(">HH", cmap[:4])
    cp_to_gid: dict[int, int] = {}
    for i in range(num_sub):
        _pid, _eid, off = struct.unpack(">HHI", cmap[4 + i * 8:12 + i * 8])
        fmt = struct.unpack(">H", cmap[off:off + 2])[0]
        if fmt == 12:
            ngroups = struct.unpack(">I", cmap[off + 12:off + 16])[0]
            for g in range(ngroups):
                start_cp, end_cp, start_gid = struct.unpack(
                    ">III", cmap[off + 16 + g * 12:off + 28 + g * 12]
                )
                for cp in range(start_cp, end_cp + 1):
                    cp_to_gid[cp] = start_gid + (cp - start_cp)
    return cp_to_gid


def parse_coverage(buf: bytes, cov_off: int) -> list[int]:
    fmt, cnt = struct.unpack(">HH", buf[cov_off:cov_off + 4])
    if fmt == 1:
        return list(struct.unpack(f">{cnt}H", buf[cov_off + 4:cov_off + 4 + 2 * cnt]))
    gids: list[int] = []
    for r in range(cnt):
        s, e, _sc = struct.unpack(">HHH", buf[cov_off + 4 + r * 6:cov_off + 10 + r * 6])
        gids.extend(range(s, e + 1))
    return gids


def parse_gsub_ligatures(gsub: bytes) -> dict[tuple[int, ...], int]:
    _vmaj, _vmin, _sl, _fl, lookup_base = struct.unpack(">HHHHH", gsub[:10])
    lookup_count = struct.unpack(">H", gsub[lookup_base:lookup_base + 2])[0]
    ligatures: dict[tuple[int, ...], int] = {}
    for li in range(lookup_count):
        loff = lookup_base + struct.unpack(">H", gsub[lookup_base + 2 + li * 2:lookup_base + 4 + li * 2])[0]
        ltype, _lflag, subcnt = struct.unpack(">HHH", gsub[loff:loff + 6])
        if ltype == 4:
            for si in range(subcnt):
                soff = loff + struct.unpack(">H", gsub[loff + 6 + si * 2:loff + 8 + si * 2])[0]
                _sfmt, cov_off, _lig_set_cnt = struct.unpack(">HHH", gsub[soff:soff + 6])
                for idx, fgid in enumerate(parse_coverage(gsub, soff + cov_off)):
                    lsoff = soff + struct.unpack(">H", gsub[soff + 6 + idx * 2:soff + 8 + idx * 2])[0]
                    lcnt = struct.unpack(">H", gsub[lsoff:lsoff + 2])[0]
                    for k in range(lcnt):
                        lig_off = lsoff + struct.unpack(">H", gsub[lsoff + 2 + k * 2:lsoff + 4 + k * 2])[0]
                        lig_glyph, comp_cnt = struct.unpack(">HH", gsub[lig_off:lig_off + 4])
                        comps = struct.unpack(
                            f">{comp_cnt - 1}H", gsub[lig_off + 4:lig_off + 4 + 2 * (comp_cnt - 1)]
                        )
                        seq = (fgid,) + comps
                        if seq not in ligatures:
                            ligatures[seq] = lig_glyph
    return ligatures


def parse_svg_table(svg_data: bytes) -> tuple[dict[int, str], dict[int, int]]:
    _ver, doc_list_off, _res = struct.unpack(">HII", svg_data[:10])
    num_entries = struct.unpack(">H", svg_data[doc_list_off:doc_list_off + 2])[0]
    docs: dict[int, str] = {}
    gid_to_doc: dict[int, int] = {}
    for i in range(num_entries):
        sgid, egid, doff, dlen = struct.unpack(
            ">HHII", svg_data[doc_list_off + 2 + i * 12:doc_list_off + 14 + i * 12]
        )
        if doff not in docs:
            raw = svg_data[doc_list_off + doff:doc_list_off + doff + dlen]
            if raw[:2] == b"\x1f\x8b":
                raw = gzip.decompress(raw)
            docs[doff] = raw.decode("utf-8")
        for g in range(sgid, egid + 1):
            gid_to_doc[g] = doff
    return docs, gid_to_doc


def collect_audited_emojis() -> list[dict]:
    """Audit BabyVocabulary + picture-app customArt; keep Unicode 9 butterfly (1f98b) as font glyph for browser.cjs."""
    js_code = """
    const fs = require("fs");
    global.window = {};
    eval(fs.readFileSync("assets/vocabulary.js", "utf8"));
    const V = global.window.BabyVocabulary;
    const picSrc = fs.readFileSync("assets/picture-app.js", "utf8");
    const custom = [...picSrc.matchAll(/"([^"]+)":\\s*svgIcon\\(/g)].map(m => m[1]);
    const seen = new Map();
    for (const w of V.words) {
      if (!seen.has(w.emoji)) {
        seen.set(w.emoji, { emoji: w.emoji, en: w.en, custom: custom.includes(w.emoji) });
      }
    }
    for (const c of custom) {
      if (!seen.has(c)) seen.set(c, { emoji: c, en: c, custom: true });
    }
    console.log(JSON.stringify([...seen.values()]));
    """
    raw = subprocess.check_output(["node", "-e", js_code], cwd=ROOT).decode("utf-8")
    items = json.loads(raw)
    audited = []
    for item in items:
        em = item["emoji"]
        cps = [ord(c) for c in em]
        max_cp = max(cps)
        # Keep U+1F98B (butterfly, Unicode 9.0) rendered as text so tests/browser.cjs (.big-emoji.textContent() === "🦋") stays exact.
        if em == "🦋":
            continue
        if item["custom"] or max_cp >= 0x1F900:
            cps_clean = [c for c in cps if c != 0xFE0F]
            hex_name = "-".join(f"{c:x}" for c in cps_clean)
            audited.append({**item, "cps": cps, "cps_clean": cps_clean, "hex": hex_name})
    return audited


def extract_glyph_svg(
    gid: int,
    parsed_doc: tuple[ET.Element, dict[str, ET.Element], dict[str, ET.Element]],
    adv: int,
    asc: int,
    desc: int,
) -> str:
    _root, id_map, glyph_map = parsed_doc
    g_el = glyph_map.get(f"glyph{gid}")
    if g_el is None:
        raise KeyError(f"Missing glyph{gid} in SVG document")

    # Collect all transitively referenced <defs> nodes
    seen_ids: set[str] = set()
    ordered_defs: list[ET.Element] = []
    stack: list[ET.Element] = [g_el]
    ref_re = re.compile(r"""(?:href=["']#([^"']+)["']|url\(#([^)]+)\))""")
    while stack:
        node = stack.pop()
        xml_str = ET.tostring(node, encoding="unicode")
        for r1, r2 in ref_re.findall(xml_str):
            rid = r1 or r2
            if rid not in seen_ids and rid != f"glyph{gid}":
                seen_ids.add(rid)
                ref_el = id_map.get(rid)
                if ref_el is not None:
                    ordered_defs.append(ref_el)
                    stack.append(ref_el)

    # Center the glyph in a clean 128x128 viewBox
    em_box = float(max(adv, asc - desc, 1200))
    scale = 128.0 / em_box
    center_x = adv / 2.0
    center_y = -(asc + desc) / 2.0
    tx = 64.0 - center_x * scale
    ty = 64.0 - center_y * scale

    out_root = ET.Element(
        f"{{{SVG_NS}}}svg",
        {"viewBox": "0 0 128 128"},
    )
    if ordered_defs:
        defs_el = ET.SubElement(out_root, f"{{{SVG_NS}}}defs")
        for d in ordered_defs:
            defs_el.append(d)

    wrapper = ET.SubElement(
        out_root,
        f"{{{SVG_NS}}}g",
        {"transform": f"translate({tx:.4f},{ty:.4f}) scale({scale:.6f})"},
    )
    for child in g_el:
        wrapper.append(child)
    if "transform" in g_el.attrib:
        wrapper.attrib["transform"] += f" {g_el.attrib['transform']}"

    svg_text = ET.tostring(out_root, encoding="unicode")
    # Validate XML roundtrip
    ET.fromstring(svg_text)
    return svg_text


def fetch_noto_github_svg(cps_clean: list[int]) -> str:
    slug = "_".join(f"{c:x}" for c in cps_clean)
    url = f"https://raw.githubusercontent.com/googlefonts/noto-emoji/main/svg/emoji_u{slug}.svg"
    req = urllib.request.Request(url, headers={"User-Agent": "bbclaw-emoji-audit/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        svg_text = resp.read().decode("utf-8")
    ET.fromstring(svg_text)
    return svg_text


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    woff2_bytes = WOFF2_PATH.read_bytes()
    tables = parse_woff2_tables(woff2_bytes)

    cp_to_gid = parse_cmap_fmt12(tables["cmap"])
    ligatures = parse_gsub_ligatures(tables["GSUB"])
    docs, gid_to_doc = parse_svg_table(tables["SVG "])

    hhea = tables["hhea"]
    asc, desc, _lg = struct.unpack(">hhh", hhea[4:10])
    num_hmetrics = struct.unpack(">H", hhea[34:36])[0]
    hmtx = tables["hmtx"]

    audited = collect_audited_emojis()
    parsed_docs: dict[int, tuple[ET.Element, dict[str, ET.Element], dict[str, ET.Element]]] = {}
    extracted = 0
    fetched = 0
    mapping: dict[str, str] = {}

    for item in audited:
        cps = item["cps"]
        cps_clean = item["cps_clean"]
        gid = None
        if len(cps_clean) == 1:
            gid = cp_to_gid.get(cps_clean[0])
        else:
            seq_full = tuple(cp_to_gid.get(c, 0) for c in cps)
            seq_clean = tuple(cp_to_gid.get(c, 0) for c in cps_clean)
            gid = ligatures.get(seq_full) or ligatures.get(seq_clean)

        svg_text = None
        if gid and gid in gid_to_doc:
            doff = gid_to_doc[gid]
            if doff not in parsed_docs:
                root = ET.fromstring(docs[doff])
                id_map: dict[str, ET.Element] = {}
                glyph_map: dict[str, ET.Element] = {}
                for el in root.iter():
                    eid = el.attrib.get("id")
                    if eid:
                        id_map[eid] = el
                        if eid.startswith("glyph"):
                            glyph_map[eid] = el
                parsed_docs[doff] = (root, id_map, glyph_map)
            adv_idx = min(gid, num_hmetrics - 1)
            adv = struct.unpack(">H", hmtx[adv_idx * 4:adv_idx * 4 + 2])[0]
            svg_text = extract_glyph_svg(gid, parsed_docs[doff], adv, asc, desc)
            extracted += 1
        else:
            svg_text = fetch_noto_github_svg(cps_clean)
            fetched += 1

        out_path = OUT_DIR / f"{item['hex']}.svg"
        out_path.write_text(svg_text, encoding="utf-8")
        mapping[item["emoji"]] = item["hex"]

    print(
        f"Audited {len(audited)} emojis -> extracted {extracted} from WOFF2, "
        f"fetched {fetched} from googlefonts/noto-emoji into {OUT_DIR}"
    )


if __name__ == "__main__":
    main()
