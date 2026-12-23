# Downloads CC0 textures/HDRIs from Poly Haven into public/
import json,urllib.request,os,sys,concurrent.futures as cf
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'asset-fetch/1.0'}),timeout=60).read()
T={'asphalt':'asphalt_02','asphalt_worn':'worn_asphalt','cliff':'rock_face_03','forest':'forrest_ground_01','grass':'aerial_grass_rock','gravel':'gravel_floor_02','stonewall':'japanese_stone_wall','plaster':'yellow_plaster','plaster2':'worn_plaster_wall','plaster3':'red_plaster_weathered','paving':'cobblestone_floor_08','stone':'old_stone_wall','planks':'weathered_planks','roof':'clay_roof_tiles_02','concrete':'concrete_wall_008','leafy':'leafy_grass','path':'forest_ground_04','rock':'rock_wall_10'}
def tex(k):
    n=T[k]; f=json.loads(get('https://api.polyhaven.com/files/'+n))
    for m,s in (('Diffuse','c'),('nor_gl','n'),('arm','a')):
        if m not in f: print('no',m,n,list(f)[:12]); continue
        r='2k' if (k in('asphalt','paving','cliff') and s!='a') else '1k'
        open(f'{R}/tools/raw/{k}_{s}.jpg','wb').write(get(f[m][r]['jpg']['url']))
def hdr(p):
    k,n,r=p; f=json.loads(get('https://api.polyhaven.com/files/'+n)); open(f'{R}/tools/raw/hdri/{k}.hdr','wb').write(get(f['hdri'][r]['hdr']['url']))
def safe(f,a):
    try: f(a)
    except Exception as e: print('ERR',a,e)
with cf.ThreadPoolExecutor(8) as ex:
    for k in T: ex.submit(safe,tex,k)
    for p in (('golden','qwantani_sunset_puresky','2k'),('day','table_mountain_2_puresky','2k'),('overcast','kloofendal_overcast_puresky','1k'),('dusk','qwantani_dusk_2_puresky','1k')): ex.submit(safe,hdr,p)
