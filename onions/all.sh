#!/bin/sh
# Remakes every onion in onions/model. Needs Python 3.13.
set -e; cd "$(dirname "$0")/src"
python3 -m pip install bpy==5.3.1 numpy scipy pillow fast-simplification xatlas
python3 onions.py
