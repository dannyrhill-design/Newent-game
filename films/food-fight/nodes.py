"""A little arithmetic for shader nodes: write `mix(a, b, smooth(.4, .6, noise(p * 3)))` and get the nodes."""
import bpy

class S:
    """One socket, and the tree it is in. `v`: it is a vector or a colour."""
    def __init__(s, t, k, v=False): s.t, s.k, s.v = t, k, v
    def __add__(s, o): return op(s.t, 'ADD', s, o)
    def __radd__(s, o): return op(s.t, 'ADD', o, s)
    def __sub__(s, o): return op(s.t, 'SUBTRACT', s, o)
    def __rsub__(s, o): return op(s.t, 'SUBTRACT', o, s)
    def __mul__(s, o): return op(s.t, 'MULTIPLY', s, o)
    def __rmul__(s, o): return op(s.t, 'MULTIPLY', o, s)
    def __truediv__(s, o): return op(s.t, 'DIVIDE', s, o)
    def __rtruediv__(s, o): return op(s.t, 'DIVIDE', o, s)
    def __neg__(s): return s * -1
    def __pow__(s, o): return op(s.t, 'POWER', s, o)
    def _i(s, i):
        n = s.t.nodes.new('ShaderNodeSeparateXYZ'); put(s.t, n.inputs[0], s); return S(s.t, n.outputs[i])
    x = property(lambda s: s._i(0)); y = property(lambda s: s._i(1)); z = property(lambda s: s._i(2))

def put(t, sock, a):
    if isinstance(a, S): t.links.new(a.k, sock)
    elif isinstance(a, (tuple, list)): sock.default_value = (*a, 1) if sock.type == 'RGBA' and len(a) == 3 else tuple(a)
    elif sock.type == 'RGBA': sock.default_value = (a, a, a, 1)
    elif sock.type == 'VECTOR': sock.default_value = (a, a, a)
    else: sock.default_value = a
isv = lambda a: isinstance(a, (tuple, list)) or (isinstance(a, S) and a.v)
def op(t, what, *a):
    v = any(map(isv, a)); n = t.nodes.new('ShaderNodeVectorMath' if v else 'ShaderNodeMath'); n.operation = what
    for i, q in enumerate(a): put(t, n.inputs[i], q)
    return S(t, n.outputs[0], v)
def _t(*a): return next(q.t for q in a if isinstance(q, S))
def f(what): return lambda *a: op(_t(*a), what, *a)
sin, cos, floor, fract, absv, sqrt, atan2, acos, smin, smax, step_gt, mod = (f(w) for w in ('SINE', 'COSINE', 'FLOOR', 'FRACT', 'ABSOLUTE', 'SQRT', 'ARCTAN2', 'ARCCOSINE', 'MINIMUM', 'MAXIMUM', 'GREATER_THAN', 'FLOORED_MODULO'))
vfract = f('FRACTION')
def dot(a, b): n = _t(a, b).nodes.new('ShaderNodeVectorMath'); n.operation = 'DOT_PRODUCT'; put(n.id_data, n.inputs[0], a); put(n.id_data, n.inputs[1], b); return S(n.id_data, n.outputs[1])
def length(a): n = a.t.nodes.new('ShaderNodeVectorMath'); n.operation = 'LENGTH'; put(a.t, n.inputs[0], a); return S(a.t, n.outputs[1])
def norm(a): n = a.t.nodes.new('ShaderNodeVectorMath'); n.operation = 'NORMALIZE'; put(a.t, n.inputs[0], a); return S(a.t, n.outputs[0], True)
def vec(t, x, y, z): n = t.nodes.new('ShaderNodeCombineXYZ'); [put(t, n.inputs[i], q) for i, q in enumerate((x, y, z))]; return S(t, n.outputs[0], True)
def smooth(a, b, x):
    t = _t(a, b, x); n = t.nodes.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; lo, hi = (0, 1)
    if not isinstance(a, S) and not isinstance(b, S) and a > b: a, b, lo, hi = b, a, 1, 0
    for i, q in enumerate((x, a, b, lo, hi)): put(t, n.inputs[i], q)
    return S(t, n.outputs[0])
def clamp(x, a=0, b=1): return smin(smax(x, a), b)
def mix(a, b, k): return a + (b - a) * k if isinstance(b, S) or isinstance(a, S) else (k * tuple(q - p for p, q in zip(a, b)) + a if isinstance(a, (tuple, list)) else k * (b - a) + a)
def noise(p, scale=1, detail=0): n = p.t.nodes.new('ShaderNodeTexNoise'); put(p.t, n.inputs['Vector'], p); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; return clamp((S(p.t, n.outputs[0]) - .5) * 1.7 + .5)
def white(p, colour=False): n = p.t.nodes.new('ShaderNodeTexWhiteNoise'); n.noise_dimensions = '3D'; put(p.t, n.inputs['Vector'], p); return S(p.t, n.outputs[1 if colour else 0], colour)
def attr(t, name, where='GEOMETRY', v=True): n = t.nodes.new('ShaderNodeAttribute'); n.attribute_type = where; n.attribute_name = name; return S(t, n.outputs['Vector' if v is True else 'Color' if v == 'c' else 'Factor'], bool(v))
def scene(t, name, v=False): return attr(t, name, 'VIEW_LAYER', v)
def node(t, kind, out=0, v=False, **k):
    n = t.nodes.new(kind)
    for q, a in k.items():
        if hasattr(n, q): setattr(n, q, a)
        else: put(t, n.inputs[q.replace('_', ' ')], a)
    return S(t, n.outputs[out], v)
def material(name): m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); return m, t, t.nodes.new('ShaderNodeOutputMaterial')
