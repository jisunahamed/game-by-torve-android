import * as THREE from 'three';

export class SceneManager {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.fogColor = 0x1a1a2e;
    this.fogNear = 100;
    this.fogFar = 400;
    
    this.initScene();
  }
  
  initScene() {
    this.scene.background = new THREE.Color(this.fogColor);
    this.scene.fog = new THREE.Fog(this.fogColor, this.fogNear, this.fogFar);
    
    this.setupLighting();
  }
  
  setupLighting() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambient);
    this.ambientLight = ambient;
    
    const sun = new THREE.DirectionalLight(0xffffee, 2.5);
    sun.position.set(100, 200, 50);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 500;
    sun.shadow.camera.left = -150;
    sun.shadow.camera.right = 150;
    sun.shadow.camera.top = 150;
    sun.shadow.camera.bottom = -150;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);
    this.sunLight = sun;
    
    const fillLight = new THREE.DirectionalLight(0x88aaff, 0.5);
    fillLight.position.set(-50, 50, -50);
    this.scene.add(fillLight);
    this.fillLight = fillLight;
    
    const hemisphere = new THREE.HemisphereLight(0x88ccff, 0x443322, 0.3);
    this.scene.add(hemisphere);
    this.hemisphereLight = hemisphere;
  }
  
  setFog(near, far, color = null) {
    this.fogNear = near;
    this.fogFar = far;
    if (color) this.fogColor = color;
    this.scene.fog = new THREE.Fog(this.fogColor, near, far);
    this.scene.background = new THREE.Color(this.fogColor);
  }
  
  setShadowsEnabled(enabled) {
    if (this.sunLight) {
      this.sunLight.castShadow = enabled;
    }
  }
  
  setTimeOfDay(time) {
    const angle = time * Math.PI * 2;
    const height = Math.sin(angle) * 150 + 100;
    const x = Math.cos(angle) * 200;
    const z = Math.sin(angle * 0.5) * 100;
    
    this.sunLight.position.set(x, height, z);
    this.sunLight.target.position.set(0, 0, 0);
    
    const intensity = Math.max(0.3, Math.sin(angle));
    this.sunLight.intensity = intensity * 2.5;
    this.ambientLight.intensity = 0.2 + intensity * 0.3;
    
    if (height < 50) {
      this.sunLight.color.setHSL(0.1, 0.8, 0.5);
      this.fillLight.color.setHSL(0.6, 0.5, 0.6);
    } else {
      this.sunLight.color.setHSL(0.1, 0.1, 1);
      this.fillLight.color.setHSL(0.6, 0.3, 0.8);
    }
  }
  
  getScene() {
    return this.scene;
  }
  
  add(object) {
    this.scene.add(object);
  }
  
  remove(object) {
    this.scene.remove(object);
  }
  
  dispose() {
    this.scene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach(m => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }
}