"""What shots 9 to 12 need besides the trailer's sunny town: the birds and their building.   python sky_parts.py OUT.blend"""
import os, sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'cinematic', 'src')]
from village import *
from fx import *
from line import PARTS
import building
KINDS = ('eagle', 'kite', 'buzzard', 'peregrine', 'goshawk')
def plumage(m):
    """Its own paint, with some shine on the vanes, light through them, and the day's haze."""
    nt = NT(m.node_tree); b = next(n for n in nt.n if n.type == 'BSDF_PRINCIPLED'); o = next(n for n in nt.n if n.type == 'OUTPUT_MATERIAL'); b.inputs['Sheen Weight'].default_value = .25; b.inputs['Sheen Roughness'].default_value = .4; src = b.outputs[0]
    if m.name.startswith(('quill', 'plume')): c = b.inputs['Base Color']; t = nt.add('ShaderNodeBsdfTranslucent', {'Color': c.links[0].from_socket if c.links else tuple(c.default_value)}); src = nt.add('ShaderNodeMixShader', {0: .22, 1: b.outputs[0], 2: t.outputs[0]}).outputs[0]
    g = nt.add('ShaderNodeGroup', node_tree=group_fog()); nt.put(g.inputs[0], src); nt.put(o.inputs[0], g.outputs[0])
def main():
    bpy.ops.wm.read_factory_settings(use_empty=True); s0 = bpy.context.scene; c = bpy.data.collections.new('Birds'); s0.collection.children.link(c)
    for k in KINDS:
        was = set(bpy.data.objects); mats = set(bpy.data.materials); bpy.ops.import_scene.gltf(filepath=f'{PARTS}/raptors-{k}.glb')
        for o in [o for o in bpy.data.objects if o not in was]:
            [q.objects.unlink(o) for q in list(o.users_collection)]; c.objects.link(o); part = o.name.split('.')[0]; o['part'] = part; o['kind'] = k; o.name = f'{k} {part}'
            if o.type == 'MESH' and part in ('body', 'head'): o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool))
        for m in set(bpy.data.materials) - mats: plumage(m)
    s = bpy.data.scenes.new('Roost'); e = bpy.data.collections.new('Roost own'); s.collection.children.link(e); q = building.eagle(e, .5); q.name = 'Eagle building'; f = bpy.data.objects['blade'] if 'blade' in bpy.data.objects else building.parts()['blade']; e.objects.link(f); f.location = (0, 0, -600)
    bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(sys.argv[1]), compress=True); print(os.path.getsize(sys.argv[1]) // 10 ** 6, 'MB', len(c.objects), 'parts')
if __name__ == '__main__': main()
