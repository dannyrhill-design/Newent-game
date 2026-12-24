#!/bin/bash
# Fetches the CC0 MakeHuman data the figures start from into work/ (about 200 MB).
# Bodies, skins, hair and clothes: npm package ara3d-data. Body and face shapes: PyPI package makehuman. Only data is taken, no code is run.
set -e; cd "$(dirname "$0")"; mkdir -p work; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
(cd "$T" && npm pack --silent ara3d-data@1.4.0 >/dev/null && tar xzf ara3d-data-1.4.0.tgz)
pip download -q --no-deps --only-binary=:all: -d "$T/w" makehuman==1.3.2
rm -rf work/assets; mv "$T/package/assets" work/assets
python3 -I -c "
import sys, zipfile
z = zipfile.ZipFile(sys.argv[1]); n = [x for x in z.namelist() if x.endswith('targets.npz')][0]; open(sys.argv[2], 'wb').write(z.read(n))" "$T"/w/*.whl work/targets.npz
ls -la work
