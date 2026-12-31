"""The bpy package's liquid solver has lost the inheritance between its classes (methods of a base class are missing on
the classes made from it). This copies them over, so that liquids can be made with `pip install bpy`. Blender itself is fine."""
import bpy, manta, ctypes, gc
_new = ctypes.pythonapi.PyDescr_NewMethod; _new.restype = ctypes.py_object; _new.argtypes = [ctypes.py_object, ctypes.c_void_p]
_getset = ctypes.pythonapi.PyDescr_NewGetSet; _getset.restype = ctypes.py_object; _getset.argtypes = [ctypes.py_object, ctypes.c_void_p]
_mod = ctypes.pythonapi.PyType_Modified; _mod.argtypes = [ctypes.py_object]
P = 'ParticleSystem_'; B = {'LevelsetGrid': 'Grid_Real', 'FlagGrid': 'Grid_int', 'MACGrid': 'Grid_Vec3', 'Grid_Real': 'GridBase', 'Grid_int': 'GridBase', 'Grid_Vec3': 'GridBase', 'GridBase': 'PbClass', 'BasicParticleSystem': P + 'BasicParticleData', 'TurbulenceParticleSystem': P + 'TurbulenceParticleData', 'VortexParticleSystem': P + 'VortexParticleData', 'ParticleIndexSystem': P + 'ParticleIndexData', **{P + k: 'ParticleBase' for k in ('BasicParticleData', 'TurbulenceParticleData', 'VortexParticleData', 'ParticleIndexData')}, 'ParticleBase': 'PbClass',
     **{f'ParticleDataImpl_{k}': 'ParticleDataBase' for k in ('Real', 'int', 'Vec3')}, 'ParticleDataBase': 'PbClass', **{f'MeshDataImpl_{k}': 'MeshDataBase' for k in ('Real', 'int', 'Vec3')}, 'MeshDataBase': 'PbClass', 'Mesh': 'PbClass', 'VortexSheetMesh': 'Mesh', 'Box': 'Shape', 'Cylinder': 'Shape', 'Sphere': 'Shape', 'Slope': 'Shape', 'NullShape': 'Shape', 'Shape': 'PbClass', 'NoiseField': 'PbClass', 'Solver': 'PbClass', 'MovingObstacle': 'PbClass', 'Timings': 'PbClass', **{f'Grid4d_{k}': 'Grid4dBase' for k in ('Real', 'int', 'Vec3', 'Vec4')}, 'Grid4dBase': 'PbClass'}
def fix():
    T = {c.__name__: c for c in vars(manta).values() if isinstance(c, type)}
    for n, c in T.items():
        d = gc.get_referents(c.__dict__)[0]; b = B.get(n)
        while b:
            for k, v in T[b].__dict__.items():
                if k in d or k.startswith('__'): continue
                kind = type(v).__name__; ptr = ctypes.c_void_p.from_address(id(v) + 40).value
                if kind == 'method_descriptor': d[k] = _new(c, ptr)
                elif kind == 'getset_descriptor': d[k] = _getset(c, ptr)
                else: print('mantafix skips', n, k, kind)
            b = B.get(b)
        _mod(c)
fix()
