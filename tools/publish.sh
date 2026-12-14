#!/bin/sh
# Rebuild the cart and the playable web build at the repo root (served by GitHub Pages).
# Run from anywhere: sh tools/publish.sh   then commit and push.
set -e
cd "$(dirname "$0")/.."
b3d check .
b3d pack . --out adventure3d.b3d.json
b3d export . --out .
