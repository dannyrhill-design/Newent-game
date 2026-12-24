#!/bin/bash
# Builds the cars and roadside things and draws them.
cd "$(dirname "$0")"; python3 -c "import drive; print('\n'.join([*drive.CARS, *drive.ROADSIDE]))" | grep -E "${1:-.}" | xargs -P4 -n1 sh -c 'python3 make.py drive $0 >/dev/null; python3 -c "import json, sys; json.dump([json.load(open(sys.argv[1]))], open(sys.argv[2], \"w\"))" ../work/jobs/dr-$0.json /tmp/dr-$0.json; node shoot.mjs /tmp/dr-$0.json'
