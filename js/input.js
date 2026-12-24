// Tastatur und Touch -> einheitliche Eingaben
import {Pad} from './gamepad.js';
import {noInput,TECH} from './combat.js';
export const KEYS={KeyJ:'jirugi',KeyK:'ap',KeyL:'dollyo',Semicolon:'dollyoH',KeyU:'yop',KeyI:'naeryo',KeyO:'dwit',KeyP:'huryeo'};
export const LABEL={jirugi:'J',ap:'K',dollyo:'L',dollyoH:'Ö',yop:'U',naeryo:'I',dwit:'O',huryeo:'P'};
export const touchDev=()=>matchMedia('(pointer:coarse)').matches;
export class Input{
  constructor(){this.k=new Set();this.q=null;this.st=[0,0];this.tb=false;this.on=false;this.pad=new Pad(this);
    addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;if(this.on&&(KEYS[e.code]||['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyF'].includes(e.code)))e.preventDefault();if(e.repeat)return;this.k.add(e.code);if(!this.on)return;if(KEYS[e.code])this.q={tech:KEYS[e.code]};else if(e.code==='KeyF')this.q={feint:true};else if(e.code.startsWith('Shift'))this.q={dodge:true}});
    addEventListener('keyup',e=>this.k.delete(e.code));addEventListener('blur',()=>this.k.clear());
    const s=document.getElementById('stick'),n=s.firstElementChild;s.dataset.k='stick';let id=null;const mv=e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2),l=Math.max(1,Math.hypot(x,y));this.st=[x/l,y/l];n.style.transform=`translate(${x/l*r.width*.3}px,${y/l*r.width*.3}px)`};
    s.addEventListener('pointerdown',e=>{id=e.pointerId;s.setPointerCapture(id);mv(e)});s.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});const up=e=>{if(e.pointerId===id){id=null;this.st=[0,0];n.style.transform=''}};s.addEventListener('pointerup',up);s.addEventListener('pointercancel',up);
    const P=document.getElementById('pads');const B=[['block','Block',''],['dodge','Aus-<br>weichen',''],['feint','Finte',''],['jirugi','Faust','1'],['yop','Yop<br>Chagi','2'],['naeryo','Naeryo','3'],['dwit','Dwit','4'],['huryeo','Huryeo','6'],['ap','Ap<br>Chagi','2'],['dollyo','Dollyo<br>Chagi','2'],['dollyoH','Dollyo<br>Kopf','3']];
    for(const[k,l,p]of B){const b=document.createElement('button');b.dataset.k=k;b.innerHTML=l+(p?`<small>${p} P</small>`:'');b.className=p?'':'d';if(k==='ap')b.style.gridColumn='2';b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('dn');navigator.vibrate?.(8);if(k==='block')this.tb=true;else this.q=TECH[k]?{tech:k}:{[k]:true}});const u=()=>{b.classList.remove('dn');if(k==='block')this.tb=false};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);P.append(b)}
    addEventListener('contextmenu',e=>e.preventDefault())}
  clear(){this.q=null}
  // liefert die Eingabe für einen Schritt der Kampflogik
  read(){const i=noInput(),K=c=>this.k.has(c);i.mx=(K('KeyD')||K('ArrowRight')?1:0)-(K('KeyA')||K('ArrowLeft')?1:0);i.mz=(K('KeyS')||K('ArrowDown')?1:0)-(K('KeyW')||K('ArrowUp')?1:0);
    if(Math.abs(this.st[0])>.35)i.mx=Math.sign(this.st[0]);if(Math.abs(this.st[1])>.55)i.mz=Math.sign(this.st[1]);const g=this.pad;if(g.active){if(g.mx)i.mx=g.mx;if(g.mz)i.mz=g.mz}i.block=K('Space')||this.tb||(g.active&&g.block);if(this.q){Object.assign(i,this.q);this.q=null}return i}
}
