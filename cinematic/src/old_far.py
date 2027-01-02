"""The houses round the middle of old Newent for shot 10: where they stand, and which of today's buildings go.

    python old_far.py town.json world.json OUT      SM_Type_NN.f32 (rows of 3 x 4 matrices, metres, x east, y north, z up), places.json, cut.json
Nothing later than about 1650: no estates, sheds, garages, schools; only plots within 330 m of the Market House, 378 houses. The shapes are old_town.py's types."""
import sys,os,json,math,collections,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from scipy.spatial import cKDTree
import land
T=json.load(open(sys.argv[1]));W=json.load(open(sys.argv[2]));K=T['market'];C=W['classes']; O=sys.argv[3]; os.makedirs(O,exist_ok=True)
b=T['box'];H=np.array(T['height']).reshape(b['z1']-b['z0']+1,-1)
mid=np.array([(p['x']+p['dx']*p['w']/2+p['dz']*p['depth']/2,p['z']+p['dz']*p['w']/2-p['dx']*p['depth']/2) for p in T['plots']]);near=cKDTree(mid)
r=np.random.default_rng(1650);P=collections.defaultdict(list);cut=[];kept=[]
from scipy.ndimage import map_coordinates
hz=lambda x,z:map_coordinates(H,[np.atleast_1d(z)-b['z0'],np.atleast_1d(x)-b['x0']],order=1,mode='nearest')
n=collections.Counter()
for q in W['buildings']:
    x,z,nx,nz,w,d,h=q[:7];c=C[q[7]];D=math.hypot(x-K['x'],z-K['z'])
    if D>700:continue
    if c=='church' and 60<x<130: continue   # St Mary's stays
    if D<14 or near.query((x,z))[0]<8: n['centre']+=1;continue
    cut.append(dict(x=x,y=-z,nx=nx,ny=-nz,w=w,d=d,h=h,cls=c))
    big=w*d; 
    if D>330 or big<40 or min(w,d)<4 or near.query((x,z))[0]<11: n['gone']+=1;continue
    w2,d2=min(w,17.),min(d,9.5)
    i=int(np.argmin([abs(math.log(w2/t['w']))+(3 if (t.get('storeys',2)==1)!=(big<60) else 0)+r.random()*.35 for t in land.TYPES]));dx,dz=nz,-nx;sx,sy=w2/land.TYPES[i]['w'],d2/8.;sz=min(1.1,max(.85,(sx*sy)**.25));px,pz=x+nx*d2/2-dx*w2/2,z+nz*d2/2-dz*w2/2
    y=float(hz(np.array([x]),np.array([z]))[0]);P[i].append((px,-pz,y+.05,math.atan2(-dz,dx),sx,sy,sz));kept.append((x,z,w2))
for i,q in P.items(): q=np.array(q);land.matrices(q[:,:3],q[:,3],q[:,4],q[:,5],q[:,6]).tofile(f'{O}/SM_Type_{i:02d}.f32')
json.dump({f'SM_Type_{i:02d}':len(q) for i,q in sorted(P.items())},open(O+'/places.json','w'),indent=1);json.dump(cut,open(O+'/cut.json','w'))
print(n,{i:len(q) for i,q in sorted(P.items())},len(cut))
