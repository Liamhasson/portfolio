// Puts a real screen onto the blank one in a photo. The blank grey is found by flood fill from a seed, its four edges fitted as
// lines, the screen warped to their corners, and shown only where the grey was (so hands, notch and corners stay in front).
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(process.cwd()+'/')('playwright');
const [photo,screen,out,cfg]=process.argv.slice(2); const o=JSON.parse(cfg);
const url=f=>`data:image/${f.endsWith('jpg')?'jpeg':'png'};base64,${fs.readFileSync(f).toString('base64')}`;
const b=await chromium.launch({channel:'chrome',headless:true}); const p=await b.newPage();
await p.setContent('<canvas id=c></canvas>');
const r=await p.evaluate(async([ph,sc,o])=>{
 const load=async u=>{const i=new Image();i.src=u;await i.decode();return i}; const A=await load(ph),S=await load(sc);
 const [cx,cy,cw,ch]=o.crop, k=o.k, W=Math.round(cw*k),H=Math.round(ch*k);
 const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}; const c=mk(W,H),g=c.getContext('2d',{willReadFrequently:true}); g.imageSmoothingQuality='high'; g.drawImage(A,cx,cy,cw,ch,0,0,W,H);
 const img=g.getImageData(0,0,W,H),d=img.data; const sx=Math.round((o.seed[0]-cx)*k),sy=Math.round((o.seed[1]-cy)*k);
 const s0=(sy*W+sx)*4,ref=[d[s0],d[s0+1],d[s0+2]]; const near=i=>Math.max(Math.abs(d[i*4]-ref[0]),Math.abs(d[i*4+1]-ref[1]),Math.abs(d[i*4+2]-ref[2]));
 const M=new Uint8Array(W*H),st=[sy*W+sx]; M[st[0]]=1; while(st.length){const i=st.pop(),x=i%W;for(const n of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(n>=0&&n<W*H&&!M[n]&&near(n)<o.tol){M[n]=1;st.push(n)}}
 // edge points per side, straight middle parts only
 const T=[],B=[],L=[],R=[]; let x0=W,x1=0,y0=H,y1=0; for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(M[y*W+x]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 const [t0,t1]=o.tx,[b0,b1]=o.bx,[l0,l1]=o.ly,[r0,r1]=o.ry; const lx=f=>Math.round(x0+(x1-x0)*f),lyy=f=>Math.round(y0+(y1-y0)*f);
 for(let x=lx(t0);x<lx(t1);x++){let y=y0;while(y<H&&!M[y*W+x])y++;T.push([x,y])} for(let x=lx(b0);x<lx(b1);x++){let y=y1;while(y>0&&!M[y*W+x])y--;B.push([x,y+1])}
 for(let y=lyy(l0);y<lyy(l1);y++){let x=x0;while(x<W&&!M[y*W+x])x++;L.push([x,y])} for(let y=lyy(r0);y<lyy(r1);y++){let x=x1;while(x>0&&!M[y*W+x])x--;R.push([x+1,y])}
 const fit=(P,h)=>{let l;for(let q=0;q<6;q++){const u=P.map(a=>h?a[0]:a[1]),v=P.map(a=>h?a[1]:a[0]),n=P.length,mu=u.reduce((a,b)=>a+b)/n,mv=v.reduce((a,b)=>a+b)/n;let X=0,Y=0;u.forEach((a,i)=>{X+=(a-mu)*(v[i]-mv);Y+=(a-mu)**2});const m=X/Y,c0=mv-m*mu;l=[m,c0];const e=P.map((_,i)=>Math.abs(v[i]-m*u[i]-c0)),s=[...e].sort((a,b)=>a-b)[Math.floor(n*.7)]+.6;P=P.filter((_,i)=>e[i]<=s*1.5)}return l};
 const t=o.top?(([[a,b],[c,e]])=>{const m=(e-b)/(c-a);return [m,(b-cy)*k-m*(a-cx)*k]})(o.top):fit(T,1),bo=fit(B,1),l=fit(L,0),rr=fit(R,0),X=(h,v)=>{const y=(h[0]*v[1]+h[1])/(1-h[0]*v[0]);return [v[0]*y+v[1],y]}; const Q=o.quad?o.quad.map(([x,y])=>[(x-cx)*k,(y-cy)*k]):[X(t,l),X(t,rr),X(bo,rr),X(bo,l)];
 if(o.fill){const side=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!M[i]&&d[i*4+1]>o.fill&&Q.every((q,n)=>side(q,Q[(n+1)%4],x,y)>0))M[i]=1}}
 // or the mask is a drawn outline (photo px), where something soft, like a sleeve, covers the screen
 if(o.clip){const R=o.clip.map(([x,y])=>[(x-cx)*k,(y-cy)*k]);for(let y=0;y<H;y++)for(let x=0;x<W;x++)M[y*W+x]=R.every((q,n)=>{const z=R[(n+1)%R.length];return (z[0]-q[0])*(y-q[1])-(z[1]-q[1])*(x-q[0])>0})?1:0}
 // homography from the photo to any four points
 const homo=src=>{const m=[],V=[]; Q.forEach(([x,y],i)=>{const [u,v]=src[i];m.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]);V.push(u,v)});
 for(let i=0;i<8;i++){let z=i;for(let j=i;j<8;j++)if(Math.abs(m[j][i])>Math.abs(m[z][i]))z=j;[m[i],m[z]]=[m[z],m[i]];[V[i],V[z]]=[V[z],V[i]];for(let j=0;j<8;j++)if(j!==i){const f=m[j][i]/m[i][i];for(let c=i;c<8;c++)m[j][c]-=f*m[i][c];V[j]-=f*V[i]}} return V.map((v,i)=>v/m[i][i])};
 // "island": the photo's phone has an old notch. The screen fills it, and one Dynamic Island is drawn in its place, in the notch's own black.
 // Measured on a 393 x 852 screen, so it sits the same on every phone and covers the one in the app's screenshot
 const U=homo([[0,0],[393,0],[393,852],[0,852]]),unit=(x,y)=>{const w=U[6]*x+U[7]*y+1;return [(U[0]*x+U[1]*y+U[2])/w,(U[3]*x+U[4]*y+U[5])/w]};
 // "flat": a laptop's notch, filled by the screen, since a web page never runs behind one
 if(o.flat)for(let y=0;y<H;y++)for(let x=0;x<W;x++){const [u,v]=unit(x,y);if(v>=0&&v<70&&u>120&&u<273)M[y*W+x]=1}
 const pill=(x,y)=>{const [u,v]=unit(x,y),dx=Math.max(0,Math.abs(u-196.5)-44.5),dy=v-29;return dx*dx+dy*dy<18.6*18.6}; let ink=[8,10,11];
 if(o.island){const tone=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const [u,v]=unit(x,y);if(v>=0&&v<62&&u>70&&u<323){const i=y*W+x;if(!M[i]&&v>8&&v<22&&u>150&&u<243)tone.push([d[i*4],d[i*4+1],d[i*4+2]]);M[i]=1}} if(tone.length)ink=ink.map((v,c)=>Math.min(v+6,tone.map(t=>t[c]).sort((a,b)=>a-b)[tone.length>>1]))}
 // inverse homography, supersampled
 const [sX,sY,sW,sH]=o.from||[0,0,S.width,S.height]; const sc2=mk(S.width,S.height),sg=sc2.getContext('2d'); sg.drawImage(S,0,0); const sd=sg.getImageData(0,0,S.width,S.height).data;
 const h=homo(o.src||[[sX,sY],[sX+sW,sY],[sX+sW,sY+sH],[sX,sY+sH]]);
 // "bars": signal and wifi beside the battery, for a screenshot that only has the battery
 const bars=mk(1179,180),bg=bars.getContext('2d');if(o.bars){bg.scale(3,3);bg.fillStyle=bg.strokeStyle=o.bars;[[293,4.5],[297.6,7],[302.2,9.7],[306.8,12.2]].forEach(([x,h])=>bg.fillRect(x,32-h,3,h));bg.lineWidth=2;for(const w of [9,5.2]){bg.beginPath();bg.arc(323,31,w,-2.3,-.84);bg.stroke()}bg.beginPath();bg.arc(323,30.4,1.6,0,7);bg.fill()} const bd=bg.getImageData(0,0,1179,180).data;
 const at=(x,y)=>{const q=raw(x,y);if(!o.bars)return q;const [a,e]=unit(x,y),X=Math.round(a*3),Y=Math.round(e*3);if(X<0||Y<0||X>1178||Y>179)return q;const i=(Y*1179+X)*4,t=bd[i+3]/255;return q.map((v,c)=>v*(1-t)+bd[i+c]*t)};
 const raw=(x,y)=>{const w=h[6]*x+h[7]*y+1,u=Math.max(0,Math.min(S.width-1,(h[0]*x+h[1]*y+h[2])/w)),v=Math.max(0,Math.min(S.height-1,(h[3]*x+h[4]*y+h[5])/w)),i=(Math.round(v)*S.width+Math.round(u))*4;return [sd[i],sd[i+1],sd[i+2]]};
 let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647-.5}; const N=5,F=o.feather;
 // softened mask, grown a touch to cover the grey rim
 for(let q=0;q<o.dilate;q++){const C=M.slice();for(let i=W;i<W*H-W;i++)if(!C[i]&&(C[i-1]||C[i+1]||C[i-W]||C[i+W]))M[i]=1}
 // "round": corners of a phone screen, for a photo whose blank screen had square ones
 if(o.round)for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!M[i])continue;const [u,v]=unit(x,y),a=Math.max(0,o.round-u,u-393+o.round),e=Math.max(0,o.round-v,v-852+o.round);if(a*a+e*e>o.round**2)M[i]=0}
 const G=new Float32Array(W*H); for(let y=0;y<H;y++)for(let x=0;x<W;x++){let a=0,n=0;for(let j=-F;j<=F;j++)for(let i=-F;i<=F;i++){const X=x+i,Y=y+j;if(X<0||Y<0||X>=W||Y>=H)continue;a+=M[Y*W+X];n++}G[y*W+x]=Math.min(1,a/n*o.grow)}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=G[y*W+x];if(!a)continue;let q=[0,0,0],isl=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=x+(i+.5)/N*o.soft-(o.soft-1)/2,Y=y+(j+.5)/N*o.soft-(o.soft-1)/2;if(o.island&&pill(X,Y)){isl++;continue}const z=at(X,Y);q=q.map((v,c)=>v+z[c])} const seen=N*N-isl; isl/=N*N; if(seen)q=q.map(v=>v/seen);
  const n=rnd()*o.grain,i=(y*W+x)*4,gy=q[0]*.3+q[1]*.59+q[2]*.11; for(let c=0;c<3;c++){const v=((gy+(q[c]-gy)*o.sat)*o.gain[c]+o.lift)*(1-isl)+ink[c]*isl+n*(1-isl*.7);d[i+c]=d[i+c]*(1-a)+v*a}}
 g.putImageData(img,0,0); return [c.toDataURL('image/png'),Q.map(q=>q.map(v=>+v.toFixed(1))),[W,H]];
},[url(photo),url(screen),o]);
fs.writeFileSync(out,Buffer.from(r[0].split(',')[1],'base64')); console.log(out,JSON.stringify(r[1]),r[2]); await b.close();
