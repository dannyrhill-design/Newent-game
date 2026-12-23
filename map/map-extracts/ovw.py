import sys,time,os,json
import pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as fs
import pyarrow.parquet as pq
from concurrent.futures import ThreadPoolExecutor
from shapely import wkb
from shapely.geometry import mapping
theme,typ=sys.argv[1:3]
W,S,E,N=-2.4300,51.9170,-2.3790,51.9430
px=os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy')
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=px) if px else fs.S3FileSystem(anonymous=True,region='us-west-2')
t=time.time()
base=f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={typ}'
files=[f.path for f in s3.get_file_info(fs.FileSelector(base))]
def scan(p):
    f=pq.ParquetFile(s3.open_input_file(p)); m=f.metadata; out=[]
    idx={m.schema.column(i).path:i for i in range(m.num_columns)}
    for g in range(m.num_row_groups):
        rg=m.row_group(g); s=lambda c:rg.column(idx['bbox.'+c]).statistics
        if s('xmin').min<=E and s('xmax').max>=W and s('ymin').min<=N and s('ymax').max>=S: out.append(g)
    if not out: return []
    b=f.read_row_groups(out)
    bb=b['bbox'].combine_chunks()
    F=lambda k:pc.struct_field(bb,k)
    mask=pc.and_(pc.and_(pc.less_equal(F('xmin'),E),pc.greater_equal(F('xmax'),W)),pc.and_(pc.less_equal(F('ymin'),N),pc.greater_equal(F('ymax'),S)))
    return b.filter(mask).to_pylist()
rows=[r for l in ThreadPoolExecutor(32).map(scan,files) for r in l]
fe=[]
for r in rows:
    g=wkb.loads(r.pop('geometry')); fe.append(dict(type='Feature',geometry=mapping(g),properties=r))
json.dump(dict(type='FeatureCollection',features=fe),open(f'wide/{typ}.geojson','w'),default=str)
print(typ,len(files),'files',len(fe),'features',round(time.time()-t),'s')
