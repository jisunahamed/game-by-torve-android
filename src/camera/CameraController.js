import * as THREE from 'three';

export class CameraController {
  constructor(camera, vehicle) {
    this.camera = camera;
    this.vehicle = vehicle;
    
    this.modes = ['third', 'first', 'cinematic'];
    this.currentMode = 0;
    
    this.thirdPerson = {
      distance: 8,
      height: 3,
      lookAtHeight: 1.5,
      smoothness: 0.1,
      targetDistance: 8,
      targetHeight: 3,
      angle: 0,
      targetAngle: 0
    };
    
    this.firstPerson = {
      offset: new THREE.Vector3(0, 1.3, 0.5),
      smoothness: 0.05
    };
    
    this.cinematic = {
      distance: 15,
      height: 6,
      lookAtHeight: 1,
      smoothness: 0.05,
      angle: 0,
      autoRotate: true,
      rotationSpeed: 0.1
    };
    
    this.shakeOffset = new THREE.Vector3();
    this.shakeRotation = new THREE.Euler();
    
    this.transitioning = false;
    this.transitionProgress = 0;
    this.transitionDuration = 0.5;
    this.fromMode = null;
    this.toMode = null;
  }
  
  setMode(mode) {
    const index = this.modes.indexOf(mode);
    if (index !== -1 && index !== this.currentMode) {
      this.startTransition(index);
    }
  }
  
  nextMode() {
    const next = (this.currentMode + 1) % this.modes.length;
    this.startTransition(next);
  }
  
  startTransition(targetMode) {
    if (this.transitioning) return;
    
    this.transitioning = true;
    this.transitionProgress = 0;
    this.fromMode = this.currentMode;
    this.toMode = targetMode;
  }
  
  update(deltaTime) {
    if (this.transitioning) {
      this.transitionProgress += deltaTime / this.transitionDuration;
      if (this.transitionProgress >= 1) {
        this.transitionProgress = 1;
        this.transitioning = false;
        this.currentMode = this.toMode;
      }
      this.updateTransitionCamera();
    } else {
      this.updateCurrentMode(deltaTime);
    }
    
    this.applyShake();
  }
  
  updateCurrentMode(deltaTime) {
    const mode = this.modes[this.currentMode];
    const v = this.vehicle;
    
    switch (mode) {
      case 'third':
        this.updateThirdPerson(deltaTime);
        break;
      case 'first':
        this.updateFirstPerson(deltaTime);
        break;
      case 'cinematic':
        this.updateCinematic(deltaTime);
        break;
    }
  }
  
  updateThirdPerson(deltaTime) {
    const tp = this.thirdPerson;
    const v = this.vehicle;
    
    const forward = v.getForwardVector();
    const right = v.getRightVector();
    const up = v.getUpVector();
    
    const targetPos = v.position.clone()
      .addScaledVector(forward, -tp.distance)
      .addScaledVector(up, tp.height);
    
    const targetLookAt = v.position.clone()
      .addScaledVector(up, tp.lookAtHeight)
      .addScaledVector(forward, 5);
    
    this.camera.position.lerp(targetPos, tp.smoothness);
    this.camera.lookAt(targetLookAt);
  }
  
  updateFirstPerson(deltaTime) {
    const fp = this.firstPerson;
    const v = this.vehicle;
    
    const targetPos = v.position.clone()
      .addScaledVector(v.getUpVector(), fp.offset.y)
      .addScaledVector(v.getForwardVector(), fp.offset.z)
      .addScaledVector(v.getRightVector(), fp.offset.x);
    
    this.camera.position.lerp(targetPos, fp.smoothness);
    
    const lookAt = v.position.clone()
      .addScaledVector(v.getUpVector(), fp.offset.y)
      .addScaledVector(v.getForwardVector(), 20);
    
    this.camera.lookAt(lookAt);
  }
  
  updateCinematic(deltaTime) {
    const cin = this.cinematic;
    const v = this.vehicle;
    
    if (cin.autoRotate) {
      cin.angle += cin.rotationSpeed * deltaTime;
    }
    
    const offset = new THREE.Vector3(
      Math.sin(cin.angle) * cin.distance,
      cin.height,
      Math.cos(cin.angle) * cin.distance
    );
    
    const targetPos = v.position.clone().add(offset);
    const targetLookAt = v.position.clone().addScaledVector(v.getUpVector(), cin.lookAtHeight);
    
    this.camera.position.lerp(targetPos, cin.smoothness);
    this.camera.lookAt(targetLookAt);
  }
  
  updateTransitionCamera() {
    const t = this.transitionProgress;
    const eased = this.easeInOutCubic(t);
    
    const fromMode = this.modes[this.fromMode];
    const toMode = this.modes[this.toMode];
    
    const fromPos = this.getModePosition(fromMode);
    const toPos = this.getModePosition(toMode);
    const fromLookAt = this.getModeLookAt(fromMode);
    const toLookAt = this.getModeLookAt(toMode);
    
    this.camera.position.lerpVectors(fromPos, toPos, eased);
    const lookAt = new THREE.Vector3().lerpVectors(fromLookAt, toLookAt, eased);
    this.camera.lookAt(lookAt);
  }
  
  getModePosition(mode) {
    const v = this.vehicle;
    const tp = this.thirdPerson;
    const fp = this.firstPerson;
    const cin = this.cinematic;
    
    switch (mode) {
      case 'third':
        return v.position.clone()
          .addScaledVector(v.getForwardVector(), -tp.distance)
          .addScaledVector(v.getUpVector(), tp.height);
      case 'first':
        return v.position.clone()
          .addScaledVector(v.getUpVector(), fp.offset.y)
          .addScaledVector(v.getForwardVector(), fp.offset.z);
      case 'cinematic':
        const offset = new THREE.Vector3(
          Math.sin(cin.angle) * cin.distance,
          cin.height,
          Math.cos(cin.angle) * cin.distance
        );
        return v.position.clone().add(offset);
    }
    return v.position.clone();
  }
  
  getModeLookAt(mode) {
    const v = this.vehicle;
    const tp = this.thirdPerson;
    const fp = this.firstPerson;
    const cin = this.cinematic;
    
    switch (mode) {
      case 'third':
        return v.position.clone()
          .addScaledVector(v.getUpVector(), tp.lookAtHeight)
          .addScaledVector(v.getForwardVector(), 5);
      case 'first':
        return v.position.clone()
          .addScaledVector(v.getUpVector(), fp.offset.y)
          .addScaledVector(v.getForwardVector(), 20);
      case 'cinematic':
        return v.position.clone().addScaledVector(v.getUpVector(), cin.lookAtHeight);
    }
    return v.position.clone();
  }
  
  applyShake() {
    if (this.shakeOffset.length() > 0.001) {
      this.camera.position.add(this.shakeOffset);
    }
    if (Math.abs(this.shakeRotation.x) > 0.001 ||
        Math.abs(this.shakeRotation.y) > 0.001 ||
        Math.abs(this.shakeRotation.z) > 0.001) {
      this.camera.rotation.x += this.shakeRotation.x;
      this.camera.rotation.y += this.shakeRotation.y;
      this.camera.rotation.z += this.shakeRotation.z;
    }
  }
  
  addShake(offset, rotation) {
    this.shakeOffset.add(offset);
    this.shakeRotation.x += rotation.x;
    this.shakeRotation.y += rotation.y;
    this.shakeRotation.z += rotation.z;
  }
  
  clearShake() {
    this.shakeOffset.set(0, 0, 0);
    this.shakeRotation.set(0, 0, 0);
  }
  
  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  
  getCurrentMode() {
    return this.modes[this.currentMode];
  }
  
  setThirdPersonDistance(distance) {
    this.thirdPerson.targetDistance = THREE.MathUtils.clamp(distance, 4, 20);
  }
  
  setThirdPersonHeight(height) {
    this.thirdPerson.targetHeight = THREE.MathUtils.clamp(height, 1, 8);
  }
}