#!/bin/bash
# Redraws all the pictures and models for the arcade machines. Needs people/get-data.sh to have been run first (the bodies),
# Python 3 with the packages below, and Playwright with Chromium for drawing.
set -e; cd "$(dirname "$0")"
python3 -m pip install numpy scipy pillow trimesh scikit-image shapely mapbox_earcut fonttools brotli
mkdir -p work/fonts work/jobs work/models work/frames work/art model; (cd work/fonts && npm install --no-save @fontsource/metal-mania @fontsource/uncial-antiqua @fontsource/yellowtail @fontsource/press-start-2p)
cd src; ./people.sh; ./creatures.sh; ./drive.sh; python3 sheet.py; python3 stages.py; python3 art.py shoot; python3 machines.py
