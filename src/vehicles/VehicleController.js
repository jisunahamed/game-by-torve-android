export class VehicleController {
  constructor(vehicle) {
    this.vehicle = vehicle;
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      handbrake: false,
      nitro: false,
      reset: false,
      camera: false,
      pause: false
    };
    
    this.touchState = {
      steer: 0,
      gas: false,
      brake: false,
      nitro: false
    };
    
    this.setupKeyboard();
    this.setupTouch();
  }
  
  setupKeyboard() {
    this.keydownHandler = (e) => this.onKeyDown(e);
    this.keyupHandler = (e) => this.onKeyUp(e);
    
    window.addEventListener('keydown', this.keydownHandler);
    window.addEventListener('keyup', this.keyupHandler);
  }
  
  setupTouch() {
    const touchLeft = document.getElementById('touch-left');
    const touchRight = document.getElementById('touch-right');
    const touchGas = document.getElementById('touch-gas');
    const touchBrake = document.getElementById('touch-brake');
    const touchNitro = document.getElementById('touch-nitro');
    
    if (touchLeft) {
      touchLeft.addEventListener('touchstart', (e) => { e.preventDefault(); this.touchState.steer = -1; }, { passive: false });
      touchLeft.addEventListener('touchend', (e) => { e.preventDefault(); this.touchState.steer = 0; }, { passive: false });
    }
    if (touchRight) {
      touchRight.addEventListener('touchstart', (e) => { e.preventDefault(); this.touchState.steer = 1; }, { passive: false });
      touchRight.addEventListener('touchend', (e) => { e.preventDefault(); this.touchState.steer = 0; }, { passive: false });
    }
    if (touchGas) {
      touchGas.addEventListener('touchstart', (e) => { e.preventDefault(); this.touchState.gas = true; }, { passive: false });
      touchGas.addEventListener('touchend', (e) => { e.preventDefault(); this.touchState.gas = false; }, { passive: false });
    }
    if (touchBrake) {
      touchBrake.addEventListener('touchstart', (e) => { e.preventDefault(); this.touchState.brake = true; }, { passive: false });
      touchBrake.addEventListener('touchend', (e) => { e.preventDefault(); this.touchState.brake = false; }, { passive: false });
    }
    if (touchNitro) {
      touchNitro.addEventListener('touchstart', (e) => { e.preventDefault(); this.touchState.nitro = true; }, { passive: false });
      touchNitro.addEventListener('touchend', (e) => { e.preventDefault(); this.touchState.nitro = false; }, { passive: false });
    }
  }
  
  onKeyDown(e) {
    if (e.repeat) return;
    
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.forward = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.backward = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = true;
        break;
      case 'Space':
        this.keys.handbrake = true;
        e.preventDefault();
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.nitro = true;
        break;
      case 'KeyR':
        this.keys.reset = true;
        break;
      case 'KeyC':
        this.keys.camera = true;
        break;
      case 'Escape':
        this.keys.pause = true;
        break;
    }
  }
  
  onKeyUp(e) {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.forward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.backward = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = false;
        break;
      case 'Space':
        this.keys.handbrake = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.nitro = false;
        break;
      case 'KeyR':
        this.keys.reset = false;
        break;
      case 'KeyC':
        this.keys.camera = false;
        break;
      case 'Escape':
        this.keys.pause = false;
        break;
    }
  }
  
  getInput() {
    const v = this.vehicle;
    let throttle = 0;
    let brake = 0;
    let steering = 0;
    
    if (this.keys.forward || this.touchState.gas) throttle = 1;
    if (this.keys.backward || this.touchState.brake) brake = 1;
    if (this.keys.left || this.touchState.steer < 0) steering -= 1;
    if (this.keys.right || this.touchState.steer > 0) steering += 1;
    
    if (v.state.speedKMH < 5 && brake > 0) {
      throttle = brake;
      brake = 0;
    }
    
    return {
      throttle: throttle,
      brake: brake,
      steering: steering,
      handbrake: this.keys.handbrake,
      nitro: this.keys.nitro || this.touchState.nitro,
      reset: this.keys.reset,
      camera: this.keys.camera,
      pause: this.keys.pause
    };
  }
  
  consumeReset() {
    if (this.keys.reset) {
      this.keys.reset = false;
      return true;
    }
    return false;
  }
  
  consumeCamera() {
    if (this.keys.camera) {
      this.keys.camera = false;
      return true;
    }
    return false;
  }
  
  consumePause() {
    if (this.keys.pause) {
      this.keys.pause = false;
      return true;
    }
    return false;
  }
  
  dispose() {
    window.removeEventListener('keydown', this.keydownHandler);
    window.removeEventListener('keyup', this.keyupHandler);
  }
}