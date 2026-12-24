#!/bin/bash
# Builds every person for the fighting games and draws their frames, four at a time.
cd "$(dirname "$0")"; (for g in MOONSKIN BLADES; do for i in $(seq 0 $(python3 -c "import cast; print(len(cast.$g) - 1)")); do echo $g $i; done; done) | xargs -P4 -L1 sh -c 'python3 make.py person $0 $1 2>&1 | tail -1'
ls ../work/jobs/*.json | xargs -P3 -n1 sh -c 'python3 -c "import json, sys; json.dump([json.load(open(sys.argv[1]))], open(sys.argv[2], \"w\"))" $0 /tmp/$(basename $0); node shoot.mjs /tmp/$(basename $0)'
