import { drawStudy, TAU } from './studies.js';
import { frameAt, mod, shortest } from './motion.js';

const ink = '#725238', red = '#943f31';
export const papers = {ivory:['#f8efda','#ebd9b6','#f7f1e5'],rose:['#f4e1d7','#e6c5b5','#f4e7dd'],sage:['#edf0d9','#d2d7ad','#eceddb'],blue:['#e8edeb','#cad7d8','#e7eeed'],gold:['#faefd0','#e4c98c','#f4ead1']};
const circle = (c,r,color,width=1) => {c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
function line(c,x,y,ex,ey,color,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function diamond(c,x,y,r,color){c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.72,y);c.lineTo(x,y+r);c.lineTo(x-r*.72,y);c.closePath();c.fillStyle=color;c.fill();}
function text(c,label,y,color=ink,font='600 10px DM, sans-serif',tracking=2.5){
  c.font=font;c.fillStyle=color;c.textBaseline='middle';c.textAlign='left';
  let x=-(c.measureText(label).width + (label.length-1)*tracking)/2;
  for(const ch of label){c.fillText(ch,x,y);x+=c.measureText(ch).width+tracking;}
}
function arcText(c,label,r,center,sign){
  c.font='600 10px DM, sans-serif'; c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;
  const widths=[...label].map(ch=>c.measureText(ch).width+2.5);
  let dist=-widths.reduce((a,b)=>a+b,0)/2;
  [...label].forEach((ch,i)=>{c.save();c.rotate(center+sign*(dist+widths[i]/2)/r);c.translate(0,sign*-r);c.fillText(ch,0,0);c.restore();dist+=widths[i];});
}
function flourish(c,y){
  diamond(c,0,y,5,red);
  for(const d of [-1,1]){
    c.save();c.scale(d,1);c.translate(0,y);
    c.strokeStyle='#a58057';c.lineWidth=.8;c.beginPath();c.moveTo(9,0);c.bezierCurveTo(17,-6,24,-5,24,-1);c.bezierCurveTo(23,5,17,4,17,1);c.bezierCurveTo(18,-2,26,-1,33,0);c.lineTo(49,0);c.stroke();c.restore();
  }
}
export class Renderer {
  constructor(canvas){this.canvas=canvas;this.c=canvas.getContext('2d');this.face=document.createElement('canvas');}
  resize(){
    const dpr=Math.min(2.5,devicePixelRatio||1), width=Math.round(this.canvas.clientWidth*dpr);
    if (!width || width===this.canvas.width && this.canvas.height===width && this.scale) return false;
    this.canvas.width=this.canvas.height=this.face.width=this.face.height=width;
    this.scale=width/500; this.faceKey=''; return true;
  }
  buildFace(settings){
    const c=this.face.getContext('2d'), s=this.scale;
    c.setTransform(s,0,0,s,250*s,250*s);c.clearRect(-250,-250,500,500);
    const [light,edge]=papers[settings.paper];
    c.save();c.shadowColor='#684c384d';c.shadowBlur=17*s;c.shadowOffsetY=6*s;
    c.beginPath();c.arc(0,0,233,0,TAU);c.fillStyle=edge;c.fill();c.restore();
    c.save();c.beginPath();c.arc(0,0,233,0,TAU);c.clip();
    const g=c.createRadialGradient(-36,-52,18,0,0,235);g.addColorStop(0,light);g.addColorStop(.72,light);g.addColorStop(1,edge);
    c.fillStyle=g;c.fillRect(-233,-233,466,466);
    let seed=1868;
    const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
    for(let i=0;i<12500;i++) {const x=rand()*466-233,y=rand()*466-233,a=rand(); c.fillStyle=i%3?'#7b5e3e16':'#fffaf358';c.fillRect(x,y,.22+a*.62,.17+a*.46);}
    circle(c,232,'#956e4c',1);circle(c,228,'#a07e55',.75);circle(c,224,'#c4a77c',.6);
    circle(c,203,'#8d6841',1);circle(c,198,'#ad895e',.6);
    for(let i=0;i<120;i++){
      const long=i%5===0, middle=i%5===2; c.save();c.rotate(i*TAU/120);
      line(c,0,-221,0,long?-207:middle?-212:-216,long?red:'#9c7952',long?1.3:.7);
      if(long&&i%15===0) diamond(c,0,-206,2.5,red); c.restore();
    }
    if(settings.mode!=='disc'){
      circle(c,165,'#a6885b91',.8);circle(c,161,'#a6885b91',.6);
      arcText(c,'THE POCKET ZOETROPE',182,0,1);arcText(c,'STUDIES IN MOTION',181,0,-1);
      for(const x of [-181,181]){diamond(c,x,0,8,red);diamond(c,x,0,3.1,light);diamond(c,x,-13,1.8,ink);diamond(c,x,13,1.8,ink);}
      flourish(c,-115);flourish(c,113);
    }else{
      circle(c,179,ink,.8);circle(c,105,ink,.7);circle(c,99,'#a07e55',.6);diamond(c,0,0,9,red);
    }
    c.restore();
  }
  draw(settings, study, travel, artworkAngle, rawAngle, physical){
    if(!this.scale)return;
    const key=settings.paper+settings.mode;
    if(key!==this.faceKey){this.buildFace(settings);this.faceKey=key;}
    const c=this.c,s=this.scale; c.setTransform(s,0,0,s,250*s,250*s);c.clearRect(-250,-250,500,500);
    c.drawImage(this.face,-250,-250,500,500);
    const art=(x,y,w,angle,phase,v=false)=>{c.save();c.translate(x,y);c.rotate(angle);c.scale(w/400,w/400);c.translate(-200,-135);drawStudy(c,study,phase,v);c.restore();};
    const phase=frameAt(travel,settings)/settings.frames;
    const adjustment=settings.compensate?artworkAngle:0;
    if(settings.mode==='magic'){
      art(0,0,339*settings.size,mod(adjustment,TAU),phase,true);
    }else if(settings.mode==='disc'){
      // The plate turns under a fixed observer-space aperture. The nearest
      // printed station remains visible even at the midpoint between stations.
      const discAngle=physical?0:mod(rawAngle,TAU), aperture=physical?mod(artworkAngle,TAU):0, count=settings.frames;
      const halfSlit=Math.min(.33,Math.PI/count*.92), stamp=Math.min(90,720/count)*settings.size;
      c.save();c.rotate(aperture);
      c.beginPath();c.arc(0,0,191,-Math.PI/2-halfSlit,-Math.PI/2+halfSlit);c.arc(0,0,102,-Math.PI/2+halfSlit,-Math.PI/2-halfSlit,true);c.closePath();c.fillStyle='#b7874940';c.fill();c.lineWidth=1;c.strokeStyle=red;c.stroke();
      diamond(c,0,-187,5,red);c.restore();
      for(let i=0;i<count;i++){
        const a=i*TAU/count+discAngle, distance=Math.abs(shortest(a-aperture));
        c.globalAlpha=distance<=Math.PI/count+1e-6?1:.16;
        art(142*Math.sin(a),-142*Math.cos(a),stamp,a,frameAt(-i*TAU/count,settings)/settings.frames);
        c.save();c.rotate(a);line(c,0,-178,0,-169,ink);c.restore();
      }
      c.globalAlpha=1;
      art(0,0,181*settings.size,mod(adjustment,TAU),phase);
    }else{
      c.save();c.rotate(mod(adjustment,TAU));
      for(const [r,n,d,w] of [[126,10,1,68],[66,6,-1.5,59]])for(let j=0;j<n;j++){
        const a=j/n*TAU+mod(travel*d*.22,TAU);
        const f=frameAt(travel*d+j/n*TAU,settings)/settings.frames;
        art(r*Math.sin(a),-r*Math.cos(a),w*settings.size,a,f);
      }
      art(0,0,84*settings.size,0,phase);c.restore();
    }
    c.save();c.rotate(physical?mod(artworkAngle,TAU):0);c.beginPath();c.moveTo(-6,-238);c.lineTo(0,-226);c.lineTo(6,-238);c.closePath();c.fillStyle=red;c.fill();c.restore();
    return Math.round(phase*settings.frames);
  }
}
