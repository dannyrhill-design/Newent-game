"""python make.py [shop ...]: builds the rooms into model/ and tells the game about them in map/src/world/shopfits.json."""
import sys, json, os, glob
import fit
def main(ids):
    import importlib
    for m in ('shops_a', 'shops_b', 'shops_c'):
        try: mod = importlib.import_module(m)
        except ModuleNotFoundError as e:
            if e.name != m: raise
            continue
        for k in ids or [n[5:] for n in dir(mod) if n.startswith('shop_')]:
            if hasattr(mod, f'shop_{k}'): r = getattr(mod, f'shop_{k}')(); json.dump(fit.finish(r), open(f'{fit.ROOT}/work/fit-{k}.json', 'w'), separators=(',', ':'))
    fits = {os.path.basename(f)[4:-5]: json.load(open(f)) for f in sorted(glob.glob(f'{fit.ROOT}/work/fit-*.json'))}; open(f'{fit.ROOT}/../map/src/world/shopfits.json', 'w').write('{\n' + ',\n'.join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in fits.items()) + '\n}\n')
main(sys.argv[1:])
