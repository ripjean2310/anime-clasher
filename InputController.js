import * as THREE from 'three';

const KEY_ACTIONS = {
  j: 'light',
  '1': 'blue',
  '2': 'red',
  '3': 'ultimate',
  '4': 'domain',
  l: 'dash',
  shift: 'dash'
};

export class InputController {
  constructor(canvas) {
    this.keys = {};
    this.move = new THREE.Vector2();
    this.actions = [];
    this.drag = null;
    this.mouseGuardPointer = null;
    this.releaseControls = [];
    this.bind(canvas);
  }

  bind(canvas) {
    window.addEventListener('keydown', event => {
      const key = event.key.toLowerCase();
      this.keys[key] = true;
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    });

    window.addEventListener('keyup', event => {
      this.keys[event.key.toLowerCase()] = false;
    });

    canvas.addEventListener('contextmenu', event => event.preventDefault());
    canvas.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse') return;
      if (event.button === 0) {
        this.actions.push({ type: 'light', down: true });
      } else if (event.button === 2) {
        this.mouseGuardPointer = event.pointerId;
        this.actions.push({ type: 'guard', down: true });
      } else if (event.button === 1) {
        event.preventDefault();
        this.drag = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
        canvas.setPointerCapture(event.pointerId);
      }
    });

    window.addEventListener('pointerup', event => {
      if (this.mouseGuardPointer === event.pointerId) {
        this.mouseGuardPointer = null;
        this.actions.push({ type: 'guard', down: false });
      }
      if (this.drag?.pointerId === event.pointerId) this.drag = null;
    });

    window.addEventListener('pointercancel', event => {
      if (this.mouseGuardPointer === event.pointerId) {
        this.mouseGuardPointer = null;
        this.actions.push({ type: 'guard', down: false });
      }
      if (this.drag?.pointerId === event.pointerId) this.drag = null;
    });

    window.addEventListener('pointermove', event => {
      if (this.drag?.pointerId === event.pointerId) {
        this.actions.push({ type: 'orbit', dx: event.clientX - this.drag.x, dy: event.clientY - this.drag.y });
        this.drag.x = event.clientX;
        this.drag.y = event.clientY;
      }
    });

    // A tab switch, browser interruption or page navigation must never leave
    // movement or guard held after the browser stops delivering pointer events.
    window.addEventListener('blur', () => this.releaseAll());
    window.addEventListener('pagehide', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.releaseAll();
    });

    const stick = document.getElementById('stick');
    const nub = stick.querySelector('span');
    let stickPointer = null;
    const releaseStick = event => {
      if (stickPointer === null || (event?.pointerId != null && event.pointerId !== stickPointer)) return;
      stickPointer = null;
      this.move.set(0, 0);
      nub.style.transform = 'translate(0,0)';
    };

    stick.addEventListener('pointerdown', event => {
      if (stickPointer !== null) return;
      stickPointer = event.pointerId;
      stick.setPointerCapture(stickPointer);
      this.updateStick(event, stick, nub);
    });
    stick.addEventListener('pointermove', event => {
      if (event.pointerId === stickPointer) this.updateStick(event, stick, nub);
    });
    stick.addEventListener('pointerup', releaseStick);
    stick.addEventListener('pointercancel', releaseStick);
    stick.addEventListener('lostpointercapture', releaseStick);
    this.releaseControls.push(() => releaseStick());

    document.querySelectorAll('[data-action]').forEach(button => {
      const action = button.dataset.action;
      let activePointer = null;
      const release = (event, suppressAction = false) => {
        if (activePointer === null || (event?.pointerId != null && event.pointerId !== activePointer)) return;
        activePointer = null;
        button.classList.remove('pressed');
        if (action === 'guard' && !suppressAction) this.actions.push({ type: 'guard', down: false });
      };

      button.addEventListener('pointerdown', event => {
        if (activePointer !== null) return;
        event.preventDefault();
        activePointer = event.pointerId;
        button.setPointerCapture(activePointer);
        this.actions.push({ type: action, down: true });
        button.classList.add('pressed');
      });
      button.addEventListener('pointerup', event => release(event));
      button.addEventListener('pointercancel', event => release(event));
      button.addEventListener('lostpointercapture', event => release(event));
      this.releaseControls.push(() => release(null, true));
    });
  }

  releaseAll() {
    this.keys = {};
    this.move.set(0, 0);
    this.drag = null;
    this.mouseGuardPointer = null;
    this.actions.length = 0;
    for (const release of this.releaseControls) release();
    // Send one neutral guard command even if pointerup was lost during suspension.
    this.actions.push({ type: 'guard', down: false });
  }

  updateStick(event, stick, nub) {
    const rect = stick.getBoundingClientRect();
    const x = (event.clientX - rect.left - rect.width / 2) / (rect.width / 2);
    const y = (event.clientY - rect.top - rect.height / 2) / (rect.height / 2);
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
    for (const [key, type] of Object.entries(KEY_ACTIONS)) {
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
