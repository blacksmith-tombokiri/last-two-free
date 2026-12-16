#!/usr/bin/env python3
"""Validate PA-03 audit coverage; not a publication authorizer."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
def read(name):
    return json.loads((root / name).read_text(encoding="utf-8"))

def require(condition, message):
    if not condition:
        raise SystemExit("Audio clearance FAILED: " + message)

inv = read("asset-inventory.json")["files"]
policy = read("asset-policy.json")
manifest = read("build-manifest.json")
audit = read("audio-clearance.json")
expected = {p for p in inv if p.startswith("src/assets/sound/")}
classified = {"src/assets/" + p for g in policy["groups"] if g["storage"] == "private" for p in g.get("paths", [])}
built = {v["path"] for v in manifest["assets"].values() if v["path"].startswith("src/assets/sound/")}
tracks = audit["tracks"]
require(len(expected) == len(tracks) == 12, "audio count")
require(expected == classified == built == {t["path"] for t in tracks}, "coverage")
require(audit["status"] == "BLOCKED", "PA-03 must not authorize release")
for t in tracks:
    e = inv[t["path"]]
    require(t["sha256"] == e["sha256"] and t["bytes"] == e["bytes"], "inventory mismatch: " + t["path"])
    require(t["provider"] in audit["providers"], "unknown provider")
    require(t["storage"] == "private" and t["raw_publication"] == "hold" and t["artifact_publication"] is False, "unapproved publication: " + t["path"])
    require(t["release_status"] in ("hold_provenance", "conditional_pending_implementation"), "invalid pending state")
    require(t["provider"] != "Tsta" or t["release_status"] == "hold_provenance", "Tsta provenance unresolved")
tsta = {t["path"].rsplit("/", 1)[-1]: t["title"] for t in tracks if t["provider"] == "Tsta"}
require(tsta == {"draw.ogg":"麻雀牌を一つ倒す音","discard.ogg":"牌を置く・その４","riichi.ogg":"点棒を置く・その１","call.ogg":"麻雀牌の塊を置く音・その２","win.ogg":"麻雀牌を倒す音"}, "Tsta individual titles")
require(len(audit["release_requirements"]) >= 7, "missing release requirements")
print("PA-03 audit PASS: 12/12 covered; 12/12 publication blocked; inventory unchanged")
