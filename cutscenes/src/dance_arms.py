"""The two tentacles that dance with him, as map/src/fx/jig.js moves them, and its camera.  python dance_arms.py lake-tentacle.blend OUT"""
import bpy,math,json,os,sys; from mathutils import Quaternion,Euler; TO=os.path.abspath(sys.argv[2])
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(sys.argv[1])); print([(o.name,o.type,o.parent and o.parent.name,len(o.data.vertices) if o.type=='MESH' else '') for o in bpy.data.objects]); rig=next(o for o in bpy.data.objects if o.type=='ARMATURE'); names=sorted(b.name for b in rig.data.bones); print(names[:4],names[-3:],rig.scale[:],rig.location[:])
B=13/30; clamp=lambda v:min(1,max(0,v)); S=math.sin; PI=math.pi
def ease(a,b,x): t=clamp((x-a)/(b-a)); return t*t*(3-2*t)
bones=sorted((b for b in rig.pose.bones if b.name.startswith('arm_')),key=lambda b:b.name); N=len(bones); s=bpy.context.scene; s.render.fps=30; s.frame_start,s.frame_end=0,520
meshes=[o for o in bpy.data.objects if o.type=='MESH' and any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)]
def dance(name,x0,z0,size,late,side):
    rig.animation_data_clear()
    for b in rig.pose.bones: b.rotation_mode='QUATERNION'; b.location=(0,0,0); b.rotation_quaternion=(1,0,0,0); b.scale=(1,1,1)
    rig.rotation_mode='XYZ'; rig.scale=(size,)*3; rig.animation_data_create().action=bpy.data.actions.new(name); old={}
    for f in range(521):
        q=f/30/B; b=q-late; up=ease(1.5,6,b)*(1-.42*ease(24.2,27.5,q)*(1-ease(27.6,28.3,q))+.12*ease(27.6,28.4,q)*(1-ease(35.8,37.5,q))); keen=.45+.55*ease(5,9,b); beat=S(PI*(q-.35)); sweep=ease(30.9,33.4,q)*PI*2*side
        y=-.42-7.2*size*(1-up)+.10*size*math.cos(2*PI*(q-.1)); rig.location=(x0,-z0,y); rig.rotation_euler=(0,0,side*.5+sweep+.2*beat); rig.keyframe_insert('location',frame=f); rig.keyframe_insert('rotation_euler',frame=f)
        for i,p in enumerate(bones):
            k=i/(N-1); wave=S(PI*q-i*.34-.4); z=(.020+.115*k**1.1)*wave*keen+.030*beat*(1-k)*keen; x=(.012+.05*k)*S(PI*.5*q-i*.27)+.17*max(0,k-.62)/.38*(.9+.5*S(PI*q-2.2)); p.rotation_quaternion=Euler((x,0,z*side),'ZYX').to_quaternion(); p.keyframe_insert('rotation_quaternion',frame=f)
    s.frame_set(300); tip=rig.matrix_world@bones[-1].tail; print(name,N,'tip at 10 s',[round(v,2) for v in tip])
    for o in bpy.data.objects: o.hide_set(False) if o.name in s.objects else None
    [o.select_set(o==rig or (o in meshes and name=='A_Tentacle_dance_1')) for o in s.objects]; bpy.ops.export_scene.fbx(filepath=f'{TO}/{name}.fbx',use_selection=True,object_types={'ARMATURE','MESH'},add_leaf_bones=False,mesh_smooth_type='FACE',bake_anim=True,bake_anim_use_nla_strips=False,bake_anim_use_all_actions=False,bake_anim_simplify_factor=0.)
dance('A_Tentacle_dance_1',2.2,-7.2,.56,0,-1); bpy.ops.wm.save_as_mainfile(filepath=f'{TO}/arm1.blend',compress=True); dance('A_Tentacle_dance_2',-4.2,-12.5,.5,3.2,1)
cam=[]
for f in range(520):
    t=f/30; q=t/B; k=clamp(t/(40*B)); leap=ease(27.4,28.6,q)*(1-ease(35.6,38,q)); low=ease(24.2,27.5,q)*(1-ease(27.5,28.4,q)); far=5.3+.55*leap-.55*low; a=.30*S(k*5.2-.6); cam.append([round(v,4) for v in (S(a)*far,-math.cos(a)*far,1.5+.22*S(k*3),0,0,1.24+.16*leap-.08*low)])
json.dump(dict(about='one line a picture, 30 a second: camera x, y, z and the point it looks at x, y, z; metres, Z up, he stands at 0,0 and faces -Y. Vertical angle of view 30 degrees.',pictures=cam),open(f'{TO}/camera.json','w'))
