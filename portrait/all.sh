#!/bin/sh
# Remakes the life portrait and its frame, into map/public/portrait. Needs Python 3.13, and people/get-data.sh to have been run.
set -e; cd "$(dirname "$0")"; mkdir -p work/skull
python3 -m pip install bpy==5.3.1 numpy scipy pillow trimesh fast-simplification xatlas
[ -f work/skull/package/model/atlas.json ] || curl -sSfL https://registry.npmjs.org/@dagno/anatomy-model/-/anatomy-model-0.1.2.tgz | tar xz -C work/skull
for life in 100 90 80 70 60 50 40 30 20 10 0; do python3 src/face.py $life; done
python3 src/frame.py; python3 src/sheet.py
