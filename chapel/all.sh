#!/bin/sh
# Remakes the paintings inside St Mary's, into map/public/tex/chapel. Needs people/get-data.sh to have been run.
set -e; cd "$(dirname "$0")"
python3 -m pip install bpy==5.3.1 numpy scipy pillow opencv-python-headless
./get-pictures.sh
W=2200 python3 src/creation.py
python3 src/pictures.py
