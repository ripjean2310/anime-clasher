import * as THREE from 'three';

export class InputController {
 constructor(canvas) {
  this.keys = {};
  this.move = new THREE.Vector2();
  this.actions = [];
  this.drag = null;
  this.releaseControls = [];
  this.bind(canvas);
 }

 bind(canvas) {
  window.addEventListener('keydown', e => { this.keys[e.key.toLowerCase()] = true; });
  window.addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; });

  window.addEventListener('pointerup', e => {
   if (this.drag?.pointerId === e.pointerId) this.drag = null;
  });
  window.addEventListener('pointercancel', e => {
   if (this.drag?.pointerId === e.pointerId) this.drag = null;
  });
  window.addEventListener('blur', () => this.releaseAll());
  window.addEventListener('pagehide', () => this.releaseAll());
  document.addEventListener('visibilitychange', () => {
   if (document.hidden) this.releaseAll();
  });

  canvas.addEventListener('pointerdown', e => {
   if (!this.drag) this.drag = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
  });
  window.addEventListener('pointermove', e => {
   if (this.drag?.pointerId === e.pointerId) {
    this.actions.push({ type: 'orbit', dx: e.clientX - this.drag.x, dy: e.clientY - this.drag.y });
    this.drag.x = e.clientX;
    this.drag.y = e.clientY;
   }
  });

  const stick = document.getElementById('stick');
  const nub = stick.querySelector('span');
  let stickPointer = null;
  const releaseStick = e => {
   if (stickPointer === null || (e?.pointerId != null && e.pointerId !== stickPointer)) return;
   stickPointer = null;
   this.move.set(0, 0);
   nub.style.transform = 'translate(0,0)';
  };
  stick.addEventListener('pointerdown', e => {
   if (stickPointer !== null) return;
   stickPointer = e.pointerId;
   stick.setPointerCapture(stickPointer);
   this.updateStick(e, stick, nub);
  });
  stick.addEventListener('pointermove', e => {
   if (e.pointerId === stickPointer) this.updateStick(e, stick, nub);
  });
  stick.addEventListener('pointerup', releaseStick);
  stick.addEventListener('pointercancel', releaseStick);
  stick.addEventListener('lostpointercapture', releaseStick);
  this.releaseControls.push(() => releaseStick());

  document.querySelectorAll('[data-action]').forEach(btn => {
   const action = btn.dataset.action;
   let activePointer = null;
   const release = (e, suppressAction = false) => {
    if (activePointer === null || (e?.pointerId != null && e.pointerId !== activePointer)) return;
    activePointer = null;
    btn.classList.remove('pressed');
    if (action === 'guard' && !suppressAction) this.actions.push({ type: 'guard', down: false });
   };
   btn.addEventListener('pointerdown', e => {
    if (activePointer !== null) return;
    e.preventDefault();
    activePointer = e.pointerId;
    btn.setPointerCapture(activePointer);
    this.actions.push({ type: action, down: true });
    btn.classList.add('pressed');
   });
   btn.addEventListener('pointerup', e => release(e));
   btn.addEventListener('pointercancel', e => release(e));
   btn.addEventListener('lostpointercapture', e => release(e));
   this.releaseControls.push(() => release(null, true));
  });
 }

 releaseAll() {
  this.keys = {};
  this.move.set(0, 0);
  this.drag = null;
  this.actions.length = 0;
  for (const release of this.releaseControls) release();
  // Always send a neutral guard state: mobile browsers may hide the page before
  // delivering pointerup, leaving a held guard active in the combat simulation.
  this.actions.push({ type: 'guard', down: false });
 }

 updateStick(e, stick, nub) {
  const r = stick.getBoundingClientRect();
  const x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
  const y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
  this.move.set(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
  nub.style.transform = `translate(${this.move.x * 25}px,${this.move.y * 25}px)`;
 }

 consume() {
  return this.actions.splice(0);
 }

 axis() {
  let x = this.move.x, z = this.move.y;
  if (this.keys.a || this.keys.arrowleft) x = -1;
  if (this.keys.d || this.keys.arrowright) x = 1;
  if (this.keys.w || this.keys.arrowup) z = -1;
  if (this.keys.s || this.keys.arrowdown) z = 1;
  return new THREE.Vector2(x, z).clampLength(0, 1);
 }

 keyActions() {
  const map = { j: 'light', u: 'blue', i: 'red', o: 'ultimate', l: 'dash', p: 'domain' };
  for (const [key, type] of Object.entries(map)) {
   if (this.keys[key] && !this.keys['_' + key]) {
    this.actions.push({ type, down: true });
    this.keys['_' + key] = true;
   }
   if (!this.keys[key]) this.keys['_' + key] = false;
  }
  if (!!this.keys.k !== !!this.keys._guard) {
   this.actions.push({ type: 'guard', down: !!this.keys.k });
   this.keys._guard = !!this.keys.k;
  }
 }
}
