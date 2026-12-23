// Car-to-car contact. Each player's own machine moves only its own car, so both sides take their half of the bump.
const C0=[1.35,0,-1.35],R0=.92;
// are two machines touching, with a little reach added?
export function touch(a,b,reach=.4){const C=a.s.seg||C0,R=a.s.rad||R0;if(Math.abs(a.p[1]-b.p[1])>1.8)return false;const dir=q=>[2*(q[0]*q[2]+q[1]*q[3]),1-2*(q[0]*q[0]+q[1]*q[1])],u=dir(a.q),v=dir(b.q);for(const i of C)for(const j of C)if(Math.hypot(a.p[0]+u[0]*i-b.p[0]-v[0]*j,a.p[2]+u[1]*i-b.p[2]-v[1]*j)<R*2+reach)return true;return false}
// solid: the other car is driven by the computer and does not give way, so this one takes the whole push
export function bump(c,o,solid){let hit=0;const C=c.s.seg||C0,R=c.s.rad||R0;const f=c.fwd,q=o.q;const ox=2*(q[0]*q[2]+q[1]*q[3]),oz=1-2*(q[0]*q[0]+q[1]*q[1]);if(Math.abs(o.p[1]-c.p[1])>1.6||(o.p[0]-c.p[0])**2+(o.p[2]-c.p[2])**2>36)return 0;
 for(const a of C)for(const b of C){const rx=f[0]*a,rz=f[2]*a,dx=c.p[0]+rx-o.p[0]-ox*b,dz=c.p[2]+rz-o.p[2]-oz*b,d=Math.hypot(dx,dz);if(d>=R*2||d<1e-4)continue;const nx=dx/d,nz=dz/d,pen=R*2-d;{const k=Math.min(pen*(solid?.55:.25),.3);c.p[0]+=nx*k;c.p[2]+=nz*k}
  const vx=c.v[0]+c.w[1]*rz-o.v[0],vz=c.v[2]-c.w[1]*rx-o.v[2],vn=vx*nx+vz*nz;if(vn>=0)continue;const rn=rz*nx-rx*nz,K=1/c.s.m+rn*rn/c.s.I[1];const j=-1.15*vn/K*(solid?.8:.5);c.v[0]+=nx*j/c.s.m;c.v[2]+=nz*j/c.s.m;c.w[1]+=rn*j/c.s.I[1]*.6;hit=Math.max(hit,-vn)}return hit}
