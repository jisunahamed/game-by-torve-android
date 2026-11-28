import * as THREE from 'three';

export class CrashEffects {
  constructor(camera, renderer) {
    this.camera = camera;
    this.renderer = renderer;
    
    this.cameraShake = {
      active: false,
      intensity: 0,
      duration: 0,
      elapsed: 0,
      offset: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 }
    };
    
    this.slowMotion = {
      active: false,
      factor: 1,
      duration: 0,
      elapsed: 0
    };
    
    this.damageFlash = {
      active: false,
      intensity: 0,
      duration: 0.1,
      elapsed: 0
    };
    
    this.originalFov = 75;
    this.timeScale = 1;
  }
  
  cameraShake(intensity, duration) {
    this.cameraShake.active = true;
    this.cameraShake.intensity = Math.min(1, intensity);
    this.cameraShake.duration = duration;
    this.cameraShake.elapsed = 0;
  }
  
  createSlowMotion(factor, duration) {
    this.slowMotion.active = true;
    this.slowMotion.factor = factor;
    this.slowMotion.duration = duration;
    this.slowMotion.elapsed = 0;
    this.timeScale = factor;
  }
  
  createDamageFlash() {
    this.damageFlash.active = true;
    this.damageFlash.intensity = 1;
    this.damageFlash.elapsed = 0;
  }
  
  update(deltaTime) {
    if (this.cameraShake.active) {
      this.cameraShake.elapsed += deltaTime;
      const progress = this.cameraShake.elapsed / this.cameraShake.duration;
      
      if (progress >= 1) {
        this.cameraShake.active = false;
        this.cameraShake.offset = { x: 0, y: 0, z: 0 };
        this.cameraShake.rotation = { x: 0, y: 0, z: 0 };
      } else {
        const falloff = 1 - progress;
        const shakeIntensity = this.cameraShake.intensity * falloff;
        
        this.cameraShake.offset.x = (Math.random() - 0.5) * shakeIntensity * 0.5;
        this.cameraShake.offset.y = (Math.random() - 0.5) * shakeIntensity * 0.3;
        this.cameraShake.offset.z = (Math.random() - 0.5) * shakeIntensity * 0.5;
        
        this.cameraShake.rotation.x = (Math.random() - 0.5) * shakeIntensity * 0.05;
        this.cameraShake.rotation.y = (Math.random() - 0.5) * shakeIntensity * 0.05;
        this.cameraShake.rotation.z = (Math.random() - 0.5) * shakeIntensity * 0.1;
        
        if (this.camera) {
          this.camera.position.x += this.cameraShake.offset.x;
          this.camera.position.y += this.cameraShake.offset.y;
          this.camera.position.z += this.cameraShake.offset.z;
          this.camera.rotation.x += this.cameraShake.rotation.x;
          this.camera.rotation.y += this.cameraShake.rotation.y;
          this.camera.rotation.z += this.cameraShake.rotation.z;
        }
      }
    }
    
    if (this.slowMotion.active) {
      this.slowMotion.elapsed += deltaTime * this.timeScale;
      const progress = this.slowMotion.elapsed / this.slowMotion.duration;
      
      if (progress >= 1) {
        this.slowMotion.active = false;
        this.timeScale = 1;
      } else {
        this.timeScale = THREE.MathUtils.lerp(this.slowMotion.factor, 1, progress);
      }
    }
    
    if (this.damageFlash.active) {
      this.damageFlash.elapsed += deltaTime;
      if (this.damageFlash.elapsed >= this.damageFlash.duration) {
        this.damageFlash.active = false;
        this.damageFlash.intensity = 0;
      } else {
        this.damageFlash.intensity = 1 - this.damageFlash.elapsed / this.damageFlash.duration;
      }
    }
  }
  
  getTimeScale() {
    return this.timeScale;
  }
  
  getDamageFlashIntensity() {
    return this.damageFlash.active ? this.damageFlash.intensity : 0;
  }
  
  reset() {
    this.cameraShake.active = false;
    this.slowMotion.active = false;
    this.damageFlash.active = false;
    this.timeScale = 1;
    this.cameraShake.offset = { x: 0, y: 0, z: 0 };
    this.cameraShake.rotation = { x: 0, y: 0, z: 0 };
  }
}