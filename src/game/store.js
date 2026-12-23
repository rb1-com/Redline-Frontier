const K='redline.v2';const D={name:'Driver',car:'kestrel',paint:{rf180:0,strada:0,kestrel:0,solenne:0,mx250:0},best:{},friends:{},xp:0,cr:0,up:{},st:{races:0,wins:0,dist:0,time:0,drift:0,air:0,jumps:0,falls:0,top:0},ch:{},log:[],dh:{},set:{quality:'auto',volume:.6,auto:true,driftAssist:true,abs:true,tc:false,units:'km/h',motion:1,steady:false,bikeCam:.5}};
let s;try{s=JSON.parse(localStorage.getItem(K))}catch{}
export const S={...structuredClone(D),...(s||{})};S.set={...D.set,...S.set};S.paint={...D.paint,...S.paint};S.st={...D.st,...S.st};
// the circuits were rebuilt: ghosts from the old roads no longer fit them, so only their times are kept, in S.old
if(S.geo!==3){for(const n of['best','friends'])for(const k in S[n])if(/^(skyline|lagoon|twins|docks|works)\|/.test(k)){if(n==='best')(S.old||(S.old={}))[k]={time:S[n][k].time,score:S[n][k].score,pos:S[n][k].pos};delete S[n][k]}S.geo=3}
delete S.street;if(!['kestrel','solenne','rf180','strada'].includes(S.car))S.car='kestrel';
export function save(){try{localStorage.setItem(K,JSON.stringify(S));return true}catch{return false}}
export const bestKey=(r,m)=>r+'|'+m;
export const better=(m,a,b)=>!b||(m==='drift'?a.score>b.score:m==='race'?(a.pos<b.pos||a.pos===b.pos&&a.time<b.time):a.time<b.time);
