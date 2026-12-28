// Original ink plates. Each study accepts a phase in [0, 1); the renderer
// supplies only discrete phases, so a stationary disc never changes its pose.
export const TAU = Math.PI * 2;
const dark = '#32241d', sepia = '#6b4934', shade = '#a57552', light = '#ddb88b';
const paths = new Map();
function path(c, d, fill = null, ink = dark, width = 1.7) {
  let p = paths.get(d);
  if (!p) { p = new Path2D(d); if (paths.size < 2500) paths.set(d, p); }
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (ink) { c.strokeStyle = ink; c.lineWidth = width; c.stroke(p); }
}
function oval(c, x, y, rx, ry, fill, ink = dark, a = 0) {
  c.beginPath(); c.ellipse(x, y, rx, Math.max(.01, ry), a, 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (ink) { c.lineWidth = 1.5; c.strokeStyle = ink; c.stroke(); }
}
function at(c, x, y, a, fn, sx = 1, sy = sx) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(sx, sy); fn(); c.restore();
}
function segment(c, x, y, toX, toY, ink, width) {
  c.beginPath(); c.moveTo(x, y); c.lineTo(toX, toY); c.strokeStyle = ink; c.lineWidth = width; c.stroke();
}
function etch(c, x, y, n, dx, dy, length, slope, color = sepia) {
  for (let j = 0; j < n; j++) segment(c, x + j*dx, y + j*dy, x + j*dx + length, y + j*dy + slope, color, .65);
}
function ground(c, x = 206, y = 220, w = 112) {
  oval(c, x, y, w, 3.8, '#835d3b21', null);
  for (let j = 0; j < 18; j++) {
    const d = ((j*31)%19)/19, k = (j/17-.5)*w*2;
    segment(c,x+k,y+3+d*5,x+k+3+d*15,y+3+d*5,'#83644880',.65);
  }
}

// Three hinged segments per leg; forelegs fold backwards, hocks fold forwards.
// Phase offsets give the hind pair a different beat from the fore pair.
function horseLeg(c, x, y, a, front, far) {
  const s = Math.sin(a), lift = (Math.cos(a) + 1)/2;
  const first = (front ? .02 : -.20) + (front ? -.86 : -.79)*s;
  const second = first + (front ? 1 : -1)*(.08 + 1.6*lift**2);
  const third = second + (front ? -.32 : .45)*lift;
  const l1 = front ? 39 : 42, l2 = front ? 33 : 38, l3 = 12;
  const p = [x,y], q = [x-Math.sin(first)*l1,y+Math.cos(first)*l1];
  const r = [q[0]-Math.sin(second)*l2,q[1]+Math.cos(second)*l2];
  const t = [r[0]-Math.sin(third)*l3,r[1]+Math.cos(third)*l3];
  const pts = [p,q,r,t], widths = front ? [12,6,3.7,4] : [16,7,3.7,4];
  const edge = [...pts.map(([x,y],j)=>[x-widths[j],y]), ...pts.map(([x,y],j)=>[x+widths[j],y]).reverse()];
  c.beginPath();
  edge.forEach(([x,y],j)=>{
    const [px,py]=edge[(j+7)%8], [nx,ny]=edge[(j+1)%8];
    c[j?'lineTo':'moveTo'](.83*x+.17*px,.83*y+.17*py);
    c.quadraticCurveTo(x,y,.83*x+.17*nx,.83*y+.17*ny);
  });
  c.closePath(); c.fillStyle = far ? '#654938' : shade; c.fill(); c.strokeStyle = dark; c.lineWidth = 1.6; c.stroke();
  segment(c,q[0]+1,q[1]+1,r[0]+1,r[1]-2,far ? '#a57a56' : light,1.2);
  at(c,t[0],t[1],third*.6,()=>path(c,'M-5 -4 Q0 -5 5 -3 L9 3 L7 6 L-6 6Z',dark));
}
function horse(c, p, vignette) {
  const a = TAU*p+.24;
  if (vignette) ground(c,207,225,109);
  at(c,199,137+4*Math.sin(2*a),.072*Math.sin(a+.5),()=>{
    const phase = .08*Math.cos(a);
    at(c,-63,-17,phase,()=>{
      path(c,'M3 -6 C-22 -25 -43 -14 -65 -4 C-86 5 -101 -1 -121 -13 C-111 1 -104 8 -93 10 C-107 11 -118 4 -123 1 C-108 25 -83 22 -63 17 C-46 13 -34 2 -14 4 C-24 10 -41 16 -46 25 C-29 18 -18 20 -4 10Z',dark);
      path(c,'M-7 -6 C-31 -16 -53 2 -76 6 Q-99 13 -112 2 M-17 -3 C-42 -7 -62 15 -94 16 M-12 3 Q-38 5 -56 16 M-29 -10 Q-57 -6 -78 0',null,'#a78260',1);
    });
    horseLeg(c,-51,5,a+3.74,false,true); horseLeg(c,55,8,a+1.82,true,true);
    horseLeg(c,-56,10,a+2.33,false,false); horseLeg(c,58,11,a-.03,true,false);
    path(c,'M-73 -24 C-58 -38 -39 -31 -19 -29 C5 -27 21 -27 41 -35 C52 -39 67 -52 74 -70 C81 -85 93 -93 107 -86 C118 -81 108 -61 103 -51 C94 -33 89 -24 83 -7 C77 11 66 22 48 24 C38 23 31 19 26 17 C11 27 -7 25 -22 20 C-40 14 -45 26 -60 20 C-78 16 -85 -4 -73 -24Z',shade);
    path(c,'M-72 -16 Q-63 -33 -37 -27 Q1 -18 37 -29 Q55 -35 67 -47 Q56 -22 31 -14 C0 -5 -27 -22 -55 -14 Q-60 -12 -70 -8Z',light,null);
    path(c,'M-76 0 C-65 14 -56 18 -40 12 Q-32 9 -22 14 Q8 27 31 12 Q46 28 63 16 Q75 7 79 -12 Q66 7 53 8 Q36 5 26 8 C-10 14 -33 2 -44 5 Q-57 10 -76 0Z',sepia,null);
    path(c,'M-54 -22 C-40 -18 -35 -4 -49 9 M-57 -11 Q-50 -6 -54 1 M45 -20 C32 -12 32 0 40 10 M76 -41 Q62 -22 65 -10 M86 -61 Q77 -47 76 -33 M-31 -5 Q-7 5 16 1 M-24 11 Q1 21 21 17',null,sepia,1.25);
    etch(c,-70,-6,9,2.4,1.1,5,-6); etch(c,-29,13,15,3.1,.23,3.5,-6); etch(c,42,11,10,2,-.28,2.5,-6); etch(c,52,-24,9,2.6,-2,1.1,-6);
    // Windblown mane and a finely outlined, turning head.
    at(c,85,-58,.10*Math.sin(a-1),()=>{
      path(c,'M22 -36 C10 -46 -4 -35 -13 -23 C-26 -13 -37 -18 -54 -15 Q-45 -11 -35 -11 Q-50 -6 -61 -8 Q-54 0 -39 -4 L-49 4 Q-32 4 -19 -7 L-24 4 Q-6 -3 3 -20 Q13 -29 26 -24Z',dark);
      path(c,'M21 -33 C5 -36 -3 -19 -22 -13 Q-35 -7 -49 -8 M13 -30 Q0 -19 -11 -14 M2 -22 Q-9 -10 -21 -7',null,'#ae855e',.9);
      path(c,'M10 -30 C9 -36 10 -44 12 -47 Q20 -42 21 -35 L26 -34 Q25 -43 31 -47 Q34 -39 32 -33 C38 -30 43 -24 44 -16 C50 -10 56 -5 58 2 Q62 7 59 14 Q52 18 45 14 L29 3 Q17 5 11 -2 C4 -10 7 -25 10 -30Z',shade);
      path(c,'M16 -29 Q28 -37 37 -22 Q37 -15 49 -7 L54 3 Q41 -6 31 -9 Q20 -6 17 -15Z',light,null);
      path(c,'M8 -19 Q10 -10 17 -5 Q25 0 30 -2 M15 -39 L18 -34 M29 -40 L28 -35 M27 -29 Q23 -33 17 -29 M38 -13 Q40 -6 49 -3 M46 12 Q55 14 59 10',null,sepia,1.15);
      oval(c,31,-22,3.2,2.15,dark,null,-.1); oval(c,32,-23,.8,.7,'#faead1',null);
      oval(c,54,4,3.4,1.65,dark,null,-.44); etch(c,17,-11,5,1.7,1.1,3,-5);
      path(c,'M23 -35 C26 -31 36 -34 40 -24 Q34 -27 32 -26 Q29 -31 24 -28Z',dark,null);
    });
  });
}

function bat(c,p) {
  const f = Math.sin(TAU*p);
  at(c,200,126-10*f,0,()=>{
    for(const mirror of [-1,1]) at(c,0,0,0,()=>{
      const tip = -23-75*f, joint=-42-35*f;
      path(c,`M4 3 Q30 ${joint-6} 62 ${joint} Q98 ${tip+2} 149 ${tip} Q122 ${tip+27} 118 ${tip+63} Q91 ${tip+39} 77 ${joint+60} Q56 ${joint+40} 38 ${39+f*15} Q22 20 5 32Z`,'#806d65');
      path(c,`M5 8 Q42 ${joint-5} 62 ${joint} Q95 ${tip+3} 148 ${tip} M62 ${joint} Q90 ${tip+17} 118 ${tip+62} M62 ${joint} Q67 ${joint+25} 77 ${joint+58} M26 ${joint+30} Q34 ${16+f*8} 38 ${39+f*15}`,null,'#392c2b',2);
      etch(c,38,joint+14,10,2.2,(tip-joint)/17,6,6,'#533e37');
    },mirror,1);
    path(c,'M-17 12 Q-15 -1 -10 -7 L-16 -30 Q-4 -29 0 -18 Q4 -28 16 -30 L11 -7 Q21 0 17 14 L10 29 Q6 34 0 42 Q-8 32 -13 26Z',dark);
    path(c,'M-12 -25 L-6 -12 M12 -25 L6 -12 M-5 6 Q0 10 5 6 M-8 14 L-5 23 M-3 13 L0 25 M3 13 L5 22',null,light,1.1);
    oval(c,-6,-5,1.6,1.6,light,null); oval(c,6,-5,1.6,1.6,light,null);
  });
}
function frog(c,p,v) {
  const jump = Math.max(0,Math.sin(Math.PI*((p+.07)%1)))**2, crouch = Math.cos(TAU*p);
  if(v) ground(c,202,218,86);
  at(c,195,178-82*jump,-.20*jump,()=>{
    const reach=48*jump;
    for(const off of [-14,5]) at(c,off,off*.38,0,()=>{
      path(c,`M-29 4 Q-60 -16 -64 12 Q-62 25 ${-46-reach} ${25+reach*.23} l-8 4 17 -1 10 -5 Q-30 28 -18 9Z`,'#748364');
      path(c,`M36 0 Q43 14 ${50+reach*.54} ${21+reach*.29} l16 0 m-11 0 10 -4 m-9 4 12 4`,null,'#4b593e',4);
    });
    path(c,`M-70 3 Q-65 ${-32+9*crouch} -32 -28 Q1 -31 22 -30 Q32 -42 43 -37 Q53 -38 57 -27 Q75 -23 78 -12 Q72 4 50 9 C23 19 -12 23 -30 14 Q-50 29 -73 22 Q-80 13 -70 3Z`,'#7e8c61');
    path(c,'M-60 2 Q-53 -19 -37 -22 Q-24 -24 -2 -18 Q-30 -22 -24 0 Q-35 16 -55 17 M-27 6 Q11 13 46 3 Q67 -1 72 -10 Q51 -8 29 -5Z','#b4b98a',null);
    path(c,'M32 -11 Q55 -3 73 -13 M-58 -3 Q-37 -17 -27 -2 Q-25 8 -42 17',null,'#50593d',1.6);
    oval(c,45,-28,8,7,'#d6b579'); oval(c,48,-28,4,3,dark,null); oval(c,68,-18,1.4,1.1,dark,null);
    for(let j=0;j<19;j++) oval(c,-59+(j*31)%92,-14+(j*17)%21,1+j%3*.45,1.1,'#5b6448',null);
  });
}
function flower(c,p,v) {
  const open = .5-.5*Math.cos(TAU*(p+.23));
  if(v) ground(c,204,226,62);
  path(c,'M188 227 Q225 172 199 118 Q218 174 183 221Z','#65714f');
  for(const [x,y,a,s] of [[201,195,2.7,.86],[207,170,-.7,.8],[196,209,-.44,.73]]) at(c,x,y,a,()=>{
    path(c,'M0 0 Q17 -38 61 -16 Q39 8 0 0Z','#849174'); path(c,'M0 0 Q33 -13 58 -16 M15 -6 l12 -12 m-5 10 16 4 m-8 -7 12 -10 m-3 8 12 2',null,'#4e593e',1);
  },s);
  at(c,200,116,0,()=>{
    for(let j=0;j<13;j++) at(c,0,0,j*TAU/13+.26,()=>{
      path(c,'M-4 2 C-29 -15 -28 -54 -9 -68 Q3 -80 14 -64 C28 -49 25 -16 4 2Z',j%3===0?'#b87062':'#ca8a75');
      path(c,'M-2 -4 Q-12 -31 -7 -63 M3 -7 Q10 -42 6 -67 M9 -16 Q18 -43 15 -53',null,'#945547',.8);
    },.58+.42*open,.33+.67*open);
    oval(c,0,0,12+6*open,11+6*open,'#b0874a');
    for(let j=0;j<34;j++) { const a=j*2.4,r=2.35*Math.sqrt(j)*(.7+.3*open);oval(c,Math.cos(a)*r,Math.sin(a)*r,1,1,'#65492d',null); }
  });
}
function bone(c,l,w){path(c,`M${-w} 1 Q${-w-3} -6 0 -4 Q${w+3} -6 ${w} 1 L${w*.55} ${l*.6} L${w} ${l-2} Q${w+4} ${l+5} 0 ${l+3} Q${-w-4} ${l+5} ${-w} ${l-2} L${-w*.55} ${l*.4}Z`,'#e3c99e');}
function skeleton(c,p,v){
  const a=TAU*(p+.16), s=Math.sin(a);
  if(v) ground(c,205,222,84);
  at(c,202,126+5*Math.cos(a*2),-.18,()=>{
    for(const i of [-1,1]) {
      at(c,-8+i*5,27,1.0*s*i,()=>{bone(c,40,4.7);at(c,0,38,-.85*(1+Math.cos(a)*i),()=>{bone(c,39,4);path(c,'M-4 36 Q5 33 15 43 Q19 49 6 47 L-6 44Z','#dbc092');});});
      at(c,1+i*7,-16,-1.04*s*i,()=>{bone(c,31,3.8);at(c,0,29,-1.04-.39*Math.cos(a)*i,()=>{bone(c,25,2.9);oval(c,0,29,6,5,'#dfc59c');});});
    }
    bone(c,39,4);
    path(c,'M-15 16 Q-24 20 -16 34 L-7 38 1 30 9 36 Q22 27 14 18 Q5 24 0 22Z','#dec293');
    for(let j=0;j<5;j++) path(c,`M-1 ${-20+j*7} Q-31 ${-36+j*7} -25 ${-15+j*7} Q-11 ${j*7-8} 11 ${-15+j*7} Q24 ${-30+j*7} 3 ${-20+j*7}`,null,dark,2.8);
    bone(c,-25,3.8);
    at(c,11,-45,.21+.19*s,()=>{
      path(c,'M-24 -5 C-24 -24 0 -34 17 -19 Q28 -12 26 2 L22 8 25 13 18 18 H12 L10 23 -5 22 -8 12 Q-22 13 -24 -5Z','#e5cda3');
      oval(c,14,-2,7,6,dark,null);oval(c,24,7,2,3,dark,null);path(c,'M9 12 L21 14 M9 16 L17 17 M11 11 L10 19 M15 12 L14 19 M19 12 L18 17 M-21 -8 Q-16 -23 1 -24',null,sepia,1);
    });
  });
}
function couple(c,p,v){
  const t=TAU*p,step=Math.sin(t),twist=Math.cos(t);
  if(v) ground(c,201,227,89);
  at(c,193,156+4*twist,.09*step,()=>{
    for(const i of [-1,1]) path(c,`M-16 1 L-4 9 ${-18+17*step*i} 60 ${-28+17*step*i} 64 l-14 -1 2 -5 12 -5Z`,i<0?'#514942':'#37332e');
    path(c,'M-33 -42 Q-29 -59 -11 -60 L3 -53 Q8 -38 -1 -22 L-3 14 Q-16 20 -21 3 L-26 18 -41 13 Q-34 -15 -33 -42Z','#414e4a');
    path(c,'M-13 -56 -1 -53 -7 -29 -15 -48Z','#f0d5a8');
    path(c,'M-20 -53 Q-30 -67 -22 -79 Q-13 -90 0 -83 Q7 -76 6 -68 L9 -62 4 -59 2 -54 -8 -53Z','#cfaa7c');
    path(c,'M-23 -67 Q-30 -77 -21 -85 Q-9 -95 3 -82 L3 -76 Q-12 -81 -15 -68 L-18 -59Z',dark);
    at(c,24,-14,-.21*step,()=>{
      path(c,`M7 -10 Q8 5 19 10 Q${45+13*twist} 32 ${60+16*step} 56 Q40 72 15 66 Q-6 76 -30 64 Q-16 40 -13 26 Q-7 14 -7 -6Z`,'#ad6255');
      path(c,`M1 7 Q5 35 ${-13+8*step} 64 M6 18 Q15 47 15 65 M10 17 Q27 46 ${40+6*step} 62 M-28 62 Q-4 71 15 64 Q35 70 ${57+15*step} 55`,null,'#713e37',1.4);
      path(c,'M-8 -5 Q-12 -18 -13 -31 Q-10 -42 2 -41 Q16 -38 16 -29 L8 -1 Q1 2 -8 -5Z','#b87568');
      path(c,'M-3 -40 Q-5 -45 -3 -50 Q-17 -58 -14 -69 Q-11 -81 5 -78 Q20 -76 16 -60 L10 -52 9 -40Z','#dcb68a');
      path(c,'M-14 -66 Q-17 -78 -8 -83 Q-4 -94 9 -88 Q15 -86 14 -80 Q27 -72 15 -58 L11 -55 8 -70 Q-1 -66 -8 -72Z',dark);
      path(c,'M-9 -36 Q-19 -27 -31 -38 L-43 -49',null,'#d7ae83',5);
    });
    path(c,'M-30 -42 Q-34 -30 -21 -22 L7 -28 5 -36 -16 -31 -18 -43', '#45544d');
    oval(c,8,-32,5.5,4,'#dcb68a');
  });
}
function moon(c,p){
  const t=TAU*(p+.31),r=63,x=200,y=133,edge=-Math.cos(t)*r;
  oval(c,x,y,r,r,'#39424c','#654c36');
  c.save(); c.beginPath(); c.moveTo(x,y-r);
  for(let i=1;i<=80;i++){const a=i/80*Math.PI;c.lineTo(x+(t%TAU<Math.PI?1:-1)*Math.sin(a)*r,y-Math.cos(a)*r);}
  for(let i=79;i>=0;i--){const a=i/80*Math.PI;c.lineTo(x+(t%TAU<Math.PI?1:-1)*Math.sin(a)*edge,y-Math.cos(a)*r);}
  c.closePath();c.clip();oval(c,x,y,r,r,'#dfc891',null);
  for(const [dx,dy,s] of [[-30,-16,14],[21,20,16],[8,-27,10],[-17,33,8],[20,-8,5],[-12,5,7],[-38,-32,5],[38,-23,6],[5,49,4]]){
    oval(c,x+dx,y+dy,s,s*.68,'#c4a775','#a88a61',-.22);oval(c,x+dx+1,y+dy-1,s*.65,s*.41,'#d1b781',null,-.22);
    etch(c,x+dx-s*.5,y+dy+2,5,s*.23,.4,2,2,'#a1835e');
  }
  for(let j=0;j<70;j++){const a=j*2.4,rr=7.3*Math.sqrt(j);oval(c,x+Math.cos(a)*rr,y+Math.sin(a)*rr,.65,.65,'#957a52',null);}
  c.restore();
  for(const [xx,yy,s] of [[113,87,6],[285,147,7],[136,176,4],[265,61,4],[110,145,2],[290,100,2]]) {segment(c,xx-s,yy,xx+s,yy,sepia,.9);segment(c,xx,yy-s,xx,yy+s,sepia,.9);}
}
function metamorph(c,p,v){
  const t=TAU*p, progress=.5-.5*Math.cos(t);
  const smooth=n=>{const x=Math.min(1,Math.max(0,n));return x*x*(3-2*x);};
  const larva=1-smooth((progress-.18)/.24), adult=smooth((progress-.55)/.26), cocoon=1-Math.max(larva,adult);
  if(v) ground(c,202,216,78);
  const opacity=c.globalAlpha;
  if(larva>0){
    c.globalAlpha=opacity*larva;
    at(c,200,171,-.48*(1-larva),()=>{
      for(let j=0;j<10;j++){
        const x=-48+j*9.5,y=7*Math.sin(t*2+j*.62);
        oval(c,x,y,8,8+j*.2,'#7f8658');oval(c,x-1,y-3,4,1.9,'#bdba84',null);
        segment(c,x,y+6,x+2,y+10,sepia,1.4);
      }
      oval(c,44,0,10,10,'#9ca06b');oval(c,47,-2,1.4,1.4,dark,null);
      path(c,'M45 -3 Q53 -11 61 -11 M45 1 Q52 5 60 5',null,dark,1.4);
    },.9+.1*larva);
  }
  if(cocoon>0){
    c.globalAlpha=opacity*cocoon;
    at(c,201,130,.22*Math.sin(t*2),()=>{
      path(c,'M-5 -35 Q-9 -48 -3 -53 L0 -35 C19 -26 20 -4 11 17 Q6 32 -5 42 Q-15 37 -17 21 C-23 0 -20 -20 -5 -35Z','#8c9060');
      path(c,'M-6 -31 Q-2 -13 -10 1 Q-17 13 -9 31 M-19 1 Q-9 5 15 -4 M-19 10 Q-9 14 14 6 M-16 19 Q-8 23 10 16 M-14 28 Q-7 31 5 26',null,'#596045',1.3);
      path(c,'M-1 -28 Q10 -21 13 -12 Q9 -13 4 -17Z','#d4bc81',null);
      path(c,'M-27 -53 Q-9 -56 22 -52 M4 -54 Q14 -65 28 -58 Q18 -48 4 -54Z',null,sepia,1.7);
    });
  }
  if(adult>0){
    c.globalAlpha=opacity*adult;
    at(c,200,135-12*adult,.14*Math.sin(t*2),()=>{
      const span=(.35+.65*adult)*(.76+.23*Math.sin(t*3));
      for(const i of [-1,1]) at(c,0,0,0,()=>{
        path(c,'M2 0 Q26 -57 71 -66 Q115 -77 103 -43 Q96 -20 69 -5 Q96 5 75 34 Q53 55 27 29 L4 10Z','#b87758');
        path(c,'M11 0 Q43 -47 96 -57 Q88 -29 49 -8 Q77 3 68 23 Q48 42 14 11Z','#dab381');
        path(c,'M10 5 Q49 -17 95 -54 M14 7 Q46 -5 72 17 M23 -4 56 -42 M28 5 Q47 10 56 30',null,sepia,1.9);
        for(const [x,y,s] of [[88,-48,4],[67,-37,3],[67,14,4],[55,22,3],[37,-14,3]]) oval(c,x,y,s,s*.64,'#5f4538',null);
      },i*span);
      oval(c,0,6,6,29,dark);oval(c,0,-17,7,7,'#6c4b32');
      path(c,'M-4 -21 Q-7 -36 -15 -39 M4 -21 Q7 -36 15 -39 M-1 -10 Q-4 2 -1 25',null,sepia,1.7);
    },.74+.26*adult);
  }
  c.globalAlpha=opacity;
}
export const studies = [
  ['The Galloping Horse','Horse',horse], ['The Flying Bat','Bat',bat], ['The Jumping Frog','Frog',frog], ['The Blooming Flower','Flower',flower],
  ['The Running Skeleton','Skeleton',skeleton], ['The Dancing Couple','Dancers',couple], ['The Moon','Moon',moon], ['The Metamorphosis','Metamorphosis',metamorph],
];
export function drawStudy(c, study, phase, vignette = false) {
  c.save(); c.lineCap='round'; c.lineJoin='round'; studies[study][2](c,phase,vignette); c.restore();
}
