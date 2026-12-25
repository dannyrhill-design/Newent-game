#!/bin/bash
# Builds every figure into out/, four at a time (about two minutes), then checks the finished files.
cd "$(dirname "$0")/src"
python3 -c "
import importlib
for m in ('tavern', 'roadhouse', 'gastro'):
    for f in importlib.import_module(m).CAST: print(m, f.__name__)" | xargs -P4 -L1 sh -c 'python3 make.py $0 $1 2>&1 | tail -1' | sed 's/ {.*//' | sort
python3 check.py
# the happy crowd: everybody, then the one file they share
mkdir -p ../out/crowd; python3 crowd.py list | xargs -P4 -I{} sh -c 'python3 crowd.py build {} 2>&1 | tail -1'
python3 crowd.py pack
# the club night in Chamber 22, the same way
mkdir -p ../out/club; python3 club.py list | xargs -P4 -I{} sh -c 'python3 club.py build {} 2>&1 | tail -1'
python3 club.py pack
