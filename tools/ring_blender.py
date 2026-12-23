# Builds the stunt circuits in Blender: deck, girders, barriers, loop frames, columns, gantries, stands, valley floor.
# Run inside Blender: exec(open(path).read(),{'ROOT':project,'IDS':[...]})
import bpy,json,math,random
from mathutils import Vector as V
HALF=8.5
def col(name,rgb,rough=.6,metal=0,emit=None):
    m=bpy.data.materials.get('rc_'+name) or bpy.data.materials.new('rc_'+name);m.use_nodes=True
    b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED');b.inputs['Base Color'].default_value=(*rgb,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if emit:b.inputs['Emission Color'].default_value=(*rgb,1);b.inputs['Emission Strength'].default_value=emit
    return m
class M: # simple mesh collector; faces never share corners across hard edges
    def __init__(s):s.v=[];s.f=[];s.u=[]
    def strip(s,rows,us,vs,ref=None):# ref: a point inside the solid for each row, so faces always look outwards
        k=len(s.v);n=len(rows[0])
        for r in rows:s.v+=r
        for a in range(len(rows)-1):
            for b in range(n-1):
                i=k+a*n+b;f=(i,i+1,i+n+1,i+n);u=((us[a],vs[b]),(us[a],vs[b+1]),(us[a+1],vs[b+1]),(us[a+1],vs[b]))
                if ref:
                    p=[s.v[q] for q in f];nn=(p[2]-p[0]).cross(p[3]-p[1])
                    if nn.dot((p[0]+p[1]+p[2]+p[3])/4-(ref[a]+ref[a+1])/2)<0:f=f[::-1];u=u[::-1]
                s.f.append(f);s.u.append(u)
    def quad(s,p,uv=None):
        k=len(s.v);s.v+=p;s.f.append(tuple(range(k,k+len(p))));s.u.append(tuple(uv or [(0,0),(1,0),(1,1),(0,1)][:len(p)]))
    def tube(s,a,b,r,n=6,r2=None):
        d=(b-a);L=d.length
        if L<.05:return
        d/=L;x=d.orthogonal().normalized();y=d.cross(x);r2=r if r2 is None else r2;rows=[]
        for p,q in((a,r),(b,r2)):rows.append([p+(x*math.cos(t*2*math.pi/n)+y*math.sin(t*2*math.pi/n))*q for t in range(n+1)])
        s.strip([[rows[0][i],rows[1][i]] for i in range(n+1)],[i/n for i in range(n+1)],[0,L/2],[(a+b)/2]*(n+1))
    def box(s,c,x,y,z):# half-axis vectors
        P=[c+x*i+y*j+z*k for i in(-1,1) for j in(-1,1) for k in(-1,1)]
        for q in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)):
            a=(P[q[1]]-P[q[0]]).length;b=(P[q[2]]-P[q[1]]).length;p=[P[i] for i in q];fl=(p[2]-p[0]).cross(p[3]-p[1]).dot((p[0]+p[2])/2-c)<0;uv=[(0,0),(a,0),(a,b),(0,b)];s.quad(p[::-1] if fl else p,uv[::-1] if fl else uv)
    def make(s,name,mat,coll,smooth=True):
        if not s.f:return
        me=bpy.data.meshes.new(name);me.from_pydata([(p.x,-p.z,p.y) for p in s.v],[],s.f);uv=me.uv_layers.new(name='UVMap').data;i=0
        for q in s.u:
            for t in q:uv[i].uv=t;i+=1
        me.polygons.foreach_set('use_smooth',[smooth]*len(me.polygons));me.materials.append(mat);me.validate();me.update();o=bpy.data.objects.new(name,me);coll.objects.link(o);return o
def build(d,scene):
    random.seed(4);cid=d['id'];old=bpy.data.collections.get('ring_'+cid)
    if old:
        for o in list(old.objects):
            me=o.data;bpy.data.objects.remove(o)
            if me and me.users==0:bpy.data.meshes.remove(me)
        bpy.data.collections.remove(old)
    co=bpy.data.collections.new('ring_'+cid);scene.collection.children.link(co);n=d['n']
    g=lambda A,i:V(d[A][(i%n)*3:(i%n)*3+3]);C=[g('C',i) for i in range(n)];T=[g('T',i) for i in range(n)];N=[g('N',i) for i in range(n)];L=[g('L',i) for i in range(n)];F=d['F'];K=d['K'];kn=d['kn']
    H,gx,gz,gs,x0,z0=d['H'],d['gx'],d['gz'],d['gs'],d['x0'],d['z0']
    def floor(x,z):
        u=min(max((x-x0)/gs,0),gx-1.01);v=min(max((z-z0)/gs,0),gz-1.01);i,j=int(u),int(v);a,b=u-i,v-j;q=lambda i,j:H[j*gx+i];return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b
    mats={'road':col('road',(.05,.05,.055),.85),'line':col('line',(.72,.70,.74),.6),'kerb':col('kerb',(.42,.34,.55),.6),'steel':col('steel',(.13,.14,.21),.5,.35),'trim':col('trim',(.58,.56,.63),.45,.3),'conc':col('conc',(.38,.38,.40),.85),'pad':col('pad',(.62,.50,.86),.4,0,1.2),'rose':col('rose',(.50,.20,.36),.55),'seat':col('seat',(.22,.21,.34),.7),'land':col('land',(.12,.17,.07),1),'glow':col('glow',(1,.9,.8),.5,0,3)}
    pt=lambda i,t,h:C[i%n]+L[i%n]*t+N[i%n]*h
    P=8;B={}
    def m(k,i):
        q=(k,min(P-1,int((i%n)*P/n)));return B.setdefault(q,M())
    # stations: dense where the road bends, sparse where it is straight
    st=[];last=-99
    for i in range(n+1):
        j=i%n;bend=max(abs(K[j]),abs(kn[j]));tw=(N[j]-N[(j+3)%n]).length;step=1 if F[j]==2 else 2 if bend>.004 or tw>.012 else 4
        cut=i%(max(1,round(n/P)))==0 or F[j]!=F[(j-1)%n] or F[j]!=F[(j+1)%n]
        if i-last>=step or cut or i==n:st.append(i);last=i
    runs=[]
    cur=[]
    for a in st:
        if F[a%n]==1:
            if len(cur)>1:runs.append(cur)
            cur=[];continue
        cur.append(a)
        if len(cur)>1 and int((a%n)*P/n)!=int(((cur[0])%n)*P/n):runs.append(cur);cur=[a]
    if len(cur)>1:runs.append(cur)
    prof=[(HALF+.32,.02),(HALF+.32,-.62),(4.4,-1.55),(-4.4,-1.55),(-HALF-.32,-.62),(-HALF-.32,.02)]
    for r in runs:
        k=r[len(r)//2];us=[a*2 for a in r];ts=[HALF,HALF/2,0,-HALF/2,-HALF]
        m('road',k).strip([[pt(a,t,0) for t in ts] for a in r],us,ts)
        for q in range(5):
            a0,a1=prof[q],prof[q+1];m('steel',k).strip([[pt(a,*a0),pt(a,*a1)] for a in r],us,[0,1],[pt(a,0,-.7) for a in r])
        loop=F[k%n]==2
        for sd in(1,-1):
            if loop:
                bp=[(HALF-.02,0),(HALF-.02,.42),(HALF+.3,.42),(HALF+.3,0)];mk='trim'
            else:
                bp=[(HALF-.16,0),(HALF-.10,.22),(HALF+.06,.86),(HALF+.26,.86),(HALF+.32,0)];mk='conc'
            for q in range(len(bp)-1):
                a0,a1=bp[q],bp[q+1]
                row=[[pt(a,sd*a0[0],a0[1]),pt(a,sd*a1[0],a1[1])] for a in r]
                m(mk,k).strip(row,us,[0,.7],[pt(a,sd*(HALF+.12),.3) for a in r])
            e_=.09 if d.get('neon') else .045
            if not loop: # steel handrail on the wall
                for hh in(1.12,):
                    for a,b in zip(r[:-1],r[1:]):
                        m('trim',k).strip([[pt(e,sd*(HALF+.10),hh+e_),pt(e,sd*(HALF+.22),hh+e_)] for e in(a,b)],[0,1],[0,1],[pt(e,sd*(HALF+.16),hh) for e in(a,b)]);m('trim',k).strip([[pt(e,sd*(HALF+.10),hh-e_),pt(e,sd*(HALF+.10),hh+e_)] for e in(a,b)],[0,1],[0,1],[pt(e,sd*(HALF+.16),hh) for e in(a,b)])
    # caps where the road stops for a jump
    for i in range(n):
        for a,b,s in((i,i+1,1),(i+1,i,-1)):
            if F[a%n]!=1 and F[b%n]==1:
                p=[pt(a,*q) for q in prof];p=p if s<0 else p[::-1];m('rose',a).quad(p,[(0,0)]*6)
                for sd in(1,-1):m('trim',a).box(pt(a,sd*(HALF+.1),.9),L[a%n]*.28,N[a%n]*.95,T[a%n]*.28)
    # kerbs in the corners
    for i in range(0,n,1):
        if abs(K[i])>.007 and F[i]==0 and F[(i+1)%n]==0:
            sd=1 if K[i]>0 else -1;kk='kerb' if i%2 else 'line'
            row=[[pt(a,sd*(HALF-.18),.045),pt(a,sd*(HALF-1.0),.012)] for a in(i,i+1)]
            if sd<0:row=[[y,x] for x,y in row]
            m(kk,i).strip(row,[0,1],[0,1])
    # boost pads: chevrons pointing along the road
    for b in d['pads']:
        for c in range(6):
            i=int(b['s0']/2)+c*2-1
            for sd in(1,-1):
                q=[pt(i,0,.03)+T[i%n]*1.9,pt(i,sd*4.2,.03),pt(i,sd*4.2,.03)-T[i%n]*1.1,pt(i,0,.03)+T[i%n]*.8];m('pad',i).quad(q[::-1] if sd<0 else q)
        for sd in(1,-1):
            for i in(int(b['s0']/2)-2,int(b['s0']/2)+10):m('trim',i).box(pt(i,sd*(HALF+.12),1.5),L[i%n]*.1,N[i%n]*.75,T[i%n]*.1)
    # under-truss that carries loops and rolls
    for f in d['feat']:
        a,b=int(f['s0']/2),int(f['s1']/2)
        if f['t'] in('loop','roll'):
            pv=None
            for i in range(a,b+1,4):
                q=[pt(i,3.1,-1.5),pt(i,-3.1,-1.5),pt(i,0,-4.0)]
                k=m('steel',i);k.tube(q[0],q[2],.13);k.tube(q[1],q[2],.13)
                if pv:
                    k.tube(pv[2],q[2],.24,8);k.tube(pv[0],q[2],.1);k.tube(pv[1],q[2],.1)
                pv=q
        if f['t']=='loop':# banked concrete foot on both sides, so the loop stands on the ground instead of hanging over it
            for lo_,hi_ in((a-22,a+34),(b-34,b+22)):
                r=[i for i in range(lo_,hi_+1) if N[i%n].y>.86 and F[i%n]!=1]
                if len(r)<2:continue
                for sd in(1,-1):
                    row=[]
                    for i in r:
                        p=pt(i,sd*(HALF+.30),-.12);q=pt(i,sd*(HALF+3.6),-.12);q.y=min(p.y-.5,max(floor(q.x,q.z)-.5,p.y-5.5));row.append([p,q])
                    m('conc',a).strip(row,[i*2 for i in r],[0,4],[pt(i,0,-6) for i in r])
        def blocked(e,p,i):# does a leg from foot e to p cross the space cars use anywhere on the circuit
            near=[k for k in range(n) if (C[k].x-p.x)**2+(C[k].z-p.z)**2<6400]
            for q in range(0,38):
                w=e+(p-e)*(q/40)
                for k in near:
                    if min(abs(k-i),n-abs(k-i))<9:continue
                    d=w-C[k]
                    if abs(d.dot(T[k]))<2.6 and abs(d.dot(L[k]))<HALF+1.6 and -1.5<d.dot(N[k])<7:return True
            return False
        def foot(p,out,side,sd,i,o0,s0):# nearest foot position that keeps the leg clear of the road
            best=None
            for sp in range(0,46,3):
                for oq in range(-24,31,6):
                    e=p+out*(o0+oq)+side*sd*(s0+sp);e.y=floor(e.x,e.z)-1;cost=sp+abs(oq)*.8
                    if (best is None or cost<best[0]) and not blocked(e,p,i):best=(cost,e)
            return best and best[1]
        if f['t']=='loop':# four raking legs from the sides of the loop
            top=max(range(a,b),key=lambda i:C[i%n].y);mid=[a+(top-a)*q//100 for q in(62,84)]+[b-(b-top)*q//100 for q in(62,84)]
            for i in mid:
                p=pt(i,0,-4.0);out=-N[i%n];out.y=0
                if out.length<.01:continue
                out.normalize()
                for sd in(-1,1):
                    e=foot(p,out,L[i%n],sd,i,p.y*.34+3,9)
                    if e is None:print(cid,'no foot',i,sd);continue
                    m('steel',i).tube(e,p,.42,8,.26);m('conc',i).box(V((e.x,e.y+1,e.z)),V((1.3,0,0)),V((0,1,0)),V((0,0,1.3)))
        if f['t']=='roll':# hoops around the corkscrew, each on two legs
            for i in range(a+12,b-6,16):
                c=(C[a%n]+(C[b%n]-C[a%n])*((i-a)/(b-a)));ax=(C[b%n]-C[a%n]).normalized();lf=V((0,1,0)).cross(ax).normalized();up=ax.cross(lf);c=c+up*4.6;R=11.4;prev=None
                for q in range(25):
                    t=q*2*math.pi/24;p=c+(lf*math.cos(t)+up*math.sin(t))*R
                    if prev:m('trim' if q%6 else 'rose',i).tube(prev,p,.3,8)
                    prev=p
                j=pt(i,0,-4.0);m('steel',i).tube(j,c+(j-c).normalized()*R,.2)
                for sd in(-1,1):
                    p=c+(lf*sd*.72-up*.69)*R;e=foot(p,ax,lf,sd,i,0,3)
                    if e is None:print(cid,'no foot',i,sd);continue
                    m('conc',i).tube(e,p,.7,8,.45)
    # columns under the raised road
    step=13;i=0
    while i<n:
        j=i%n;c=C[j];gr=floor(c.x,c.z)
        if F[j]==0 and N[j].y>.86 and c.y-gr>3.2:
            clear=all(not(k!=j and (C[k].x-c.x)**2+(C[k].z-c.z)**2<110 and C[k].y<c.y-3.5) for k in range(0,n,2))
            if clear:
                for sd in(-1,1):
                    p=pt(j,sd*3.4,-1.6);e=V((p.x+L[j].x*sd*.5,gr-1.2,p.z+L[j].z*sd*.5));m('conc',j).tube(e,p,.72,10,.55)
                m('conc',j).box(pt(j,0,-1.75),L[j]*5.2,N[j]*.32,T[j]*.7)
        i+=step
    # start and finish: chequers, gantry, stands, light masts
    i0=int(d['s0']/2);
    for a in range(2):
        for q in range(17):
            if (a+q)%2==0:
                t=HALF-q;w=[pt(i0,t,.02)+T[i0]*(a),pt(i0,t-1,.02)+T[i0]*a,pt(i0,t-1,.02)+T[i0]*(a+1),pt(i0,t,.02)+T[i0]*(a+1)];m('line',i0).quad(w[::-1] if False else [w[0],w[1],w[2],w[3]])
    for q in range(8):
        i=i0-4-(q//2)*4;t=2.5 if q%2==0 else -2.5;m('line',i).quad([pt(i,t+1.3,.02)+T[i%n]*.9,pt(i,t-1.3,.02)+T[i%n]*.9,pt(i,t-1.3,.02)+T[i%n]*1.05,pt(i,t+1.3,.02)+T[i%n]*1.05])
    def gantry(i,mat,h=7.2):
        for sd in(-1,1):
            for o in(-.6,.6):m('steel',i).tube(pt(i,sd*(HALF+1.8),-2.8)+T[i%n]*o,pt(i,sd*(HALF+1.8),h)+T[i%n]*o,.14,6)
            for y in range(6):m('steel',i).tube(pt(i,sd*(HALF+1.8),-1+y*1.4)-T[i%n]*.6,pt(i,sd*(HALF+1.8),.4+y*1.4)+T[i%n]*.6,.06,5)
        for y in(h,h-1.5):
            for o in(-.6,.6):m('steel',i).tube(pt(i,-(HALF+1.8),y)+T[i%n]*o,pt(i,(HALF+1.8),y)+T[i%n]*o,.12,6)
        for q in range(8):m('steel',i).tube(pt(i,-(HALF+1.8)+q*((HALF+1.8)/4),h-1.5)-T[i%n]*.6,pt(i,-(HALF+1.8)*.75+q*((HALF+1.8)/4),h)-T[i%n]*.6,.06,5)
        m(mat,i).box(pt(i,0,h-.75)-T[i%n]*.72,L[i%n]*(HALF-.3),N[i%n]*.62,T[i%n]*.05)
    gantry(i0,'rose')
    # tunnels: side walls, a pitched roof with ribs, and two rows of lamps
    for f in d['feat']:
        if f['t']!='tunnel':continue
        a,b=int(f['s0']/2),int(f['s1']/2);r=list(range(a,b+1,2));r=r if r[-1]==b else r+[b];us=[q*2 for q in r]
        inn=[(HALF+.34,-.7),(HALF+.34,4.3),(HALF-2.6,6.6),(-HALF+2.6,6.6),(-HALF-.34,4.3),(-HALF-.34,-.7)];out_=[(HALF+1.1,-.7),(HALF+1.1,4.7),(HALF-2.3,7.4),(-HALF+2.3,7.4),(-HALF-1.1,4.7),(-HALF-1.1,-.7)]
        for q in range(5):
            m('steel',a+2).strip([[pt(k,*inn[q]),pt(k,*inn[q+1])] for k in r],us,[0,4],None)
            m('steel',a+2).strip([[pt(k,*inn[q+1]),pt(k,*inn[q])] for k in r],us,[0,4],None)
            m('conc',a+2).strip([[pt(k,*out_[q]),pt(k,*out_[q+1])] for k in r],us,[0,4],[pt(k,0,2) for k in r])
            for k in(r[0],r[-1]):
                m('rose',a+2).quad([pt(k,*inn[q]),pt(k,*inn[q+1]),pt(k,*out_[q+1]),pt(k,*out_[q])]);m('rose',a+2).quad([pt(k,*out_[q]),pt(k,*out_[q+1]),pt(k,*inn[q+1]),pt(k,*inn[q])])
        for k in range(a,b+1,3):
            for q in range(1,4):m('trim',a+2).tube(pt(k,*inn[q]),pt(k,*inn[q+1]),.16,6)
            for sd in(-1,1):m('trim',a+2).tube(pt(k,sd*(HALF+.3),.9),pt(k,sd*(HALF+.3),4.3),.16,6);m('glow',a+2).box(pt(k+1,sd*(HALF-3.1),6.42),L[k%n]*.22,N[k%n]*.05,T[k%n]*1.1)
    for f in d['feat']:gantry(int(f['s0']/2)-14,'seat' if f['t']!='jump' else 'kerb') if f['t']!='tunnel' else None
    neon=d.get('neon')
    for sd,o in(() if neon else((-1,6),(-1,30),(1,18))):# stepped stands with a thin roof
        i=(i0+o)%n;fw=T[i];lf=L[i]*sd;b=C[i]+lf*(HALF+7.5)
        for r in range(9):
            c=b+lf*(r*.95)+V((0,1.2+r*.55,0));m('conc',i).box(c-V((0,.6+r*.28,0)),lf*.475,V((0,.6+r*.28,0)),fw*19);m('seat',i).box(c+V((0,.28,0))+lf*.12,lf*.2,V((0,.24,0)),fw*18.4)
        for q in range(-2,3):m('steel',i).tube(b+lf*9+fw*q*9+V((0,0,0)),b+lf*9.6+fw*q*9+V((0,11,0)),.16,6);m('steel',i).tube(b+lf*9.6+fw*q*9+V((0,11,0)),b-lf*1.5+fw*q*9+V((0,9.4,0)),.12,6)
        m('trim',i).box(b+lf*4+V((0,10.35,0)),lf*5.7+V((0,.8,0)),V((0,.07,0)),fw*19.6)
    masts=[]
    i=6
    while i<n and not neon:
        if F[i]==0 and N[i].y>.9 and C[i].y<16:
            sd=1 if (i//40)%2 else -1;p=pt(i,sd*(HALF+2.7),0);gr=floor(p.x,p.z)
            if all((C[k].x-p.x)**2+(C[k].z-p.z)**2>58 for k in range(0,n,2)):
                e=V((p.x,C[i].y+10.5,p.z));m('steel',i).tube(V((p.x,gr-.5,p.z)),e,.17,6,.09);h=e-L[i]*sd*2.4+V((0,.25,0));m('steel',i).tube(e,h,.07,5);m('trim',i).box(h,L[i]*.55,V((0,.08,0)),T[i]*.24);masts.append([round(h.x,1),round(h.y,1),round(h.z,1)])
        i+=20
    for (k,p),q in B.items():q.make(f'{cid}_{k}_{p}',mats[k],co,smooth=True)
    # valley floor in tiles
    Q=6
    for a in range(Q):
        for b in range(Q):
            i0_,i1=a*(gx-1)//Q,(a+1)*(gx-1)//Q;j0,j1=b*(gz-1)//Q,(b+1)*(gz-1)//Q;t=M()
            rows=[[V((x0+i*gs,H[j*gx+i],z0+j*gs)) for i in range(i0_,i1+1)] for j in range(j0,j1+1)]
            t.strip([r[::-1] for r in rows][::-1] if False else rows,[z0+j*gs for j in range(j0,j1+1)],[x0+i*gs for i in range(i0_,i1+1)],[r[0]-V((0,900,0)) for r in rows]);o=t.make(f'{cid}_land_{a*Q+b}',mats['land'],co)
    json.dump(masts,open(f"{ROOT}/tools/raw/ring/{cid}_masts.json",'w'))
    tr=sum(len(o.data.polygons)*2 for o in co.objects);return cid,len(co.objects),tr
sc=bpy.data.scenes.get('Circuits') or bpy.data.scenes.new('Circuits')
for i in IDS:print(*build(json.load(open(f'{ROOT}/tools/raw/ring/{i}.json')),sc))
