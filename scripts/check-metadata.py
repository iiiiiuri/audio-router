#!/usr/bin/env python3
"""Sanity checks for extension/metadata.json (run in CI)."""
import json
import re
import sys

meta = json.load(open("extension/metadata.json"))
pkg = json.load(open("package.json"))
errors = []

for key in ("uuid", "name", "description", "shell-version", "url", "gettext-domain", "version-name"):
    if key not in meta:
        errors.append(f"missing key: {key}")

if not re.fullmatch(r"[a-z0-9-]+@[a-z0-9.-]+", meta.get("uuid", "")):
    errors.append("uuid must look like name@domain")
if "gnome.org" in meta.get("uuid", ""):
    errors.append("uuid must not use gnome.org")
if not all(re.fullmatch(r"\d+", v) for v in meta.get("shell-version", [])):
    errors.append("shell-version entries must be major versions like \"46\"")
if meta.get("version-name") != pkg.get("version"):
    errors.append(f"version-name {meta.get('version-name')} != package.json version {pkg.get('version')}")

tag = sys.argv[1] if len(sys.argv) > 1 else None
if tag and tag.lstrip("v") != meta.get("version-name"):
    errors.append(f"tag {tag} does not match version-name {meta.get('version-name')}")

if errors:
    print("\n".join(f"error: {e}" for e in errors))
    sys.exit(1)
print(f"metadata ok: {meta['uuid']} {meta['version-name']} (GNOME {', '.join(meta['shell-version'])})")
