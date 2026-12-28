import test from 'node:test';
import assert from 'node:assert/strict';
import { Rotation, frameAt, shortest, coast, DEG, TURN } from '../src/motion.js';
const defaultSettings={frames:24,cycles:1,sensitivity:1,direction:1};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} ≠ ${b}`);

test('24 discrete frames match the example in both directions',()=>{
  for(const [angle,frame] of [[0,0],[14.99,0],[15,1],[30,2],[90,6],[180,12],[270,18],[360,0],[-15,23],[-30,22],[735,1]]){
    assert.equal(frameAt(angle*DEG,defaultSettings),frame);
  }
});
test('settings affect progress but not counter-rotation',()=>{
  const r=new Rotation();r.manual(45*DEG);
  assert.equal(frameAt(r.travel,{...defaultSettings,cycles:2,sensitivity:2,direction:-1}),12);
  close(r.artworkAngle,-45*DEG);
});
test('gyro integrates multiple turns, ignores jitter and responds to a reversal immediately',()=>{
  const r=new Rotation();let t=0;
  r.gyro(-720,t);
  for(let i=0;i<100;i++)r.gyro(-720,t+=20);
  close(r.angle,4*TURN);
  for(let i=0;i<30;i++)r.gyro(i%2?.12:-.18,t+=20);
  close(r.angle,4*TURN);assert.equal(r.velocity,0);
  for(let i=0;i<25;i++)r.gyro(360,t+=20);
  close(r.angle,3.5*TURN);close(r.artworkAngle,-3.5*TURN);
  r.gyro(-720,t+=1000);close(r.angle,3.5*TURN);
  r.idle(t+300);assert.equal(r.velocity,0);
});
test('orientation fallback unwraps headings, supports slow motion and yields to gyro',()=>{
  const r=new Rotation();r.orientation(1,0);r.orientation(359,20);
  close(r.angle,2*DEG);r.orientation(359.2,40);close(r.angle,2*DEG);
  r.orientation(1,60);close(r.angle,0);
  r.gyro(-100,80);assert.equal(r.orientation(12,100),false);
  assert.equal(r.orientation(1,700),true);close(r.angle,0);
});
test('screen orientation and calibration never alter raw angle',()=>{
  const r=new Rotation();r.manual(30*DEG);r.setScreen(90*DEG);
  close(r.artworkAngle,-120*DEG);close(r.travel,30*DEG);
  r.calibrate();close(r.artworkAngle,0);close(r.travel,0);close(r.angle,30*DEG);
  r.setScreen(0);close(r.artworkAngle,90*DEG);close(r.travel,0);
});
test('touch wraps across ±180° and simulated inertia is timestep-independent and signed',()=>{
  close(shortest(-358*DEG),2*DEG);close(shortest(358*DEG),-2*DEG);
  const part=coast(-5,.032), half=coast(-5,.016), rest=coast(half.velocity,.016);
  close(part.delta,half.delta+rest.delta);close(part.velocity,rest.velocity);
  assert.ok(part.delta<0);assert.equal(coast(.055,.016).velocity,0);
});
