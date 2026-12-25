// Gamepad (Xbox-Belegung, PlayStation gleich angeordnet): Kampf, Menüs und Vibration.
export const PADLABEL={dollyo:'A',dollyoH:'B',ap:'X',naeryo:'Y',yop:'RT+A',huryeo:'RT+B',jirugi:'RT+X',dwit:'RT+Y'};
const T1=['dollyo','dollyoH','ap','naeryo'],T2=['yop','huryeo','jirugi','dwit'];
export class Pad{
  constructor(input){this.i=input;this.prev=[];this.active=false;this.mx=this.mz=0;this.block=false;this.rep=0;this.rumbleOn=true;addEventListener('gamepaddisconnected',()=>{this.active=false;this.mx=this.mz=0;this.block=false;this.onchange?.()})}
  get(){try{for(const g of navigator.getGamepads?.()||[])if(g&&g.connected!==false&&g.buttons.length>=10)return g}catch{}return null}
  // einmal pro Bild; menu: Rückrufe für die Menüs, solange nicht gekämpft wird
  poll(menu,dt=.016){const g=this.get();if(!g){this.pad=null;return}this.pad=g;const b=g.buttons.map(x=>x.pressed||x.value>.45),hit=k=>b[k]&&!this.prev[k],ax=g.axes[0]||0,ay=g.axes[1]||0;
    if(!this.active&&(b.some(Boolean)||Math.hypot(ax,ay)>.6)){this.active=true;this.onchange?.()}
    const X=Math.abs(ax)>.4?Math.sign(ax):b[15]?1:b[14]?-1:0,Y=Math.abs(ay)>.5?Math.sign(ay):b[13]?1:b[12]?-1:0;
    if(menu){this.mx=this.mz=0;this.block=false;this.rep-=dt;if(X||Y){if(!this.held||this.rep<=0){menu.move(X,Y);this.rep=this.held?.13:.38;this.held=true}}else this.held=false;if(hit(0))menu.ok();if(hit(1))menu.back();if(hit(9))menu.start()}
    else{this.mx=X;this.mz=Y;this.block=!!(b[6]);const m=b[7];for(let k=0;k<4;k++)if(hit(k))this.i.q={tech:(m?T2:T1)[k]};if(hit(5))this.i.q={dodge:true};if(hit(4))this.i.q={feint:true};if(hit(9))this.onstart?.();if(b.some((v,k)=>v&&!this.prev[k]))this.onpress?.()}
    this.prev=b}
  rumble(strong,weak,ms){if(!this.rumbleOn)return;
    // Handy ohne Gamepad: kurzer, zur Wucht passender Stoß des Geräts selbst
    if(!this.active){if(this.handy??=matchMedia('(pointer:coarse)').matches&&!!navigator.vibrate)try{navigator.vibrate(Math.round(Math.min(65,8+ms*.38*Math.min(1,strong))))}catch{}return}
    try{this.pad?.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:Math.min(1,strong),weakMagnitude:Math.min(1,weak)})?.catch?.(()=>{})}catch{}}
}
// Auswahl in Menüs: zum nächsten sichtbaren Knopf in Drückrichtung
export function moveFocus(X,Y){const L=[...document.querySelectorAll('#ui button,#ui input')].filter(e=>e.offsetParent&&!e.disabled);if(!L.length)return;const c=document.activeElement;if(!L.includes(c)){(document.querySelector('#ui .p')||L[0]).focus();return}
  if(c.type==='range'&&X){c.value=+c.value+X*(+c.step||.05);c.dispatchEvent(new Event('input'));return}
  const r=c.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2;let best=null,bs=1e9;for(const e of L){if(e===c)continue;const q=e.getBoundingClientRect(),dx=q.x+q.width/2-cx,dy=q.y+q.height/2-cy,a=X?dx*X:dy*Y,s=X?Math.abs(dy):Math.abs(dx);if(a<4)continue;const v=a+s*(X?3:.8);if(v<bs){bs=v;best=e}}if(best){best.focus();best.scrollIntoView({block:'nearest'})}}
