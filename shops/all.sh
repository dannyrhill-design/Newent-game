#!/bin/sh
# Build the shops and put them in the game. Usage: ./all.sh [shop ...]
set -e; cd "$(dirname "$0")"; mkdir -p work model; export OPENBLAS_NUM_THREADS=1
python3 src/make.py "$@"; python3 src/doors.py
cd ../map; python3 tools/pack_shops.py ../shops/model public/models/shops; node tools/squeeze_shops.mjs public/models/shops
