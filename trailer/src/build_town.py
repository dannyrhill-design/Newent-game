"""Builds the town, everything that stands in it, and saves it."""
import sys, time, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import bpy, addon_utils, where; addon_utils.enable('cycles',default_set=True)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.context.scene.render.fps=24
import town, places; from cast import *
P=[(3,-2),(80,-85),(60,-60),(100,-120),(30,-63),(60,-170),(110,-345),(0,62),(140,-180),(-7,-316),(271,-147),(199,-1),(130,-240),(45,-215)]
TALK=[1,6,9]; F=places.DATA['faces']
S,x=town.build(P,talking=[(F[i]['x'],F[i]['z']) for i in TALK]); top=bpy.data.collections['Town']; t=time.time()
for i in TALK: talker(i,coll('Town talking trees',top),S)
places.lights(top); places.fill(top); print('places',time.time()-t); bpy.context.scene.collection.children.link(top); bpy.ops.wm.save_as_mainfile(filepath=where.TOWN,compress=False); print('saved',time.time()-t)
