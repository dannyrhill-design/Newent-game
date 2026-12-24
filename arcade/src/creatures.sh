#!/bin/bash
# Shapes the animals and monsters and draws their frames.
cd "$(dirname "$0")"; python3 make.py head; python3 -c "import creatures; print('\n'.join(creatures.ALL))" | xargs -P4 -n1 sh -c 'python3 make.py creature $0; python3 -c "import json, sys; json.dump([json.load(open(sys.argv[1]))], open(sys.argv[2], \"w\"))" ../work/jobs/$0.json /tmp/$0.json; node shoot.mjs /tmp/$0.json'
