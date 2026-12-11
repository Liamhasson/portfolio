// Orbit engine. This is the v4 script (reference/orbit-v4.html) moved into a module.
// Drawing, springs, moods and timings are unchanged. New: settings object instead of page
// checkboxes, and hooks (pose, forces, target filters, pins, events) for the feature modules.
// Round 2 adds one more hook, setPlace: where he stands and how big he is. Without it he is
// exactly where round 1 put him.

import { eyeFor, blinkAt, dartAt, popFor } from './eyes.js';
import { FIELD_MAX, fieldPoint, webLines, depthLook, ACTS, actPoint } from './field.js';
import { applyFilters, sumForces, finite } from './hooks.js';
import { watchSize } from './size.js';
import { keepMath } from './words.js';

export const MOODS = ['calm','search','think','combo','explain','proud','sleep','wrong','focus','stuck','shelter','recovered'];
export const LINES = {
  calm:'Ready when you are.',
  search:'Checking what tripped you up last time.',
  think:'',     // quiet while she thinks: he says nothing (a stage direction here showed as text, bug B1)
  combo:"Okay, now you're just showing off.",
  explain:'Let me draw it for you.',
  proud:"Fine, you don't need me anymore.",
  sleep:'',     // asleep: nothing to say
  wrong:"I'd have picked that one too. It's a trap.",
  focus:"Let's slow down on this one.",
  stuck:"This one's tricky. Let me show you another way.",
  shelter:'Quick win first, then we come back to it.',
  recovered:'There it is. Told you that you had it.'
};

const BEING='#ff8a4c', FRONT='#ffa774', INK='#171a2e';
const ON=24;
const KEYS=['dx','dy','scale','roll','lookX','lookY','openL','openR','happy','ear','spread','smile','bounce','pitch','speed','breathAmp','breathRate'];
const NODES=[[-1,0.55],[-0.45,-0.2],[0.15,0.5],[0.75,-0.5],[1,0.35],[-0.1,-0.85],[0.55,0.95]];
const EDGES=[[0,1],[1,2],[2,4],[1,5],[5,3],[3,4],[2,6]];

const lerp=(a,b,k)=>a+(b-a)*k;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const win=(x,a,b,f)=>smooth((x-a)/f)*(1-smooth((x-b)/f));
function angDiff(a,b){let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d}

export function createOrbit({ canvas, lineEl, settings, reduceMotion = false }) {
  const c = canvas, ctx = c.getContext('2d');
  const reduce = reduceMotion;
  const W={}; MOODS.forEach(m=>W[m]=m==='calm'?1:0);
  let mood='calm', moodT=0, proudStyle='halo';
  let actName=null, actOpts=null, actT=0, actW=0, actEndT=null, actEndFrom=0, actPrevT=null, actPrevName=null, actPrevOpts=null, actXT=0;   // actPrevT: the act it restarted from, crossfaded out over 0.25 s   // actEndT: ended early, easing out from actEndFrom   // an act: a short sphere performance over the mood's (a cutout's, js/cutouts.js)
  let lineHold=0, heldLine=null; // heldLine: a line a feature set to stay (setLine without a time), until the next mood

  // ---------- hooks ----------
  const listeners={land:new Set(),mood:new Set(),frame:new Set()};
  const emit=(evt,data)=>{for(const fn of listeners[evt]){try{fn(data)}catch(e){console.warn('Orbit listener',evt,e)}}};
  const forces=new Set(), filters=new Set(), pins=new Map(), overlays=new Set();
  const pose={lean:0,squash:0,face:null,earRelax:0,look:null,turn:0,earSwing:0,spin:0,quiet:0}; // earSwing: radians added to both ears (+ = clockwise); spin: radians he turns around himself (motion's)
  // quiet (0..1, the class flow's): calmer while she thinks. Slower idle, less breath, bob and sway, no idle hops. 0 = round 1 exactly.
  let touchOwned=false;
  const geo={cw:0,ch:0,s:0,hx:0,hy:0,R:0};
  const visA=new Float32Array(ON), radA=new Float32Array(ON);

  // His line. Plain text, or (the class, 18 Nov 2026) parts on their own lines, each marked by its first
  // character: ^ a small note above (where it comes from, "Yes."), # the lead in bold, ~ a small aside
  // below; no mark: the body, lighter. lineText keeps what was set, so it can be compared and restored.
  let lineText='';
  const PARTS={'^':'pre','#':'lead','~':'aside'};
  function showLine(text){
    lineText=text==null?'':keepMath(String(text));
    if(!lineEl)return;
    if(!lineText.includes('\n')&&!PARTS[lineText[0]]){lineEl.textContent=lineText;if(lineEl.classList)lineEl.classList.remove('parts');return}
    lineEl.textContent='';if(lineEl.classList)lineEl.classList.add('parts');
    if(typeof document==='undefined'){lineEl.textContent=lineText.replace(/^[\^#~]/gm,'').replace(/\n/g,' ');return}
    for(const raw of lineText.split('\n')){
      if(!raw)continue;
      const kind=PARTS[raw[0]]||'body',t=PARTS[raw[0]]?raw.slice(1):raw;
      const sp=document.createElement('span');sp.className=kind;sp.textContent=t;lineEl.appendChild(sp);
    }
  }
  function setMood(m){mood=m;moodT=0;lineHold=0;heldLine=null;showLine(LINES[m]);emit('mood',{mood:m})}
  // M1 (task 7): change only his face and spheres, keep the line he is saying (a wrong answer's
  // explanation stays up while he goes back to calm).
  function setFace(m){if(!MOODS.includes(m))return;mood=m;moodT=0;emit('mood',{mood:m})}
  // a style changed while he's proud: the new spheres cross-fade from the old style's over 0.3 s (field)
  let prevStyle=null, styleT=1;
  // each mood's own clock for the field: a mood fading out carries on from where it was (never jumps to its end)
  const ftau={};
  function setProudStyle(s){if(s!==proudStyle&&W.proud>0.001){prevStyle=proudStyle;styleT=0}proudStyle=s;if(mood==='proud')moodT=0;else setMood('proud')}

  // A place a feature gives him: his centre in canvas CSS px, and his size as a multiple of round 1's
  // (where s is the smaller side of the stage). null = round 1: the centre of the stage, size ×1.
  // It is where he IS, not a target: js/place.js does the travelling and keeps him in view, so that
  // part can be tested frame by frame. Bad numbers are ignored; the centre can never leave the canvas.
  let place=null, floor=null;
  function setPlace(p){
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)){place=null;return}
    if(!place)place={x:0,y:0,scale:1};
    place.x=p.x;place.y=p.y;place.scale=Number.isFinite(p.scale)&&p.scale>0?clamp(p.scale,0.05,4):1;
  }

  let cw=0,ch=0;
  // re-measured only when the canvas box really changes (ResizeObserver, window resize as fallback).
  // Applied at the start of the next frame: setting c.width clears the canvas, and a ResizeObserver
  // runs after this frame's drawing, so applying it there would flash one blank frame.
  let newSize=null;
  function resize(sz){newSize=sz}
  function applySize(){const{width,height,dpr}=newSize;newSize=null;cw=width;ch=height;c.width=Math.round(cw*dpr);c.height=Math.round(ch*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}

  // soft bridge between two circles
  function goo(c1,r1,c2,r2,v,hs){
    const d=Math.hypot(c2[0]-c1[0],c2[1]-c1[1]); if(d>r1+r2*2.5||d<=Math.abs(r1-r2))return;
    let u1=0,u2=0;
    if(d<r1+r2){u1=Math.acos(clamp((r1*r1+d*d-r2*r2)/(2*r1*d),-1,1));u2=Math.acos(clamp((r2*r2+d*d-r1*r1)/(2*r2*d),-1,1))}
    const ab=Math.atan2(c2[1]-c1[1],c2[0]-c1[0]); const ms=Math.acos(clamp((r1-r2)/d,-1,1));
    const a1=ab+u1+(ms-u1)*v,a2=ab-u1-(ms-u1)*v,a3=ab+Math.PI-u2-(Math.PI-u2-ms)*v,a4=ab-Math.PI+u2+(Math.PI-u2-ms)*v;
    const p1=[c1[0]+r1*Math.cos(a1),c1[1]+r1*Math.sin(a1)],p2=[c1[0]+r1*Math.cos(a2),c1[1]+r1*Math.sin(a2)],p3=[c2[0]+r2*Math.cos(a3),c2[1]+r2*Math.sin(a3)],p4=[c2[0]+r2*Math.cos(a4),c2[1]+r2*Math.sin(a4)];
    let d2=Math.min(v*hs,Math.hypot(p1[0]-p3[0],p1[1]-p3[1])/(r1+r2)); d2*=Math.min(1,d*2/(r1+r2));
    const h1=r1*d2,h2=r2*d2;
    const q1=[p1[0]+h1*Math.cos(a1-Math.PI/2),p1[1]+h1*Math.sin(a1-Math.PI/2)],q2=[p2[0]+h1*Math.cos(a2+Math.PI/2),p2[1]+h1*Math.sin(a2+Math.PI/2)];
    const q3=[p3[0]+h2*Math.cos(a3+Math.PI/2),p3[1]+h2*Math.sin(a3+Math.PI/2)],q4=[p4[0]+h2*Math.cos(a4-Math.PI/2),p4[1]+h2*Math.sin(a4-Math.PI/2)];
    ctx.beginPath();ctx.moveTo(p1[0],p1[1]);ctx.bezierCurveTo(q1[0],q1[1],q3[0],q3[1],p3[0],p3[1]);ctx.lineTo(p4[0],p4[1]);ctx.bezierCurveTo(q4[0],q4[1],q2[0],q2[1],p2[0],p2[1]);ctx.closePath();ctx.fill();
  }

  // blob stretched along velocity, area kept
  function blob(x,y,r,vx,vy,s,stroke){
    const sp=Math.hypot(vx,vy); const st=1+Math.min(0.32,sp/s*0.45); const a=Math.atan2(vy,vx);
    ctx.beginPath();ctx.ellipse(x,y,r*st,r/st,a,0,Math.PI*2);stroke?ctx.stroke():ctx.fill();
  }

  // one wide triangle: soft fillets into the head, one rounded tip
  function drawEar(R,ang,h,w){
    ctx.save();ctx.rotate(ang);
    const th=Math.asin(Math.min(0.95,(w*1.45)/R)), bx=R*Math.cos(th), by=R*Math.sin(th);
    const cn=R*0.97, ax=R+h, e1=[lerp(cn,ax,0.3),lerp(-w,0,0.3)], rr=Math.min(w,h)*0.45;
    ctx.beginPath();ctx.moveTo(bx,-by);
    ctx.quadraticCurveTo(cn,-w,e1[0],e1[1]);
    ctx.arcTo(ax,0,e1[0],-e1[1],rr);
    ctx.lineTo(e1[0],-e1[1]);
    ctx.quadraticCurveTo(cn,w,bx,by);
    ctx.closePath();ctx.fill();ctx.restore();
  }

  // side: -1 left eye, +1 right eye. face: pose.face override (happy / squeeze / wide).
  function drawEye(x,y,r,open,lookX,lookY,happy,wz,side,face,t,E){
    wz=wz??1;ctx.fillStyle=INK;ctx.strokeStyle=INK;ctx.lineCap='round';ctx.lineJoin='round';
    if(face&&face.amount>0){
      if(face.kind==='happy')happy=Math.max(happy,face.amount);
      else if(face.kind==='wide'){const k=Math.min(1,face.amount);happy*=1-k;open=lerp(open,1.15,k);r*=1+0.14*k} // surprised: a little bigger and rounder, no blink
      else if(face.kind==='squeeze'&&happy<=0.55&&open>=0.12){
        // calm squint: his normal eye, smaller and flatter as the charge builds (amount 0 = unchanged)
        const a=clamp(face.amount,0,1),lk=1-0.6*a;
        ctx.beginPath();ctx.ellipse(x+lookX*r*0.42*wz*lk,y+lookY*r*0.42*lk,r*0.78*wz*(1-0.28*a),r*Math.max(0.12,open*(1-0.6*a)),0,0,Math.PI*2);ctx.fill();return;
      }
    }
    if(happy>0.55&&E)r*=EYE_BIG*E.size;   // expressive eyes: his happy arcs are bigger too
    if(happy>0.55){ctx.lineWidth=r*0.5;ctx.beginPath();ctx.ellipse(x,y+r*0.45,r*0.8*wz,r*0.8,0,Math.PI*1.18,Math.PI*1.82);ctx.stroke();return}
    if(open<0.12&&E)r*=EYE_BIG*E.size;   // expressive eyes: shut, the same size as open (no flicker as he blinks)
    if(open<0.12){ctx.lineWidth=r*0.42;ctx.beginPath();ctx.ellipse(x,y-r*0.1,r*0.62*wz,r*0.4,0,Math.PI*0.15,Math.PI*0.85);ctx.stroke();return}
    if(E){expressiveEye(x,y,r,open,lookX,lookY,wz,side,E,face);return}
    ctx.beginPath();ctx.ellipse(x+lookX*r*0.42*wz,y+lookY*r*0.42,r*0.78*wz,r*Math.max(0.08,open),0,0,Math.PI*2);ctx.fill();
  }

  // The expressive eye (js/eyes.js shapes; techniques from Anki's Cozmo and Vector): a bigger eye than
  // round 1's, cut to its lids (the top lid comes down and tilts: inner corners down is determined, one
  // lower is quizzical; the lower lid rises in a curve: a smiling squint). The lids are cut out of the
  // eye, never painted over it, so no seam shows. Flat ink, no highlight (Liam: a white spot read as
  // anime). It widens as it blinks, squashes a moment as it
  // darts, grows a touch on the side it looks to and when it looks up, and pops as some moods start.
  const EYE_BIG=1.2;
  function expressiveEye(x,y,r,open,lookX,lookY,wz,side,E,face){
    const wide=face&&face.kind==='wide'?Math.min(1,face.amount):0;
    const persp=(1+0.06*clamp(lookX,-1,1)*side)*(1-0.07*clamp(lookY,-1,1));
    const size=E.size*EYE_BIG*(1+(E.popNow||0))*persp;   // (surprise has already made r bigger)
    const rx=r*0.78*wz*size*(1+0.25*(E.blinkNow||0)), ry=r*Math.max(0.08,open)*size*(1-0.18*(E.dartNow||0));
    const ex=x+lookX*r*0.42*wz, ey=y+lookY*r*0.42;
    const lid=clamp(E.lidTop*(1-wide)+(side>0?E.asym:0)*(1-wide),0,0.6), big=rx*4+ry*4;
    ctx.save();
    // keep only what's below the top lid's line (the path is fixed where it's drawn, then clipped)
    if(lid>0.005){const ly=ey-ry+2*ry*lid,a=E.tilt*(side<0?1:-1);ctx.translate(ex,ly);ctx.rotate(a);ctx.beginPath();ctx.rect(-big,0,big*2,big);ctx.rotate(-a);ctx.translate(-ex,-ly);ctx.clip()}
    // and outside the lower lid's curve
    if(E.lidBot>0.01){const rb=rx*1.5;ctx.beginPath();ctx.rect(ex-big,ey-big,big*2,big*2);ctx.arc(ex,ey+ry+rb-2*ry*E.lidBot,rb,0,Math.PI*2,true);ctx.clip('evenodd')}
    ctx.beginPath();ctx.ellipse(ex,ey,rx,ry,0,0,Math.PI*2);ctx.fillStyle=INK;ctx.fill();
    ctx.restore();ctx.fillStyle=INK;
  }

  // ---------- per-mood face and head ----------
  function headFor(m,tau,t){
    const h={dx:0,dy:0,scale:1,roll:0,lookX:0,lookY:0,openL:1,openR:1,happy:0,ear:1,spread:0,smile:0.25,bounce:0,pitch:0,speed:0.55,breathAmp:1,breathRate:1};
    switch(m){
      case 'calm': h.lookX=Math.sin(t*0.7)*0.15; break;
      case 'search': h.lookX=Math.cos(P.scan)*0.7; h.lookY=Math.sin(P.scan)*0.25+0.1; h.openL=h.openR=0.95; h.ear=1.05; h.smile=0.1; h.speed=0.25; break;
      case 'think': h.lookX=-0.55; h.lookY=-0.6; h.roll=-0.05; h.openL=h.openR=0.85; h.ear=1.08; h.smile=0; h.pitch=0.12; h.speed=0.3; break;
      case 'combo': h.happy=1; h.ear=1.3; h.bounce=Math.abs(Math.sin(t*8))*0.45; h.smile=0.8; h.scale=1.02; h.speed=2.2; break;
      case 'explain': h.dx=-0.13; h.scale=0.9; h.lookX=0.7; h.lookY=0.25; h.ear=1.1; h.smile=0.3; h.speed=0.4; break;
      case 'proud': h.happy=1; h.ear=1.22; h.smile=1; h.speed=proudStyle==='burst'?0.8:0.35;
        h.bounce=proudStyle==='halo'?(Math.sin(t*2)*0.5+0.5)*0.35:Math.abs(Math.sin(t*5.5))*(proudStyle==='burst'?0.7:0.4); break;
      case 'wrong': {
        const glance=win(tau,0.25,1.05,0.15); h.lookX=0.75*glance; h.lookY=0.1;
        h.openL=0.92; h.openR=lerp(0.92,0.52,smooth(tau/0.35));
        h.roll=0.09*smooth(tau/0.3);
        const flick=Math.exp(-Math.pow((tau-0.2)/0.12,2)); h.spread=0.45*flick; h.ear=1-0.35*flick;
        h.smile=0.2;
        // expressive eyes: a curious "oh!" up at the question, never a half-shut side glance (reads as judging her)
        if(settings.eyes){h.openR=h.openL;h.lookX=0.2*glance;h.lookY=-0.45*smooth(tau/0.3)}
        break; }
      case 'focus': h.scale=1.07; h.dy=0.025; h.lookY=0.55; h.openL=h.openR=1.05; h.ear=1.1; h.spread=-0.12; h.smile=0; h.pitch=-0.12; h.speed=0.35; break;
      case 'stuck': h.dy=0.05; h.dx=0.05; h.scale=0.96; h.lookX=-0.65; h.lookY=0.1; h.openL=h.openR=0.8; h.roll=0.07; h.ear=0.85; h.spread=0.2; h.smile=0.1; h.pitch=-0.05; h.speed=0.3; break;
      case 'shelter': h.dy=0.04; h.scale=0.97; h.openL=h.openR=0.6; h.lookY=0.15; h.ear=0.9; h.spread=0.15; h.smile=0.45; h.pitch=-0.06; h.speed=0.18; break;
      case 'sleep': {const nod=Math.pow(Math.max(0,Math.sin(t*1.3)),10)*0.14; h.dy=0.06+nod*0.15; h.pitch=-0.2-nod; h.openL=h.openR=0.04; h.ear=0.7; h.spread=0.28; h.smile=0.15; h.speed=0.08; h.breathAmp=2.2; h.breathRate=0.5; h.lookY=0.3; break;}
      case 'recovered': h.happy=1; h.ear=1.4; h.smile=1;
        h.bounce=tau<1.3?Math.abs(Math.sin(t*7))*0.9:Math.abs(Math.sin(t*5))*0.45;
        h.scale=tau<0.9?1+0.05*Math.sin(tau*12):1.04; h.speed=lerp(2.4,0.9,smooth((tau-1)/2.5)); break;
    }
    return h;
  }

  // ---------- per-mood sphere layouts ----------
  function countFor(m){return {sleep:8,calm:10,search:14,think:8,combo:22,explain:7,wrong:10,focus:9,stuck:12,shelter:14,recovered:20,proud:proudStyle==='halo'?12:proudStyle==='burst'?18:16}[m]}
  function shapePt(kind,u){
    if(kind===0){const a=u*2*Math.PI-Math.PI/2;return[Math.cos(a),Math.sin(a)]}
    const n=kind===1?3:4, off=n===4?Math.PI/4:0, v=u*n, k=Math.floor(v)%n, f=v-Math.floor(v);
    const a0=k/n*2*Math.PI-Math.PI/2+off, a1=(k+1)/n*2*Math.PI-Math.PI/2+off;
    return[lerp(Math.cos(a0),Math.cos(a1),f)*1.15,lerp(Math.sin(a0),Math.sin(a1),f)*1.15];
  }
  function ringPt(a,G,mul,cy){const x=Math.cos(a)*G.rx*mul,y=Math.sin(a)*G.ry*mul;return{x:G.hx+x*Math.cos(G.tilt)-y*Math.sin(G.tilt),y:(cy??G.oy)+x*Math.sin(G.tilt)+y*Math.cos(G.tilt),z:Math.sin(a)}}
  function orbitPt(i,G,mul){const a=i*2.39996+P.orbit*(0.7+0.3*(i%3))*(i%2?1:-1);const p=ringPt(a,G,mul);p.uni=0;p.size=1;return p}

  function sphereFor(m,i,tau,G){
    const {s,R,hx,hy,t}=G; const n=countFor(m);
    if(i>=n) return{x:hx,y:hy,z:0,size:0,uni:0};
    switch(m){
      case 'calm': return orbitPt(i,G,1);
      case 'think': return orbitPt(i,G,0.88);
      case 'combo': return orbitPt(i,G,0.94);
      case 'focus': return orbitPt(i,G,0.72);
      case 'sleep': {const o=orbitPt(i,G,0.8);o.y+=R*0.35;return o}
      case 'wrong': {const o=orbitPt(i,G,1);const k=Math.exp(-Math.pow((tau-0.12)/0.09,2))*0.2;o.x=lerp(o.x,hx,k);o.y=lerp(o.y,hy,k);
        if(i===2&&tau>0.15&&tau<0.8)o.y+=Math.sin((tau-0.15)/0.65*Math.PI)*s*0.14; return o;}
      case 'search': {const a=2*Math.PI*i/n+P.orbit*0.4;const p=ringPt(a,G,1);p.uni=1;p.size=1+0.75*Math.exp(-Math.pow(angDiff(a,P.scan)/0.35,2));return p}
      case 'stuck': {const per=1.9,idx=Math.floor(tau/per),f=smooth(((tau%per)-1.2)/0.6);const A=shapePt(idx%3,i/n),B=shapePt((idx+1)%3,i/n);
        const cx0=G.cx-s*0.17, cy0=G.cy-s*0.03, sc=s*0.085;return{x:cx0+lerp(A[0],B[0],f)*sc,y:cy0+lerp(A[1],B[1],f)*sc,z:1,size:0.75,uni:1}}
      case 'shelter': {const a=2*Math.PI*i/n+P.orbit*0.5;const x=Math.cos(a)*s*0.42,y=Math.sin(a)*s*0.25;return{x:hx+x,y:hy+s*0.03+y,z:Math.sin(a),size:0.95,uni:1}}
      case 'recovered': {const a=2*Math.PI*i/n+tau*0.6;const hug={x:hx+Math.cos(a)*R*1.08,y:hy+Math.sin(a)*R*1.08,z:1,size:0.9,uni:1};
        const o=orbitPt(i,G,1);const k=smooth((tau-0.85)/0.45);return{x:lerp(hug.x,o.x,k),y:lerp(hug.y,o.y,k),z:lerp(1,o.z,k),size:1,uni:1-k}}
      case 'explain': {const p=NODES[i];const ex=tau%4.6;let pulse=0;EDGES.forEach((e,k)=>{if(e[1]===i||(k===0&&e[0]===i)){const at=0.5+k*0.42+0.35;pulse=Math.max(pulse,Math.exp(-Math.pow((ex-at)/0.12,2)))}});
        return{x:G.cx+s*0.14+p[0]*s*0.12,y:G.cy+p[1]*s*0.12,z:1,size:0.8*(1+0.55*pulse),uni:1}}
      case 'proud': {
        if(proudStyle==='halo'){const a=2*Math.PI*i/n+t*0.5;const halo={x:hx+Math.cos(a)*R*1.1,y:hy-R*1.6+Math.sin(a)*R*0.26,z:Math.sin(a)};
          const sc={x:hx+Math.sin(i*12.9+tau*19)*s*0.16,y:hy+Math.cos(i*7.3+tau*17)*s*0.13,z:1};const k=smooth((tau-0.35)/0.25);
          const pulse=1+0.4*Math.exp(-Math.pow((tau-0.62)/0.12,2));return{x:lerp(sc.x,halo.x,k),y:lerp(sc.y,halo.y,k),z:lerp(1,halo.z,k),size:0.8*pulse,uni:1}}
        if(proudStyle==='burst'){const o=orbitPt(i,G,1);const tb=tau%2.6;if(tb>0.2&&tb<0.55){const ang=Math.atan2(o.y-hy,o.x-hx);o.x=hx+Math.cos(ang)*s*0.42;o.y=hy+Math.sin(ang)*s*0.42;o.z=1}return o}
        {const a=2*Math.PI*i/n+t*0.3;const p=ringPt(a,G,1);const hop=Math.pow(Math.max(0,Math.sin(t*4.2-2*Math.PI*i/n)),4);p.y-=hop*s*0.075;p.size=1+hop*0.25;p.uni=1;return p}
      }
    }
    return orbitPt(i,G,1);
  }

  const pos=new Float32Array(ON*2), vel=new Float32Array(ON*2), kk=new Float32Array(ON); let inited=false;
  // where his place was last frame. When it moves, the spheres are carried along, and on top of that
  // each one is left behind a little on a spring of its own (lag): it trails him, swings a little past
  // him when he stops, and settles, like something light pulled along (as in reference/orbit-v4.html).
  // A leash keeps the trail short (never a streak); an instant jump across the screen leaves no trail.
  let lastCx=null,lastCy=null,lastFR=null;   // lastFR: his head's size last frame, so his new spheres grow with him
  const lag=new Float32Array(ON*2), lagV=new Float32Array(ON*2), kf=new Float32Array(ON);
  for(let i=0;i<ON;i++){kk[i]=34+((i*37)%17);kf[i]=30+((i*53)%23)}   // each its own pull: they don't move as one
  const FOLLOW_DAMP=0.45, LEASH=1.4, TELEPORT=0.6;   // bounce (×critical) · longest trail (× head radius) · a jump (× size, one frame)
  // one sphere's lag behind him (lx, ly: its x and y in lag/lagV), on its own spring KF, kept on the leash
  function followStep(lag,lagV,lx,ly,KF,carryX,carryY,dt,R){
    const CF=2*Math.sqrt(KF)*FOLLOW_DAMP;
    lag[lx]-=carryX;lag[ly]-=carryY;                                  // left behind by the move
    lagV[lx]+=(-KF*lag[lx]-CF*lagV[lx])*dt;lagV[ly]+=(-KF*lag[ly]-CF*lagV[ly])*dt;
    lag[lx]+=lagV[lx]*dt;lag[ly]+=lagV[ly]*dt;
    const d=Math.hypot(lag[lx],lag[ly]),max=LEASH*R;
    if(d>max){                                                       // on the leash: no further out
      lag[lx]*=max/d;lag[ly]*=max/d;
      const out=(lagV[lx]*lag[lx]+lagV[ly]*lag[ly])/max;
      if(out>0){lagV[lx]-=out*lag[lx]/max;lagV[ly]-=out*lag[ly]/max}
    }
  }
  const P={breath:0,orbit:0,pitch:0,scan:0};
  // his new spheres (settings.field, the spheres lab; js/field.js): each on its own spring toward where
  // the moods blended say it should be, carried with him, drawn back to front around his head
  const fpos=new Float32Array(FIELD_MAX*2), fvel=new Float32Array(FIELD_MAX*2), fr=new Float32Array(FIELD_MAX), fheld=new Float32Array(FIELD_MAX), fz=new Float32Array(FIELD_MAX), fa=new Float32Array(FIELD_MAX), fk=new Float32Array(FIELD_MAX);
  const flag=new Float32Array(FIELD_MAX*2), flagV=new Float32Array(FIELD_MAX*2), fkf=new Float32Array(FIELD_MAX);   // their trail (ORBIT.md rule 3)
  for(let i=0;i<FIELD_MAX;i++){fk[i]=110+((i*37)%60);fkf[i]=30+((i*53)%23)}
  let finited=false, ft=0;   // ft: the new spheres' own clock, slower while he is quiet (she is thinking)
  let last=performance.now(), t=0, cycleT=0;

  // interaction: pointer, gaze, jumps
  const ptr={x:0,y:0,on:false}; let gaze=0, idlePsi=0, idleJumpIn=6, jumpT=-1, jumpSpin=false, jumpH=1, jumpByUser=false;
  // crouched: start at the end of the crouch (0.12 s), for a caller that already played the crouch (gestures: launch on lift)
  function jump({spin=true,height=1,byUser=false,crouched=false}={}){jumpT=crouched?0.12:0;jumpSpin=spin;jumpH=clamp(height,1,2);jumpByUser=byUser}
  // crouch, stretch in the air, squash on landing, settle. h (1..2) scales height and landing squash.
  function jumpPose(tj,h){
    const a=1+(h-1)*0.6;
    if(tj<0.12){const k=smooth(tj/0.12);return{sx:1+0.12*k,sy:1-0.14*k,dy:0.02*k,spin:0}}
    if(tj<0.55){const u=(tj-0.12)/0.43,k=smooth(Math.min(1,u*3));return{sx:lerp(1.12,0.93,k),sy:lerp(0.86,1.1,k),dy:-0.11*h*Math.sin(u*Math.PI)+0.02*(1-k),spin:smooth(u)}}
    if(tj<0.66){const k=smooth((tj-0.55)/0.06);return{sx:lerp(0.93,1+0.13*a,k),sy:lerp(1.1,1-0.15*a,k),dy:0.02*k,spin:1}}
    if(tj<0.92){const k=smooth((tj-0.72)/0.2);return{sx:lerp(1+0.13*a,1,k),sy:lerp(1-0.15*a,1,k),dy:0.02*(1-k),spin:1}}
    return null;
  }
  const isOwnedTouch=e=>touchOwned&&e.pointerType==='touch';
  function setPtr(e){const r=c.getBoundingClientRect();ptr.x=e.clientX-r.left;ptr.y=e.clientY-r.top;ptr.on=true}
  c.addEventListener('pointermove',e=>{if(isOwnedTouch(e))return;setPtr(e)});
  c.addEventListener('pointerdown',e=>{if(isOwnedTouch(e))return;setPtr(e);if(!settings.interactive)return;if(mood==='sleep'){settings.cycle=false;setMood('calm')}jump({spin:true,byUser:true})});
  c.addEventListener('pointerleave',e=>{if(isOwnedTouch(e))return;ptr.on=false});
  c.addEventListener('pointerup',e=>{if(isOwnedTouch(e))return;if(e.pointerType!=='mouse')setTimeout(()=>{ptr.on=false},1200)});

  function frame(now){
    if(newSize)applySize();
    const rawDt=Math.min(0.04,(now-last)/1000)*(settings.timeScale>0?settings.timeScale:1);let dt=rawDt;last=now;if(reduce)dt*=0.35;t+=dt;moodT+=dt;
    emit('frame',{dt,now});
    if(lineHold>0){lineHold-=dt;if(lineHold<=0)showLine(heldLine??LINES[mood])}
    if(settings.cycle){cycleT+=dt;if(cycleT>3.2){cycleT=0;setMood(MOODS[(MOODS.indexOf(mood)+1)%MOODS.length])}}
    // mood weights blend on real time. Reduced motion shortens the blend instead of stretching it
    // (it used the slowed dt at rate 3, so a wrong face took about 3 s to go: P10, M1).
    const k=1-Math.exp(-rawDt*(reduce?8:4.5));MOODS.forEach(m=>W[m]+=((m===mood?1:0)-W[m])*k);

    // blend head parameters
    const H={};KEYS.forEach(q=>H[q]=0);
    MOODS.forEach(m=>{if(W[m]<0.001)return;const h=headFor(m,m===mood?moodT:5,t);KEYS.forEach(q=>H[q]+=h[q]*W[m])});
    const quiet=clamp(finite(pose.quiet),0,1), still=1-0.5*quiet, soft=1-0.6*quiet;
    P.breath+=dt*(1.3+H.speed*still*0.9)*H.breathRate;P.orbit+=dt*H.speed*still;ft+=dt*soft;P.pitch+=dt*0.6*still;P.scan+=dt*2.3;
    // expressive eyes (settings.eyes, 27 Nov 2026): blinks that vary, and the mood's eye shapes (js/eyes.js)
    const EY=settings.eyes?eyeFor(W):null;
    const bp=t%4.1, blink=settings.eyes?blinkAt(t):(bp<0.14?Math.sin(bp/0.14*Math.PI):0);
    const breath=Math.sin(P.breath)*H.breathAmp*soft;

    const s=place?Math.min(cw,ch)*place.scale:Math.min(cw,ch); ctx.clearRect(0,0,cw,ch);
    const cx=place?clamp(place.x,0,cw):cw/2, cy=(place?clamp(place.y,0,ch):ch/2)-breath*s*0.012;
    const R0=s*0.11*H.scale;
    const interactive=settings.interactive;
    const hx0=cx+H.dx*s, hy0=cy+H.dy*s;
    // gaze follows a nearby pointer, or a point set by a feature (pose.look)
    const look=pose.look&&Number.isFinite(pose.look.x)&&Number.isFinite(pose.look.y)?pose.look:null, ptrOn=!!look||ptr.on;
    const lx=look?look.x:ptr.x, ly=look?look.y:ptr.y;
    const near=!!look||(interactive&&ptr.on&&Math.hypot(ptr.x-hx0,ptr.y-hy0)<R0*4.6);
    gaze+=((near?1:0)-gaze)*(1-Math.exp(-dt*(look?14:6)));
    const gx=ptrOn?clamp((lx-hx0)/(R0*2.6),-1,1):0, gy=ptrOn?clamp((ly-hy0)/(R0*2.6),-1,1):0;
    // left alone he looks from corner to corner
    const idleW=W.calm*(1-gaze)*(1-quiet);
    const ic=t%7.2, idleTarget=ic<1.6?0:ic<3.6?0.3:ic<4.6?0:ic<6.6?-0.3:0;
    idlePsi+=(idleTarget-idlePsi)*(1-Math.exp(-dt*3));
    if(interactive&&mood==='calm'&&jumpT<0&&!ptrOn&&quiet<0.5){idleJumpIn-=dt;if(idleJumpIn<=0){jump({spin:Math.random()<0.5,byUser:false});idleJumpIn=8*(0.6+Math.random()*0.8)}}
    let J={sx:1,sy:1,dy:0,spin:0};
    if(jumpT>=0){const prev=jumpT;jumpT+=dt;if(prev<0.55&&jumpT>=0.55)emit('land',{height:jumpH,byUser:jumpByUser});const jp=jumpPose(jumpT,jumpH);if(jp)J=jp;else jumpT=-1}
    if(jumpT>=0&&J.spin>0&&J.spin<1)P.orbit+=dt*3;
    if(finite(pose.spin)>0)P.orbit+=dt*3; // the spheres whirl along while he spins
    const psi=gx*0.32*gaze+idlePsi*idleW+(jumpSpin?J.spin*Math.PI*2:0)+finite(pose.turn)+finite(pose.spin);
    // idle eyes dart now and then (expressive eyes), never while he's being looked at or she's thinking
    const dw=EY?EY.dart*(1-gaze)*(1-quiet):0, dart=dw>0.01?dartAt(t):null;
    if(EY){EY.blinkNow=blink;EY.dartNow=dart?dart.moving*Math.min(1,dw*2):0;EY.popNow=popFor(mood,moodT)}
    const lookX=lerp(H.lookX,gx*0.9,gaze*0.85)+idlePsi*idleW*1.2+(dart?dart.x*dw:0);
    const lookY=lerp(H.lookY,gy*0.9,gaze*0.85)-Math.abs(idlePsi)/0.3*0.2*idleW+(dart?dart.y*dw:0);
    const pitch=Math.sin(P.pitch)*0.11*soft+H.pitch-gy*0.15*gaze;
    const R=R0*(1+0.04*breath);
    const hx=hx0+gx*R*0.06*gaze+Math.sin(t*9)*s*0.004*W.combo, hy=hy0-H.bounce*(1-quiet)*s*0.035+J.dy*s;
    const G={s,R,cx,cy,hx,hy,t,rx:s*0.3*(1-0.05*W.combo),tilt:-0.18,oy:hy+R*0.3};
    G.ry=G.rx*(0.34+0.5*Math.sin(pitch));
    geo.cw=cw;geo.ch=ch;geo.s=s;geo.hx=hx;geo.hy=hy;geo.R=R;
    // his place moved (a lean, a screen change, a jump between pages): carry the spheres by the same
    // amount, then leave each one behind on its own follow spring (lag). Breathing is left out.
    const placeY=cy+breath*s*0.012, carryX=lastCx==null?0:cx-lastCx, carryY=lastCy==null?0:placeY-lastCy;
    lastCx=cx;lastCy=placeY;
    const jumped=Math.hypot(carryX,carryY)>s*TELEPORT, follow=settings.follow===true&&!reduce&&!jumped&&dt>0;

    // blend sphere targets, then spring physics. The features' hooks (filters, forces, pins, the mouse's
    // push) go to the set that is drawn: the new spheres while settings.field is on (28 Nov 2026)
    const fieldOn=settings.field===true, oldHooks=!fieldOn;
    const items=[];
    for(let i=0;i<ON;i++){
      let tx=0,ty=0,tz=0,size=0,vis=0,uni=0;
      MOODS.forEach(m=>{if(W[m]<0.001)return;const p=sphereFor(m,i,m===mood?moodT:5,G);const w=W[m];tx+=p.x*w;ty+=p.y*w;tz+=(p.z||0)*w;size+=(p.size??1)*w;uni+=(p.uni||0)*w;vis+=clamp(countFor(m)-i,0,1)*w});
      if(oldHooks&&filters.size){const r=applyFilters(filters,i,{x:tx,y:ty},geo);tx=r.x;ty=r.y}
      if(!inited){pos[i*2]=tx;pos[i*2+1]=ty}
      const pin=oldHooks?pins.get(i):null;
      if(pin){
        if(dt>0){vel[i*2]=lerp(vel[i*2],(pin.x-pos[i*2])/dt,0.5);vel[i*2+1]=lerp(vel[i*2+1],(pin.y-pos[i*2+1])/dt,0.5)}
        pos[i*2]=pin.x;pos[i*2+1]=pin.y;
        lag[i*2]=lag[i*2+1]=lagV[i*2]=lagV[i*2+1]=0;
      }else{
        // pos is where the sphere is drawn: its own spring's place plus its lag behind him
        if(inited){pos[i*2]+=carryX-lag[i*2];pos[i*2+1]+=carryY-lag[i*2+1]}
        const K=kk[i]*(reduce?0.5:1),C=2*Math.sqrt(K)*0.72;
        vel[i*2]+=(K*(tx-pos[i*2])-C*vel[i*2])*dt;vel[i*2+1]+=(K*(ty-pos[i*2+1])-C*vel[i*2+1])*dt;
        if(oldHooks&&interactive&&ptr.on){const ddx=pos[i*2]-ptr.x,ddy=pos[i*2+1]-ptr.y,dd=Math.hypot(ddx,ddy),RR=s*0.11;if(dd<RR&&dd>0.01){const f=Math.pow(1-dd/RR,2)*s*45*dt;vel[i*2]+=ddx/dd*f;vel[i*2+1]+=ddy/dd*f}}
        if(oldHooks&&forces.size){const a=sumForces(forces,i,pos[i*2],pos[i*2+1],vel[i*2],vel[i*2+1],geo);vel[i*2]+=a[0]*dt;vel[i*2+1]+=a[1]*dt}
        pos[i*2]+=vel[i*2]*dt;pos[i*2+1]+=vel[i*2+1]*dt;
        if(follow&&inited)followStep(lag,lagV,i*2,i*2+1,kf[i],carryX,carryY,dt,R);
        else{lag[i*2]=lag[i*2+1]=lagV[i*2]=lagV[i*2+1]=0}
        pos[i*2]+=lag[i*2];pos[i*2+1]+=lag[i*2+1];
      }
      // a floor a feature sets (the top of his line, task 7 r1 fix 1): no sphere is drawn below it, even
      // while the springs catch up after a jump, so his spheres never cover the words he is saying
      // (not pushed up onto it: a squashed row of spheres reads as a smear; one below it is simply not drawn)
      if(floor!=null&&!pin&&pos[i*2+1]>floor-s*0.045)vis=0;
      visA[i]=vis;
      if(vis<=0.02){radA[i]=0;continue}
      const base=lerp(s*(0.016+0.007*(i%3)),s*0.019,uni);
      const r=base*(1+0.28*tz)*(1+0.08*Math.sin(t*1.4+i*1.7))*size*vis;
      radA[i]=r;
      if(r<0.3)continue;
      items.push({i,x:pos[i*2],y:pos[i*2+1],vx:vel[i*2]+lagV[i*2],vy:vel[i*2+1]+lagV[i*2+1],r,z:tz});
    }
    inited=true;

    // his new spheres: blend the moods' points, spring each one there on screen
    styleT+=dt;for(const m of MOODS)ftau[m]=(ftau[m]??5)+dt;ftau[mood]=moodT;
    // an act eases in over 0.2 s and back out over its last 0.3 s, so the spheres split out of the mood's and merge back
    if(actName){actT+=dt;if(actPrevT!=null){actPrevT+=dt;actXT+=dt;if(actXT>=0.25)actPrevT=null}const dur=ACTS[actName].ms/1000;
      if(actEndT!=null){actEndT+=dt;actW=actEndFrom*(1-smooth(actEndT/0.3));if(actEndT>=0.3){actName=null;actW=0;actEndT=null}}
      else{actW=smooth(actT/0.2)*(1-smooth((actT-(dur-0.3))/0.3));if(actT>=dur){actName=null;actW=0}}}
    if(fieldOn){
      // when he grows or shrinks (a cutout brings him close), his spheres keep their place around him
      // (from his place's size only: breathing and a mood's head size don't move them; a hidden canvas measures 0)
      const grow=lastFR&&s>0?s/lastFR:1;if(s>0)lastFR=s;
      for(let i=0;i<FIELD_MAX;i++){
        let x=0,y=0,z=0,size=0,al=0;
        for(const m of MOODS){const w=W[m];if(w<0.001)continue;const tau=ftau[m];let p=fieldPoint(m,i,tau,ft,proudStyle);
          if(m==='proud'&&prevStyle&&styleT<0.3){const q=fieldPoint(m,i,tau,ft,prevStyle),k=smooth(styleT/0.3);p={x:lerp(q.x,p.x,k),y:lerp(q.y,p.y,k),z:lerp(q.z,p.z,k),size:lerp(q.size,p.size,k),a:lerp(q.a,p.a,k)}}
          x+=p.x*w;y+=p.y*w;z+=p.z*w;size+=p.size*w;al+=p.a*w}
        if(actW>0){let q=actPoint(actName,i,actT,t,actOpts);if(actPrevT!=null){const o=actPoint(actPrevName,i,actPrevT,t,actPrevOpts),k=smooth(actXT/0.25);q={x:lerp(o.x,q.x,k),y:lerp(o.y,q.y,k),z:lerp(o.z,q.z,k),size:lerp(o.size,q.size,k),a:lerp(o.a,q.a,k)}}x=lerp(x,q.x,actW);y=lerp(y,q.y,actW);z=lerp(z,q.z,actW);size=lerp(size,q.size,actW);al=lerp(al,q.a,actW)}
        let tx=hx+x*R, ty=hy-y*R; const j=i*2, pin=pins.get(i);
        if(filters.size&&size>0){const q=applyFilters(filters,i,{x:tx,y:ty},geo);tx=q.x;ty=q.y}
        // held (a finger on it): exactly under the finger, kept at the size it had when picked up; let go,
        // that size fades over about 0.3 s, so one its mood had hidden flies home as it shrinks
        if(pin){fheld[i]=Math.max(fheld[i],fr[i]);if(dt>0){fvel[j]=lerp(fvel[j],(pin.x-fpos[j])/dt,0.5);fvel[j+1]=lerp(fvel[j+1],(pin.y-fpos[j+1])/dt,0.5)}fpos[j]=pin.x;fpos[j+1]=pin.y}
        else if(fheld[i]>0){fheld[i]*=Math.exp(-dt*10);if(fheld[i]<0.3)fheld[i]=0}
        // a hidden sphere waits exactly on its target (its parent), so it splits out from there
        // fpos is where it is drawn: its own spring's place plus its trail behind him (as the old spheres)
        if(pin||!finited||jumped||(size<=0&&!fheld[i])){
          if(!pin){fpos[j]=tx;fpos[j+1]=ty;fvel[j]=fvel[j+1]=0}
          flag[j]=flag[j+1]=flagV[j]=flagV[j+1]=0;
        }
        else{
          fpos[j]+=carryX-flag[j];fpos[j+1]+=carryY-flag[j+1];
          if(grow!==1){fpos[j]=hx+(fpos[j]-hx)*grow;fpos[j+1]=hy+(fpos[j+1]-hy)*grow;fvel[j]*=grow;fvel[j+1]*=grow;flag[j]*=grow;flag[j+1]*=grow}
          const K=fk[i]*(reduce?0.5:1),C=2*Math.sqrt(K)*0.78;
          fvel[j]+=(K*(tx-fpos[j])-C*fvel[j])*dt;fvel[j+1]+=(K*(ty-fpos[j+1])-C*fvel[j+1])*dt;
          if(interactive&&ptr.on){const ddx=fpos[j]-ptr.x,ddy=fpos[j+1]-ptr.y,dd=Math.hypot(ddx,ddy),RR=s*0.11;if(dd<RR&&dd>0.01){const f=Math.pow(1-dd/RR,2)*s*45*dt;fvel[j]+=ddx/dd*f;fvel[j+1]+=ddy/dd*f}}
          if(forces.size){const a=sumForces(forces,i,fpos[j],fpos[j+1],fvel[j],fvel[j+1],geo);fvel[j]+=a[0]*dt;fvel[j+1]+=a[1]*dt}
          fpos[j]+=fvel[j]*dt;fpos[j+1]+=fvel[j+1]*dt;
          if(follow)followStep(flag,flagV,j,j+1,fkf[i],carryX,carryY,dt,R);else flag[j]=flag[j+1]=flagV[j]=flagV[j+1]=0;
          fpos[j]+=flag[j];fpos[j+1]+=flag[j+1];
        }
        // he stands inside them (Liam, 28 Nov): those in front cross his face, those behind pass behind
        // his head; nothing fades out over him
        const d=depthLook(z,3);fz[i]=z;fa[i]=clamp(al*d.a,0,1);
        let r=Math.max(size*R*d.r,fheld[i]);
        if(fheld[i]>0)fa[i]=Math.max(fa[i],1);
        if(!pin&&(r<0.3||(floor!=null&&fpos[j+1]>floor-s*0.045)))r=0;
        fr[i]=r;
      }
      finited=true;
    }else{finited=false;lastFR=null}   // back on later: they start with him, wherever he went meanwhile
    // his spheres are solid, in his own orange (Liam, 28 Nov); where one crosses his head it casts a soft shadow on
    // him (only on his head, never on the background): it floats in front of him, he's inside them
    const SHADE='#c9551f';
    function onHead(draw){ctx.save();ctx.beginPath();ctx.arc(hx,hy,R*1.02,0,Math.PI*2);ctx.clip();draw();ctx.restore()}
    // a sphere, with a streak along its motion when it moves fast (never under reduced motion)
    function fieldDot(i){
      const j=i*2,x=fpos[j],y=fpos[j+1],r=fr[i];
      if(fz[i]>=0&&Math.hypot(x-hx,y-hy)<R+r*2)onHead(()=>{ctx.fillStyle=SHADE;ctx.globalAlpha=0.5*Math.min(1,fa[i]*1.4);ctx.beginPath();ctx.arc(x+r*0.25,y+r*0.5,r*1.05,0,Math.PI*2);ctx.fill()});
      // solid: his own orange at full opacity, the same in front and behind (Liam, 28 Nov); depth shows in size
      ctx.fillStyle=BEING;
      const sp=Math.hypot(fvel[j],fvel[j+1]);
      if(settings.blur&&!reduce&&sp>s*0.45){const amt=Math.min(1,(sp-s*0.45)/(s*0.6));
        ctx.strokeStyle=BEING;ctx.lineCap='round';ctx.lineWidth=r*2*(1-0.25*amt);ctx.globalAlpha=1;   // solid (Liam, 28 Nov): a fast sphere stretches into a pill
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-fvel[j]*0.018,y-fvel[j+1]*0.018);ctx.stroke()}
      ctx.globalAlpha=1;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    // explaining: the wires between his spheres, drawn in one by one; those behind him behind his head
    function fieldWires(front){
      if(!fieldOn||W.explain<=0.02)return;
      const lw=Math.max(0.6,s*0.004), segs=[];
      for(const l of webLines(mood==='explain'?moodT:5,ft)){if(l.grow<=0||!fr[l.i]||!fr[l.j]||(fz[l.i]+fz[l.j]>=0)!==front)continue;const ax=fpos[l.i*2],ay=fpos[l.i*2+1];
        segs.push([ax,ay,lerp(ax,fpos[l.j*2],l.grow),lerp(ay,fpos[l.j*2+1],l.grow),l.alpha*W.explain*Math.min(fa[l.i],fa[l.j])])}
      const strokeAll=k=>{for(const q of segs){ctx.globalAlpha=Math.min(1,q[4]*k);ctx.beginPath();ctx.moveTo(q[0],q[1]);ctx.lineTo(q[2],q[3]);ctx.stroke()}};
      ctx.lineCap='round';
      if(front&&segs.length)onHead(()=>{ctx.save();ctx.translate(lw,lw*2);ctx.strokeStyle=SHADE;ctx.lineWidth=lw*2;strokeAll(0.6);ctx.restore()});
      ctx.strokeStyle=BEING;ctx.lineWidth=front?lw*1.4:lw;strokeAll(front?1.4:1);
      ctx.globalAlpha=1;
    }
    function fieldLayer(front){
      const list=[];for(let i=0;i<FIELD_MAX;i++)if(fr[i]>0&&(fz[i]>=0)===front)list.push(i);
      list.sort((a,b)=>fz[a]-fz[b]);for(const i of list)fieldDot(i);ctx.globalAlpha=1;
    }

    const blurOn=settings.blur, gooOn=settings.goo;
    function layer(list,front){
      ctx.fillStyle=front?FRONT:BEING;
      if(blurOn){for(const p of list){const sp=Math.hypot(p.vx,p.vy);if(sp<s*0.15)continue;const amt=Math.min(1,(sp-s*0.15)/(s*0.8));
        const cap=Math.min(1,p.r*1.2/(sp*0.06));[[0.03,0.12],[0.06,0.06]].forEach(([o,al])=>{ctx.globalAlpha=al*amt;blob(p.x-p.vx*o*cap,p.y-p.vy*o*cap,p.r*0.95,p.vx,p.vy,s)})}ctx.globalAlpha=1}
      if(gooOn){for(let a=0;a<list.length;a++)for(let b=a+1;b<list.length;b++){const A=list[a],B=list[b];if(Math.hypot(A.x-B.x,A.y-B.y)<(A.r+B.r)*1.5){const big=A.r>=B.r?A:B,sm=big===A?B:A;goo([big.x,big.y],big.r,[sm.x,sm.y],sm.r,0.5,2.4)}}}
      for(const p of list)blob(p.x,p.y,p.r,p.vx,p.vy,s);
    }

    if(fieldOn){fieldWires(false);fieldLayer(false)}else layer(items.filter(p=>p.z<0),false);

    // head, ears and face, rolled as one piece
    // squash and stretch from the bottom of the head, turn around the vertical axis
    const sq0=clamp(finite(pose.squash),-0.15,0.3), relax=clamp(finite(pose.earRelax),0,1);
    ctx.save();ctx.translate(hx,hy+R);ctx.scale(J.sx*(1+sq0),J.sy*(1-sq0));ctx.translate(0,-R);ctx.rotate(H.roll+finite(pose.lean));
    ctx.fillStyle=BEING;ctx.strokeStyle=BEING;
    const earH=R*0.19*H.ear*(1-0.2*Math.sin(pitch))*(1-0.35*relax), earW=R*0.22;
    [-1,1].forEach(sg=>{const a=sg*0.95+psi,proj=Math.sin(a)/Math.sin(0.95);const ang=-Math.PI/2+0.95*proj+(H.spread+0.25*relax)*Math.sign(proj)+Math.sin(t*10+sg)*0.06*W.combo+finite(pose.earSwing);drawEar(R,ang,earH,earW*Math.max(0.4,Math.abs(Math.cos(a))))});
    ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fill();
    const fy=-R*0.06-Math.sin(pitch)*R*0.75, sq=1-0.25*Math.abs(Math.sin(pitch)), bl=1-blink*0.95;
    [[-0.4,H.openL,-1],[0.4,H.openR,1]].forEach(([phi,op,side])=>{const a=phi+psi,cz=Math.cos(a);if(cz<0.12)return;drawEye(R*0.95*Math.sin(a),fy,R*0.17,op*bl*sq,lookX,lookY,H.happy,cz,side,pose.face,t,EY)});
    const mz=Math.cos(psi);
    if(settings.mouth&&mz>0.15){const my=fy+R*0.46*sq,w=R*0.2*mz,mx=R*0.9*Math.sin(psi);ctx.strokeStyle=INK;ctx.lineWidth=Math.max(1.5,R*0.056);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(mx-w,my);ctx.quadraticCurveTo(mx,my+H.smile*R*0.18*sq,mx+w,my);ctx.stroke()}
    ctx.restore();

    // explain: lines wire the nodes together one by one
    if(!fieldOn&&W.explain>0.02){
      const ex=(mood==='explain'?moodT:5)%4.6;ctx.strokeStyle=BEING;ctx.lineWidth=s*0.006;ctx.lineCap='round';ctx.globalAlpha=W.explain;
      EDGES.forEach((e,k)=>{const st=0.5+k*0.42,g=smooth((ex-st)/0.35);if(g<=0)return;const a=[pos[e[0]*2],pos[e[0]*2+1]],b=[pos[e[1]*2],pos[e[1]*2+1]];
        ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(lerp(a[0],b[0],g),lerp(a[1],b[1],g));ctx.stroke()});
      ctx.globalAlpha=1;
    }

    fieldWires(true);
    if(fieldOn)fieldLayer(true);else layer(items.filter(p=>p.z>=0),true);
    // drawings a feature adds over him (M4's constellation). Each gets the context and his spheres.
    if(overlays.size){const view=fieldOn?{s,R,hx,hy,pos:fpos,count:FIELD_MAX,radius:i=>fr[i],now}:{s,R,hx,hy,pos,count:ON,radius:i=>radA[i],now};
      for(const fn of overlays){ctx.save();try{fn(ctx,view)}catch(e){console.warn('Orbit overlay',e)}ctx.restore()}}
    requestAnimationFrame(frame);
  }

  showLine(LINES[mood]);
  watchSize(c,resize);applySize();requestAnimationFrame(frame);

  return {
    MOODS, LINES, canvas: c, pose,
    get mood(){return mood},
    get line(){return lineText},
    get proudStyle(){return proudStyle},
    setMood, setProudStyle, setFace,
    // started again while one plays: it stays at full weight (no sphere pops), from just after its ease-in
    act(name,opts=null){if(!ACTS[name])return;actPrevOpts=actOpts;actOpts=opts;const on=actName&&actEndT==null&&actW>0.5;actPrevT=on?actT:null;actPrevName=actName;actXT=0;actName=name;actT=on?0.2:0;actEndT=null},
    endAct(){if(actName&&actEndT==null){actEndT=0;actEndFrom=actW}},
    get acting(){return actName},
    weight(m){return W[m]??0},
    replay(){moodT=0},
    // with a time: shown for that long, then back to the held line or the mood's own. Without: held until the next mood.
    setLine(text,ms){showLine(text);if(ms){lineHold=ms/1000}else{lineHold=0;heldLine=text}},
    setPlace,
    setFloor(y){floor=Number.isFinite(y)?y:null},
    get place(){return place?{...place}:null},
    jump,
    on(evt,fn){listeners[evt].add(fn);return()=>listeners[evt].delete(fn)},
    field:{count:FIELD_MAX,pos:fpos,radius:i=>fr[i],alpha:i=>fa[i],front:i=>fz[i]>=0,shown(){let n=0;for(let i=0;i<FIELD_MAX;i++)if(fr[i]>0)n++;return n}},
    // the set that is drawn: the new spheres while settings.field is on, else the old (read each time, so a
    // feature that kept this object follows a switch)
    spheres:{get count(){return settings.field===true?FIELD_MAX:ON},get pos(){return settings.field===true?fpos:pos},get vel(){return settings.field===true?fvel:vel},
      isVisible:i=>settings.field===true?fr[i]>0:visA[i]>0.02&&radA[i]>=0.3,radius:i=>settings.field===true?fr[i]:radA[i]},
    addForce(fn){forces.add(fn);return()=>forces.delete(fn)},
    addTargetFilter(fn){filters.add(fn);return()=>filters.delete(fn)},
    addOverlay(fn){overlays.add(fn);return()=>overlays.delete(fn)},
    pin(i,x,y){pins.set(i,{x,y})},
    unpin(i){pins.delete(i)},
    geometry(){return{...geo}},
    ownTouch(){touchOwned=true;ptr.on=false},
  };
}
