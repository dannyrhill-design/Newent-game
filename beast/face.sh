#!/bin/bash
# The talking close-up. Needs work/*_hi.npz from all.sh. Usage: face.sh SIZE  (about 3 minutes at 2048). The voice is made apart, by voice/speak.py.
set -e; cd "$(dirname "$0")"; .venv/bin/python src/build.py "${1:-2048}" --face; .venv/bin/python src/face.py
.venv/bin/python src/slim.py out/beast-face.glb
