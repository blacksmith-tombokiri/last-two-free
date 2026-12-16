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
APPROVED = "APPROVED_FOR_GAME_ARTIFACT_ONLY"
require(audit["status"] in ("BLOCKED", APPROVED), "unknown audit state")
approved = audit["status"] == APPROVED
if approved:
    review = audit.get("pa0810_review", {})
    require(audit.get("version") == "PA-08.10", "approved audit version")
    require(isinstance(review.get("operator_decision"), str) and bool(review["operator_decision"].strip()), "missing operator approval")
    require(review.get("approval_scope") == "game-artifact-only" and review.get("raw_distribution") == "prohibited", "approval scope")
    require(review.get("official_binary_verified_count") == sum(t.get("upstream_binary_verified") is True for t in tracks), "official verification count")
    require(review.get("local_audio_sha256_match") == 12, "local verification record")
    require(review.get("provider_specific_permission_obtained") is False, "unexpected provider permission claim")
    require(review.get("legal_specialist_review") == "skipped_by_operator", "legal review record")
for t in tracks:
    e = inv[t["path"]]
    require(t["sha256"] == e["sha256"] and t["bytes"] == e["bytes"], "inventory mismatch: " + t["path"])
    require(t["provider"] in audit["providers"], "unknown provider")
    require(t["storage"] == "private" and t["raw_publication"] == "hold", "raw audio not held: " + t["path"])
    if approved:
        require(t["artifact_publication"] is True and t["release_status"] == "approved_for_game_artifact", "missing track approval: " + t["path"])
        require(isinstance(t.get("approval_evidence"), str) and bool(t["approval_evidence"].strip()), "missing evidence: " + t["path"])
        p = t.get("provenance_review", {})
        require(p.get("local_sha256_match") is True and p.get("official_binary_verified") is t.get("upstream_binary_verified"), "provenance record: " + t["path"])
        if t["provider"] == "Tsta":
            require(p.get("basis") == "approved_user_declared_source" and t.get("catalog_verification") and t.get("evidence") == "user_confirmed_individual_title_and_official_catalog", "Tsta alternate provenance: " + t["path"])
        else:
            q = t.get("provided_original_check", {})
            require(p.get("basis") == "approved_user_supplied_hash_record" and q.get("status") == "sha256_match" and q.get("sha256") == e["sha256"], "provided original evidence: " + t["path"])
    else:
        require(t["artifact_publication"] is False, "unapproved publication: " + t["path"])
        require(t["release_status"] in ("hold_provenance", "conditional_pending_implementation"), "invalid pending state")
        require(t["provider"] != "Tsta" or t["release_status"] == "hold_provenance", "Tsta provenance unresolved")
tsta = {t["path"].rsplit("/", 1)[-1]: t["title"] for t in tracks if t["provider"] == "Tsta"}
require(tsta == {"draw.ogg":"麻雀牌を一つ倒す音","discard.ogg":"牌を置く・その４","riichi.ogg":"点棒を置く・その１","call.ogg":"麻雀牌の塊を置く音・その２","win.ogg":"麻雀牌を倒す音"}, "Tsta individual titles")
require(len(audit["release_requirements"]) >= 7, "missing release requirements")
print("Audio audit PASS: 12/12 covered; 12/12 raw held; " + ("12/12 operator-approved for embedded game only; official binaries unverified; final release separate" if approved else "12/12 artifact publication blocked"))
