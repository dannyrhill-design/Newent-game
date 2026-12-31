"""python row.py tavern 0: the shot list for shots.mjs with one portrait of each figure in that pub."""
import sys,json
sets={'tavern-settle':'stand','tavern-keeper':'bar','tavern-fireside':'stand','tavern-hearth-1':'bench','tavern-hearth-2':'bench','tavern-long-1':'bench','tavern-long-2':'bench','tavern-front-1':'bench','tavern-side-2':'bench','roadhouse-singer':'stand','roadhouse-guitar':'stand','roadhouse-keys':'stand','roadhouse-drums':'stand','roadhouse-floor':'stand','roadhouse-booth-1':'seat','roadhouse-booth-2':'seat','roadhouse-table-1':'seat','roadhouse-stool-1':'stool','roadhouse-barman':'bar','gastro-barman':'bar','gastro-floor':'stand','gastro-stool-1':'stool','gastro-stool-2':'stool','tavern-side-1':'bench','tavern-front-2':'bench','tavern-long-3':'bench','tavern-hearth-3':'bench','tavern-bar':'bar','roadhouse-booth-3':'seat','roadhouse-stool-2':'stool','roadhouse-corner':'stand','roadhouse-curtain':'stand','gastro-chef':'bar','gastro-burner':'stand'}
T={'tavern-hearth-1':(4.6,20),'tavern-long-1':(1.5,20),'tavern-side-2':(8.5,25),'tavern-long-2':(5.8,20),'tavern-settle':(1,15),'tavern-keeper':(8.5,15),'roadhouse-table-1':(12,20),'roadhouse-booth-1':(6.6,10),'roadhouse-barman':(9,20),'roadhouse-floor':(9,10),'roadhouse-stool-1':(5,25),'gastro-wall-1':(6,20),'gastro-wall-2':(4,15),'gastro-floor':(6.5,10),'gastro-middle-1':(10,20),'gastro-middle-2':(5,15),'roadhouse-singer':(6,15),'gastro-stool-1':(3,15)}
import glob,os
p=sys.argv[1]; n=int(sys.argv[2])
L=[]
for f in sorted(glob.glob(f'../out/{p}-*.glb')):
    f=os.path.basename(f)[:-4]
    if f.endswith('-far') : continue
    t,y=T.get(f,(2,20)); st=sets.get(f,'seat'); L.append(dict(f=f,t=t,set=st,bone='spine02',look=[0,.08,.1],dist=2.0 if 'orc' not in f else 2.4,yaw=y,pitch=6,size=[660,760]))
print(json.dumps(L[:n] if n else L))
