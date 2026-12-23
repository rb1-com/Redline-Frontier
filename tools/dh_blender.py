# Downhill bike: sorts the source model into moving parts, thins it out and bakes colour, roughness and metal into the vertices.
# Blender -b --factory-startup --python tools/dh_blender.py -- src/dh.glb out.glb tyre_faces detail
import bpy,sys,math,collections,bmesh
from mathutils import Vector,Matrix
A=sys.argv[sys.argv.index('--')+1:];SRC,OUT,TY,DET=A[0],A[1],int(A[2]),float(A[3])
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=SRC)
FY,Z0,XC=.5555,.007,.0235
# look: colour, roughness, metal. 'paint' colours are swapped in the game
L={'primrary_frame':((.16,.035,.12),.28,.15),'secondary_frame':((.80,.78,.84),.3,.1),'fork':((.012,.012,.018),.3,.25),'stanchion':((.62,.42,.17),.16,.95),'shock':((.05,.05,.06),.35,.7),'black':((.014,.014,.018),.42,.35),'rubber':((.018,.018,.020),.88,0),'grip':((.022,.02,.026),.85,0),'seat':((.02,.02,.024),.7,0),'steel':((.55,.55,.58),.28,1),'dark':((.10,.10,.115),.35,.9),'hub':((.22,.10,.34),.25,.9),'rim':((.018,.018,.022),.32,.4),'spoke':((.32,.32,.35),.3,1),'chain':((.30,.29,.28),.38,1),'art':((.70,.66,.76),.4,.05)}
parts=collections.defaultdict(lambda:[[],[],[]])  # name -> verts, faces, look per face
def put(p,look,V,F):
    P=parts[p];b=len(P[0]);P[0].extend(V);P[1].extend([tuple(i+b for i in f) for f in F]);P[2].extend([look]*len(F))
tyre={'F':[],'R':[]}
for o in [o for o in bpy.data.objects if o.type=='MESH']:
    mats=[m.name for m in o.data.materials if m]
    if o.name.startswith('Cube') or not mats or mats[0] in('tire_art','front_logo','rim_art'):continue
    mn=mats[0];me=o.data;M=o.matrix_world;co=[M@v.co for v in me.vertices]
    # weld split vertices
    key={};mp=[0]*len(co);V=[]
    for i,p in enumerate(co):
        k=(round(p.x,5),round(p.y,5),round(p.z,5))
        if k not in key:key[k]=len(V);V.append(p)
        mp[i]=key[k]
    par=list(range(len(V)))
    def f(a):
        while par[a]!=a:par[a]=par[par[a]];a=par[a]
        return a
    FF=[]
    for q in me.polygons:
        t=[]
        for i in q.vertices:
            j=mp[i]
            if j not in t:t.append(j)
        if len(t)<3:continue
        FF.append(t)
        for j in t[1:]:
            a,b=f(t[0]),f(j)
            if a!=b:par[a]=b
    G=collections.defaultdict(list)
    for t in FF:G[f(t[0])].append(t)
    for fs in G.values():
        ids=sorted({i for t in fs for i in t});ix={i:n for n,i in enumerate(ids)};P=[V[i] for i in ids]
        lo=[min(p[k] for p in P) for k in range(3)];hi=[max(p[k] for p in P) for k in range(3)];c=[(lo[k]+hi[k])/2 for k in range(3)];n=len(P);y,z=c[1],c[2];fr=y>.0;W='F' if fr else 'R';w='DH_w'+W.lower()
        F=[tuple(ix[i] for i in t) for t in fs];P=[Vector((-(p.x-XC),-(p.y-FY),p.z-Z0)) for p in P];big=max(hi[k]-lo[k] for k in range(3))
        if mn=='tires':tyre[W].append((P,F));continue
        if mn in('spokes','rims','rim_art','hubs'):put(w,{'spokes':'spoke','rims':'rim','rim_art':'art','hubs':'hub'}[mn],P,F);continue
        if mn=='brake_discs':put(w,'steel',P,F);continue
        if mn=='front_axel':put('DH_lo' if fr else 'DH_sw','dark',P,F);continue
        if mn=='brake_callipers':put('DH_st','black',P,F);continue
        if mn=='secondary_frame':put('DH_bd',mn,P,F);continue
        if mn=='primrary_frame':put('DH_sw' if hi[1]<-.2 and lo[1]<-.7 else 'DH_bd',mn,P,F);continue
        if mn=='seat_and_wires':
            if y>.1:put('DH_st','grip',P,F)
            else:put('DH_bd','seat',P,F)
            continue
        if mn=='suspension_metal':
            if y>.4:put('DH_lo','black',P,F)
            elif y>.12:put('DH_st','stanchion',P,F)
            elif y<-.5:put('DH_sw','black',P,F)
            elif z<.45 and big<.14 and abs(c[0]-XC)>.06:put('DH_cr','dark',P,F)
            elif z>.7:put('DH_bd','black',P,F)
            else:put('DH_bd','shock',P,F)
            continue
        if mn=='forks_and_kranks':
            if y>.2:put('DH_lo','fork',P,F)
            elif z>.5:put('DH_bd','dark',P,F)
            else:put('DH_cr','black',P,F)
            continue
        if mn=='handlebars':
            if z>.6:put('DH_st','black',P,F)
            elif big>.4:put('DH_sw','chain',P,F)
            elif z<.45 and y>-.34:put('DH_cr','dark',P,F)
            else:put('DH_bd','dark',P,F)
def mesh(name,V,F):
    me=bpy.data.meshes.new(name);me.from_pydata(V,[],F);me.validate();o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def dec(o,r):
    if r>=1:return
    m=o.modifiers.new('d','DECIMATE');m.ratio=r;bpy.context.view_layer.objects.active=o;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.ops.object.modifier_apply(modifier='d')
for o in list(bpy.data.objects):bpy.data.objects.remove(o)
for W,L_ in tyre.items():
    V=[];F=[]
    for P,f_ in L_:
        b=len(V);V+=P;F+=[tuple(i+b for i in t) for t in f_]
    o=mesh('t'+W,V,F);dec(o,TY/len(o.data.polygons));put('DH_w'+W.lower(),'rubber',[v.co.copy() for v in o.data.vertices],[tuple(q.vertices) for q in o.data.polygons]);bpy.data.objects.remove(o)
# thin each look on its own, so small parts survive
KEEP={'spoke':.12,'hub':.12,'steel':.10,'rim':.5,'art':.3,'fork':.6,'chain':.22,'dark':.3,'black':.42,'grip':.32,'seat':.4,'primrary_frame':.75,'secondary_frame':1,'stanchion':1,'shock':.55,'rubber':1}
sc=bpy.context.scene;tot=0
for name,(V,F,K) in parts.items():
    obs=[]
    for look in sorted(set(K)):
        ids={};v2=[];f2=[]
        for t,k in zip(F,K):
            if k!=look:continue
            for i in t:
                if i not in ids:ids[i]=len(v2);v2.append(V[i])
            f2.append(tuple(ids[i] for i in t))
        o=mesh(name+look,v2,f2);dec(o,min(1,KEEP[look]*(1 if look=='rubber' else DET)));me=o.data;c,r,m=L[look]
        ca=me.color_attributes.new('Color','FLOAT_COLOR','CORNER');uv=me.uv_layers.new(name='UVMap')
        for i in range(len(me.loops)):ca.data[i].color=(*c,1);uv.data[i].uv=(r,m)
        for q in me.polygons:q.use_smooth=True
        me.set_sharp_from_angle(angle=math.radians(50 if look=='rubber' else 38));obs.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]
    if len(obs)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;o.name=name;o.data.name=name;n=sum(len(q.vertices)-2 for q in o.data.polygons);tot+=n
    B=[o.matrix_world@Vector(c) for c in o.bound_box];print('PART',name,n,[round(min(p[k] for p in B),3) for k in range(3)],[round(max(p[k] for p in B),3) for k in range(3)])
print('TOTAL',tot);mat=bpy.data.materials.new('dh');mat.use_nodes=True
nt=mat.node_tree;bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='Color';nt.links.new(vc.outputs[0],bs.inputs['Base Color'])
for o in bpy.data.objects:
    o.data.materials.clear();o.data.materials.append(mat)
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
