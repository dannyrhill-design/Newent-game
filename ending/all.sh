#!/bin/sh
# Remakes the door, the bell and the ferry, and packs them for the game. Run areas/all.sh once first: it installs what this needs.
set -e; cd "$(dirname "$0")"
python3 src/ending.py
python3 ../map/tools/pack_finds.py --whole model ../map/public/models/ending
