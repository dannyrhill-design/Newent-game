#!/bin/bash
# Makes both files in out/. Needs bpy 5.3, scipy, pillow. About a minute.
set -e; cd "$(dirname "$0")"; P=${PYTHON:-python}; $P src/build.py near --paint; $P src/build.py far; $P src/slim.py out/lake-tentacle.glb; $P src/slim.py out/lake-tentacle-far.glb
