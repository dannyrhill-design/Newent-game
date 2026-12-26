#!/bin/bash
# Fetches the pictures the paintings start from into work/met: public domain works from the Metropolitan Museum's open bucket (CC0).
set -e; cd "$(dirname "$0")"; mkdir -p work/met
for i in 338971 367697 367699 367701 367703 367837 364384 364385 364386 364070 364073 436535 437980 436524 436528; do echo $i; done | xargs -P 8 -I{} sh -c '[ -s work/met/{}.jpg ] || curl -sf -o work/met/{}.jpg https://storage.googleapis.com/gcs-public-data--met/{}/0.jpg'
ls work/met | wc -l
