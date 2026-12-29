import { Hra as h } from './js/hlavni.js';
import { Menu } from './js/menu.js';
import { english } from './js/jazyk.js';

const canvas = document.querySelector('#platno');
const fingers = new Map();
const active = () => h.bezi && !h.film && !Menu.otevreno();
function key(code) {
  for (const type of ['keydown', 'keyup'])
    window.dispatchEvent(new KeyboardEvent(type, {code, cancelable:true}));
}
window.mobileBack = () => {
  const button = document.querySelector('#menu [data-a=zpet]');
  if (button) button.click();
  else if (h.bezi || h.film) key('Escape');
  else return false;
  return true;
};
window.mobilePause = () => {
  fingers.clear();
  if (active() && !h.pauza) h.pauzaMenu();
};

const bar = document.createElement('div');
bar.id = 'touch';
for (const [label, action] of [
  [english ? 'Army' : 'Armáda', () => key('F2')],
  [english ? 'Hero' : 'Hrdina', () => key('F3')],
  ['×', () => h.mod ? h.zrusMod() : h.zvol([])]
]) {
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = action;
  bar.append(button);
}
document.body.append(bar);

function span() {
  const [a,b] = fingers.values();
  return Math.max(12, Math.hypot(a.x-b.x, a.y-b.y));
}
function gesture(e) {
  if (e.pointerType === 'mouse') return;
  e.stopImmediatePropagation();
  const id = e.pointerId, x = e.clientX, y = e.clientY;
  if (!active()) { fingers.clear(); return; }
  if (e.type === 'pointerdown') {
    canvas.setPointerCapture(id);
    fingers.set(id, {x,y,start:performance.now(),drag:false});
    if (fingers.size > 1) for (const f of fingers.values()) f.drag = true;
    return;
  }
  const f = fingers.get(id);
  if (!f) return;
  if (e.type === 'pointermove') {
    const k = h.S.K;
    if (fingers.size > 1) {
      const old = span();
      Object.assign(f,{x,y});
      k.d *= old / span();
    } else if (f.drag || Math.hypot(x-f.x,y-f.y)>10) {
      h.sledovat = null;
      const v = k.d / innerHeight * 1.15, dx = (f.x-x)*v, dz = (f.y-y)*v*1.2;
      k.x += dx*Math.cos(k.u) + dz*Math.sin(k.u);
      k.z += dz*Math.cos(k.u) - dx*Math.sin(k.u);
      Object.assign(f,{x,y,drag:true});
    }
    return;
  }
  fingers.delete(id);
  if (e.type !== 'pointerup' || f.drag) return;
  const target = h.pod(x,y), ground = h.S.zeme(x,y);
  if (h.mod && h.mod.typ !== 'menuStavby') h.potvrdMod(ground,e);
  else if (!h.vyber.size || (target?.vl === h.ja && performance.now()-f.start < 450))
    h.zvol(target ? [target] : []);
  else h.naZem(ground,e,target);
}
for (const type of ['pointerdown','pointermove','pointerup','pointercancel'])
  canvas.addEventListener(type,gesture,true);
