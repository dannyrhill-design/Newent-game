#!/bin/sh
# Remakes every model in areas/model from the scripts. Slow the first time; results are kept in areas/work.
# Needs Python 3.13 with the packages below, and npm for the lettering's fonts.
set -e; cd "$(dirname "$0")"
python3 -m pip install bpy==5.3.1 numpy scipy pillow trimesh fast-simplification xatlas scikit-image embreex mapbox_earcut fonttools brotli
mkdir -p work/fonts model; (cd work/fonts && npm install --no-save @fontsource/rye @fontsource/sancreek @fontsource/smokum @fontsource/cabin @fontsource/im-fell-english)
cd src; python3 owls.py; python3 heads.py; python3 clothes.py
python3 fayre.py; python3 fair.py; python3 mews.py; python3 raptors.py; python3 halt.py; python3 halt.py train; python3 scarecrows.py
