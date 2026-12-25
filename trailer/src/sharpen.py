"""Makes a picture four times as large with invented but believable detail (Real-ESRGAN, general-x4v3, BSD-3), on the processor.

    python sharpen.py <weights.pth> <out folder> <longest side> picture ...

The weights come from github.com/xinntao/Real-ESRGAN (release v0.2.5.0). They are read without PyTorch.
"""
import collections, os, pickle, sys, zipfile, numpy as np
from PIL import Image
def weights(path):
    """A PyTorch file holds a pickle and one raw file for each tensor. Nothing but plain tensors is let through."""
    z = zipfile.ZipFile(path); names = z.namelist(); root = names[0].split('/')[0]; T = {'FloatStorage': np.float32, 'HalfStorage': np.float16}
    class U(pickle.Unpickler):
        def find_class(s, m, n):
            if (m, n) == ('collections', 'OrderedDict'): return collections.OrderedDict
            if m == 'torch' and n in T: return n
            if n == '_rebuild_tensor_v2': return lambda st, off, size, stride, *a: np.lib.stride_tricks.as_strided(st[off:], size, [k * st.itemsize for k in stride]).copy()
            if n == '_rebuild_parameter': return lambda d, *a: d
            raise ValueError(f'{m}.{n}')
        def persistent_load(s, p): return np.frombuffer(z.read(f'{root}/data/{p[2]}'), T[p[1]])
    d = U(z.open(f'{root}/data.pkl')).load(); return d.get('params_ema', d.get('params', d))
def network(path):
    from onnx import helper as h, numpy_helper as nh, TensorProto as tp; import onnxruntime as ort
    w = {k: np.array(v, np.float32) for k, v in weights(path).items()}; ini = []; nodes = []; x = 'x'; ids = sorted({int(k.split('.')[1]) for k in w})
    for i in ids:
        a = w[f'body.{i}.weight']; y = f'y{i}'
        if a.ndim == 4: ini += [nh.from_array(a, f'w{i}'), nh.from_array(w[f'body.{i}.bias'], f'b{i}')]; nodes.append(h.make_node('Conv', [x, f'w{i}', f'b{i}'], [y], pads=[1] * 4))
        else: ini.append(nh.from_array(a.reshape(-1, 1, 1), f'w{i}')); nodes.append(h.make_node('PRelu', [x, f'w{i}'], [y]))
        x = y
    ini.append(nh.from_array(np.array([1, 1, 4, 4], np.float32), 'sc')); nodes += [h.make_node('DepthToSpace', [x], ['d'], blocksize=4, mode='CRD'), h.make_node('Resize', ['x', '', 'sc'], ['u'], mode='nearest', coordinate_transformation_mode='asymmetric', nearest_mode='floor'), h.make_node('Add', ['d', 'u'], ['o'])]
    g = h.make_graph(nodes, 'g', [h.make_tensor_value_info('x', tp.FLOAT, [1, 3, None, None])], [h.make_tensor_value_info('o', tp.FLOAT, None)], ini); m = h.make_model(g, opset_imports=[h.make_opsetid('', 17)]); m.ir_version = 9; return ort.InferenceSession(m.SerializeToString(), providers=['CPUExecutionProvider'])
def larger(net, a, wrap=True, tile=256, pad=12):
    """a: uint8 (h, w, 3). Edges are taken to repeat, as tiles do."""
    H, W = a.shape[:2]; p = np.pad(a, ((pad, pad), (pad, pad), (0, 0)), 'wrap' if wrap else 'edge').astype(np.float32) / 255; out = np.empty((H * 4, W * 4, 3), np.uint8)
    for y in range(0, H, tile):
        for x in range(0, W, tile):
            h, w = min(tile, H - y), min(tile, W - x); q = net.run(None, {'x': p[y:y + h + 2 * pad, x:x + w + 2 * pad].transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)[pad * 4:(pad + h) * 4, pad * 4:(pad + w) * 4]; out[y * 4:(y + h) * 4, x * 4:(x + w) * 4] = np.clip(q * 255 + .5, 0, 255)
    return out
def picture(net, im, side):
    """Colour and, where there is one, the see-through part."""
    a = np.asarray(im.convert('RGBA')); size = [max(1, round(k * side / max(im.size))) for k in im.size]; c = larger(net, a[..., :3]); c = Image.fromarray(c).resize(size, Image.LANCZOS)
    if a[..., 3].min() == 255: return c
    m = Image.fromarray(larger(net, np.repeat(a[..., 3:], 3, 2))[..., 0]).resize(size, Image.LANCZOS); c.putalpha(m); return c
if __name__ == '__main__':
    net = network(sys.argv[1]); os.makedirs(sys.argv[2], exist_ok=True)
    for p in sys.argv[4:]:
        o = picture(net, Image.open(p), int(sys.argv[3])); t = os.path.join(sys.argv[2], os.path.basename(p).rsplit('.', 1)[0]); o.save(t + '.png') if o.mode == 'RGBA' else o.save(t + '.jpg', quality=94, subsampling=0); print(p, o.size, flush=True)
