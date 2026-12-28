import { studies, drawStudy } from './studies.js';
import { Rotation, shortest, DEG, TURN, coast } from './motion.js';
import { Renderer, papers } from './renderer.js';

const $ = id => document.getElementById(id);
const stage = $('stage'), cards = $('cards'), form = $('settings-form');
const tracker = new Rotation(), renderer = new Renderer($('disc'));
const defaults = {cycles:1, sensitivity:1, frames:24, direction:1, mode:'magic', paper:'ivory', size:1, compensate:true, inertia:false};
const ranges = {cycles:[.25,8],sensitivity:[.5,2],frames:[4,48],size:[.55,1.15]};
const settings = {...defaults};
let selected=0, dirty=true, session='', pending=false, pointer=null, fling=0, lastRAF=0, fps=60, currentFrame=0;
let controller, wake, revealUntil=0, lastDiagnostic=0, motionWasActive=false, stillAt=0, previousFocus;
const number = n => String(n+1).padStart(2,'0');
const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
const get = key => {try{return JSON.parse(localStorage.getItem(key));}catch{return null;}};
const put = (key,val) => {try{localStorage.setItem(key,JSON.stringify(val));}catch{/* Private browsing. */}};
function setting(key,value){
  if(key in ranges){if(value===''||!Number.isFinite(+value))return settings[key];const n=clamp(+value,...ranges[key]);return key==='frames'?Math.round(n):n;}
  if(key==='mode')return ['magic','disc','kaleido'].includes(value)?value:defaults[key];
  if(key==='paper')return Object.hasOwn(papers,value)?value:defaults[key];
  if(key==='direction')return +value===-1?-1:1;
  return typeof value==='boolean'?value:defaults[key];
}
function updateSettingsUI(){
  for(const key of Object.keys(settings)){
    const field=form.elements.namedItem(key);
    if(field.type==='checkbox')field.checked=settings[key];else field.value=settings[key];
  }
  $('sensitivity-value').textContent=`${settings.sensitivity}×`;
  $('size-value').textContent=`${Math.round(settings.size*100)}%`;
  const [lit,edge,paper]=papers[settings.paper];
  document.documentElement.style.setProperty('--paper',paper);
  document.documentElement.style.setProperty('--paper-lit',settings.paper==='ivory'?'#fbf6ea':lit);
  document.documentElement.style.setProperty('--paper-edge',settings.paper==='ivory'?'#f2e9d9':edge);
  document.querySelector('meta[name=theme-color]').content=papers[settings.paper][2];
  dirty=true;
}
const saved=get('zoetrope-settings');
if(saved && typeof saved==='object') for(const key of Object.keys(settings)) if(Object.hasOwn(saved,key))settings[key]=setting(key,saved[key]);
updateSettingsUI();
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('input',e=>{
  const {name,type,checked,value}=e.target;
  if(!Object.hasOwn(settings,name))return;
  settings[name]=setting(name,type==='checkbox'?checked:value);
  if(type!=='number')updateSettingsUI();else dirty=true;
  if(name==='inertia' && !checked && session!=='virtual')stopSpin();
  put('zoetrope-settings',settings);
});
form.addEventListener('change',updateSettingsUI);

function selectStudy(i){
  selected=i;
  [...cards.children].forEach((card,j)=>card.setAttribute('aria-pressed',String(i===j)));
  $('figure-id').textContent=`FIG. ${number(i)}`;
  $('figure-name').textContent=studies[i][0].toUpperCase();
  dirty=true;
}
studies.forEach(([label],i)=>{
  const button=document.createElement('button');button.className='card';button.type='button';
  const index=document.createElement('small');index.textContent=number(i);index.setAttribute('aria-hidden','true');
  const art=document.createElement('canvas');art.width=210;art.height=172;art.setAttribute('aria-hidden','true');
  const title=document.createElement('b');title.textContent=label;
  const c=art.getContext('2d');c.translate(-9,-3);c.scale(.57,.66);
  drawStudy(c,i,i===7?.47:i===2?.34:0);
  button.append(index,art,title);cards.append(button);
  button.addEventListener('click',()=>selectStudy(i));
});
selectStudy(0);
function scrollCards(direction){
  const stride=cards.children[1].offsetLeft-cards.children[0].offsetLeft;
  cards.scrollBy({left:stride*direction*2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
const carouselState=()=>{$('previous').disabled=cards.scrollLeft<=2;$('next').disabled=cards.scrollLeft+cards.clientWidth>=cards.scrollWidth-2;};
$('next').addEventListener('click',()=>scrollCards(1));$('previous').addEventListener('click',()=>scrollCards(-1));
cards.addEventListener('scroll',carouselState,{passive:true});new ResizeObserver(carouselState).observe(cards);

for(const button of document.querySelectorAll('[data-open]'))button.addEventListener('click',()=>{
  const dialog=$(button.dataset.open);if(!dialog.open)dialog.showModal();
});
for(const dialog of document.querySelectorAll('dialog')){
  dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();
  });
}
$('calibrate').addEventListener('click',()=>{tracker.calibrate(); dirty=true;$('calibrated').textContent='Upright set · frame 1';});
function syncScreen(){
  const old=tracker.screen;
  tracker.setScreen(session==='motion'?(screen.orientation?.angle ?? window.orientation ?? 0)*DEG:0);
  dirty ||= tracker.screen!==old;
}
screen.orientation?.addEventListener?.('change',syncScreen);
window.addEventListener('orientationchange',()=>{syncScreen();setTimeout(syncScreen,150);});

function setNotice(message){$('notice').textContent=message;$('notice').hidden=!message;}
function reveal(){revealUntil=performance.now()+2800;setControls(true);}
function setControls(show){
  $('immersive-controls').hidden=!session||!show;
  $('spin-controls').hidden=session!=='virtual'||!show;
}
async function keepAwake(){
  if(!session||document.hidden||wake||!navigator.wakeLock)return;
  try{
    const lock=await navigator.wakeLock.request('screen');
    if(!session||document.hidden||wake){await lock.release();return;}
    wake=lock;lock.addEventListener('release',()=>{if(wake===lock)wake=null;},{once:true});
  }catch{/* Optional on iOS and restricted browser contexts. */}
}
function enter(mode){
  previousFocus=document.activeElement;
  stopSpin();tracker.use('');session=mode;syncScreen();tracker.calibrate();dirty=true;
  motionWasActive=false;stillAt=0;revealUntil=0;
  document.body.classList.add('immersive');
  document.querySelector('.masthead').inert=true;
  for(const selector of ['.intro','.collection','main footer'])document.querySelector(selector).inert=true;
  $('source-label').textContent=mode==='motion'?'Motion enabled':'Virtual spin';
  setControls(true);stage.focus({preventScroll:true});keepAwake();
}
function leave(){
  if(!session)return;
  session='';controller?.abort();controller=null;stopSpin();tracker.use('');syncScreen();tracker.calibrate();dirty=true;
  document.body.classList.remove('immersive');document.querySelector('.masthead').inert=false;
  for(const selector of ['.intro','.collection','main footer'])document.querySelector(selector).inert=false;
  wake?.release().catch(()=>{});wake=null;setControls(false);
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  previousFocus?.focus({preventScroll:true});
}
function fullscreen(){
  try{document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.catch(()=>{});}catch{/* CSS immersive viewport on iPhone. */}
}
$('back').addEventListener('click',leave);
$('virtual').addEventListener('click',()=>{if(pending)return;setNotice('');enter('virtual');fullscreen();});
$('flick').addEventListener('click',()=>{fling=(fling<0?-1:1)*8.5;revealUntil=0;stage.focus({preventScroll:true});});
$('brake').addEventListener('click',()=>{stopSpin();reveal();});

function permission(api){
  if(!api)return Promise.resolve(false);
  try{return typeof api.requestPermission==='function' ? Promise.resolve(api.requestPermission()).then(result=>result==='granted',()=>false) : Promise.resolve(true);}
  catch{return Promise.resolve(false);}
}
$('enable').addEventListener('click',async()=>{
  if(pending)return;
  if(!window.isSecureContext){setNotice('Motion sensors need HTTPS. You can still drag the disc or try virtual spin.');return;}
  pending=true;$('enable').disabled=true;$('virtual').disabled=true;
  setNotice('Listening for your phone’s motion sensors…');
  // Both permission requests originate from the same click (iOS gesture requirement).
  try{
    const [gyro,orient]=await Promise.all([permission(window.DeviceMotionEvent),permission(window.DeviceOrientationEvent)]);
    if(!gyro&&!orient){setNotice('Motion access is unavailable. You can still drag the disc or try virtual spin.');return;}
    controller=new AbortController();
    const opts={signal:controller.signal,passive:true};
    let received=false, waiting, timer;
    const detect=()=>{if(!received){received=true; clearTimeout(timer); waiting(true);}};
    const result=new Promise(resolve=>{waiting=resolve;timer=setTimeout(()=>resolve(false),2200);});
    if(gyro)window.addEventListener('devicemotion',e=>{
      const z=e.rotationRate?.alpha;
      if(!Number.isFinite(z))return;
      detect();
      if(session==='motion')tracker.gyro(z,performance.now());
    },opts);
    if(orient)window.addEventListener('deviceorientation',e=>{
      if(!Number.isFinite(e.alpha))return;
      detect();
      if(session==='motion' && Math.abs(e.beta ?? 0)<55 && Math.abs(e.gamma ?? 0)<55)tracker.orientation(e.alpha,performance.now());
    },opts);
    if(await result){enter('motion');setNotice('');fullscreen();}
    else{controller.abort();controller=null;setNotice('No sensor signal was found. Drag the disc or try virtual spin instead.');}
  }finally{pending=false;$('enable').disabled=false;$('virtual').disabled=false;}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopSpin();if(session==='motion')tracker.use('');}
  else keepAwake();
});

function point(event){const r=stage.getBoundingClientRect(),x=event.clientX-r.left-r.width/2,y=event.clientY-r.top-r.height/2;return {a:Math.atan2(y,x),r:Math.hypot(x,y)};}
function stopSpin(){fling=0;tracker.velocity=0;}
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointer)return;
  stage.setPointerCapture(e.pointerId);
  if(session!=='motion')stopSpin();
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,point:point(e),time:performance.now(),speed:0,travelled:false};
});
stage.addEventListener('pointermove',e=>{
  if(pointer?.id!==e.pointerId||session==='motion')return;
  const now=performance.now(),next=point(e), dt=clamp((now-pointer.time)/1000,.006,.2);
  if(Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>4)pointer.travelled=true;
  const delta=pointer.travelled&&next.r>14&&pointer.point.r>14?shortest(next.a-pointer.point.a):0;
  tracker.manual(delta,dt);pointer.speed=.25*pointer.speed+.75*tracker.velocity;pointer.point=next;pointer.time=now;
});
function endPointer(e,allow){
  if(pointer?.id!==e.pointerId)return;
  if(allow&&pointer.travelled&&session!=='motion'&&(session==='virtual'||settings.inertia)&&performance.now()-pointer.time<105){fling=clamp(pointer.speed,-19,19);revealUntil=0;}
  else if(session!=='motion') tracker.velocity=0;
  if(allow&&!pointer.travelled&&session)reveal();pointer=null;
}
stage.addEventListener('pointerup',e=>endPointer(e,true));
stage.addEventListener('pointercancel',e=>endPointer(e,false));
stage.addEventListener('lostpointercapture',e=>endPointer(e,false));
stage.addEventListener('keydown',e=>{
  if(session!=='motion'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
    e.preventDefault();stopSpin();tracker.manual((e.key==='ArrowRight'?1:-1)*TURN/settings.frames);
  }else if(session&&(e.key===' '||e.key==='Enter')){e.preventDefault();reveal();}
});
document.addEventListener('pointerup',e=>{if(session&&!e.target.closest('button,dialog,.stage'))reveal();});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&session&&!document.querySelector('dialog[open]'))leave();
  if(e.shiftKey&&e.key.toLowerCase()==='d'&&!['INPUT','SELECT'].includes(e.target.tagName))$('debug').hidden=!$('debug').hidden;
});
$('debug-toggle').addEventListener('click',()=>{$('debug').hidden=!$('debug').hidden;});

let prevAngle,prevReference;
new ResizeObserver(()=>{dirty=true;}).observe(stage);
function render(now){
  const dt=lastRAF?clamp((now-lastRAF)/1000,0,.06):0;lastRAF=now;
  if(dt>0)fps=fps*.94+.06/dt;
  if(session==='motion')tracker.idle(now);
  if(fling && dt>0){const spin=coast(fling,dt);fling=spin.velocity;tracker.manual(spin.delta,dt);if(!fling)tracker.velocity=0;}
  if(session){
    const moving=Math.abs(tracker.velocity)>.22;
    if(moving){motionWasActive=true;stillAt=now;}
    // Leave controls hidden when the artwork stops; a tap always reveals them.
    const virtualRest=session==='virtual'&&!moving&&now-stillAt>450&&fling===0;
    const show=!motionWasActive||now<revealUntil||virtualRest||Boolean(document.querySelector('dialog[open]'));
    if($('immersive-controls').hidden===show)setControls(show);
  }
  if(dirty || prevAngle!==tracker.angle || prevReference!==tracker.artworkAngle){
    renderer.resize();currentFrame=renderer.draw(settings,selected,tracker.travel,tracker.artworkAngle,tracker.angle-tracker.reference,session==='motion');
    prevAngle=tracker.angle;prevReference=tracker.artworkAngle;dirty=false;
  }
  if(!$('debug').hidden && now-lastDiagnostic>150){
    lastDiagnostic=now;
    $('debug').textContent=`INPUT  ${tracker.source||session||'manual'}\nRATE   ${(tracker.velocity/DEG).toFixed(1)} °/s\nANGLE  ${(tracker.angle/DEG).toFixed(1)}°\nRPM    ${(tracker.velocity/TURN*60).toFixed(1)}\nFRAME  ${(currentFrame??0)+1} / ${settings.frames}\nFPS    ${Math.round(fps)}`;
  }
  requestAnimationFrame(render);
}
document.fonts.ready.then(()=>{renderer.faceKey='';dirty=true;});
requestAnimationFrame(render);
