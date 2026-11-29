import * as THREE from 'three';
import { ParticlePool } from '../utils/ObjectPool.js';

export class ParticleSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.maxParticles = options.maxParticles || 1000;
    
    this.particlePool = new ParticlePool(this.maxParticles);
    
    this.sparkGeometry = new THREE.BufferGeometry();
    this.sparkMaterial = new THREE.PointsMaterial({
      size: 0.15,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      sizeAttenuation: true,
      depthWrite: false
    });
    this.sparkMesh = new THREE.Points(this.sparkGeometry, this.sparkMaterial);
    this.sparkMesh.frustumCulled = false;
    this.scene.add(this.sparkMesh);
    
    this.debrisGeometry = new THREE.BufferGeometry();
    this.debrisMaterial = new THREE.PointsMaterial({
      size: 0.25,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      sizeAttenuation: true,
      depthWrite: false
    });
    this.debrisMesh = new THREE.Points(this.debrisGeometry, this.debrisMaterial);
    this.debrisMesh.frustumCulled = false;
    this.scene.add(this.debrisMesh);
    
    this.smokeGeometry = new THREE.BufferGeometry();
    this.smokeMaterial = new THREE.PointsMaterial({
      size: 1,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      sizeAttenuation: true,
      depthWrite: false
    });
    this.smokeMesh = new THREE.Points(this.smokeGeometry, this.smokeMaterial);
    this.smokeMesh.frustumCulled = false;
    this.scene.add(this.smokeMesh);
    
    this.glassGeometry = new THREE.BufferGeometry();
    this.glassMaterial = new THREE.PointsMaterial({
      size: 0.1,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      sizeAttenuation: true,
      depthWrite: false
    });
    this.glassMesh = new THREE.Points(this.glassGeometry, this.glassMaterial);
    this.glassMesh.frustumCulled = false;
    this.scene.add(this.glassMesh);
    
    this.tireSmokeGeometry = new THREE.BufferGeometry();
    this.tireSmokeMaterial = new THREE.PointsMaterial({
      size: 0.5,
      vertexColors: true,
      transparent: true,
      opacity: 0.4,
      sizeAttenuation: true,
      depthWrite: false
    });
    this.tireSmokeMesh = new THREE.Points(this.tireSmokeGeometry, this.tireSmokeMaterial);
    this.tireSmokeMesh.frustumCulled = false;
    this.scene.add(this.tireSmokeMesh);
    
    this.sparkPositions = new Float32Array(this.maxParticles * 3);
    this.sparkColors = new Float32Array(this.maxParticles * 3);
    this.sparkSizes = new Float32Array(this.maxParticles);
    this.sparkAlphas = new Float32Array(this.maxParticles);
    
    this.debrisPositions = new Float32Array(this.maxParticles * 3);
    this.debrisColors = new Float32Array(this.maxParticles * 3);
    this.debrisSizes = new Float32Array(this.maxParticles);
    this.debrisAlphas = new Float32Array(this.maxParticles);
    
    this.smokePositions = new Float32Array(this.maxParticles * 3);
    this.smokeColors = new Float32Array(this.maxParticles * 3);
    this.smokeSizes = new Float32Array(this.maxParticles);
    this.smokeAlphas = new Float32Array(this.maxParticles);
    
    this.glassPositions = new Float32Array(this.maxParticles * 3);
    this.glassColors = new Float32Array(this.maxParticles * 3);
    this.glassSizes = new Float32Array(this.maxParticles);
    this.glassAlphas = new Float32Array(this.maxParticles);
    
    this.tireSmokePositions = new Float32Array(this.maxParticles * 3);
    this.tireSmokeColors = new Float32Array(this.maxParticles * 3);
    this.tireSmokeSizes = new Float32Array(this.maxParticles);
    this.tireSmokeAlphas = new Float32Array(this.maxParticles);
    
    this.activeSparks = 0;
    this.activeDebris = 0;
    this.activeSmoke = 0;
    this.activeGlass = 0;
    this.activeTireSmoke = 0;
  }
  
  spawnSparks(position, normal, count) {
    const particles = this.particlePool.spawnBurst(
      count, position,
      { x: normal.x * 5, y: Math.abs(normal.y) * 5 + 2, z: normal.z * 5 },
      10, 0xffaa00, 0.15, 0.5 + Math.random() * 0.5, 'spark'
    );
    
    if (particles) {
      particles.forEach(p => {
        if (this.activeSparks < this.maxParticles) {
          const i = this.activeSparks * 3;
          this.sparkPositions[i] = p.position.x;
          this.sparkPositions[i + 1] = p.position.y;
          this.sparkPositions[i + 2] = p.position.z;
          this.sparkColors[i] = 1;
          this.sparkColors[i + 1] = 0.67;
          this.sparkColors[i + 2] = 0;
          this.sparkSizes[this.activeSparks] = p.size;
          this.sparkAlphas[this.activeSparks] = 1;
          this.activeSparks++;
        }
      });
    }
  }
  
  spawnDebris(position, normal, count, color) {
    const particles = this.particlePool.spawnBurst(
      count, position,
      { x: normal.x * 8, y: Math.abs(normal.y) * 8 + 5, z: normal.z * 8 },
      15, color, 0.3, 1 + Math.random() * 2, 'debris'
    );
    
    if (particles) {
      const c = new THREE.Color(color);
      particles.forEach(p => {
        if (this.activeDebris < this.maxParticles) {
          const i = this.activeDebris * 3;
          this.debrisPositions[i] = p.position.x;
          this.debrisPositions[i + 1] = p.position.y;
          this.debrisPositions[i + 2] = p.position.z;
          this.debrisColors[i] = c.r;
          this.debrisColors[i + 1] = c.g;
          this.debrisColors[i + 2] = c.b;
          this.debrisSizes[this.activeDebris] = p.size;
          this.debrisAlphas[this.activeDebris] = 1;
          this.activeDebris++;
        }
      });
    }
  }
  
  spawnSmoke(position, count) {
    for (let i = 0; i < count; i++) {
      if (this.activeSmoke >= this.maxParticles) break;
      
      const offset = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        Math.random() * 1,
        (Math.random() - 0.5) * 2
      );
      
      const p = this.particlePool.spawn(
        position.clone().add(offset),
        { x: (Math.random() - 0.5) * 2, y: Math.random() * 3 + 1, z: (Math.random() - 0.5) * 2 },
        0x444444,
        0.5 + Math.random() * 0.5,
        2 + Math.random() * 3,
        'smoke'
      );
      
      if (p) {
        const idx = this.activeSmoke * 3;
        this.smokePositions[idx] = p.position.x;
        this.smokePositions[idx + 1] = p.position.y;
        this.smokePositions[idx + 2] = p.position.z;
        this.smokeColors[idx] = 0.27;
        this.smokeColors[idx + 1] = 0.27;
        this.smokeColors[idx + 2] = 0.27;
        this.smokeSizes[this.activeSmoke] = p.size;
        this.smokeAlphas[this.activeSmoke] = 0.6;
        this.activeSmoke++;
      }
    }
  }
  
  spawnGlass(position, normal, count) {
    const particles = this.particlePool.spawnBurst(
      count, position,
      { x: normal.x * 10, y: Math.abs(normal.y) * 10 + 5, z: normal.z * 10 },
      15, 0x88aacc, 0.08, 1 + Math.random() * 1.5, 'glass'
    );
    
    if (particles) {
      particles.forEach(p => {
        if (this.activeGlass < this.maxParticles) {
          const i = this.activeGlass * 3;
          this.glassPositions[i] = p.position.x;
          this.glassPositions[i + 1] = p.position.y;
          this.glassPositions[i + 2] = p.position.z;
          this.glassColors[i] = 0.53;
          this.glassColors[i + 1] = 0.67;
          this.glassColors[i + 2] = 0.8;
          this.glassSizes[this.activeGlass] = p.size;
          this.glassAlphas[this.activeGlass] = 0.8;
          this.activeGlass++;
        }
      });
    }
  }
  
  spawnTireSmoke(position, count = 1) {
    for (let i = 0; i < count; i++) {
      if (this.activeTireSmoke >= this.maxParticles) break;
      
      const p = this.particlePool.spawn(
        position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5)),
        { x: (Math.random() - 0.5) * 1, y: Math.random() * 1, z: (Math.random() - 0.5) * 1 },
        0xffffff,
        0.3 + Math.random() * 0.3,
        0.5 + Math.random() * 0.5,
        'tireSmoke'
      );
      
      if (p) {
        const idx = this.activeTireSmoke * 3;
        this.tireSmokePositions[idx] = p.position.x;
        this.tireSmokePositions[idx + 1] = p.position.y;
        this.tireSmokePositions[idx + 2] = p.position.z;
        this.tireSmokeColors[idx] = 0.8;
        this.tireSmokeColors[idx + 1] = 0.8;
        this.tireSmokeColors[idx + 2] = 0.8;
        this.tireSmokeSizes[this.activeTireSmoke] = p.size;
        this.tireSmokeAlphas[this.activeTireSmoke] = 0.4;
        this.activeTireSmoke++;
      }
    }
  }
  
  update(deltaTime) {
    this.particlePool.update(deltaTime);
    
    this.activeSparks = 0;
    this.activeDebris = 0;
    this.activeSmoke = 0;
    this.activeGlass = 0;
    this.activeTireSmoke = 0;
    
    const activeParticles = this.particlePool.getActiveParticles();
    
    activeParticles.forEach(p => {
      const lifeRatio = p.life / p.maxLife;
      
      switch (p.type) {
        case 'spark':
          if (this.activeSparks < this.maxParticles) {
            const i = this.activeSparks * 3;
            this.sparkPositions[i] = p.position.x;
            this.sparkPositions[i + 1] = p.position.y;
            this.sparkPositions[i + 2] = p.position.z;
            this.sparkColors[i] = 1 * lifeRatio;
            this.sparkColors[i + 1] = 0.67 * lifeRatio;
            this.sparkColors[i + 2] = 0;
            this.sparkSizes[this.activeSparks] = p.size * lifeRatio;
            this.sparkAlphas[this.activeSparks] = lifeRatio;
            this.activeSparks++;
          }
          break;
          
        case 'debris':
          if (this.activeDebris < this.maxParticles) {
            const i = this.activeDebris * 3;
            const c = new THREE.Color(p.color);
            this.debrisPositions[i] = p.position.x;
            this.debrisPositions[i + 1] = p.position.y;
            this.debrisPositions[i + 2] = p.position.z;
            this.debrisColors[i] = c.r * lifeRatio;
            this.debrisColors[i + 1] = c.g * lifeRatio;
            this.debrisColors[i + 2] = c.b * lifeRatio;
            this.debrisSizes[this.activeDebris] = p.size;
            this.debrisAlphas[this.activeDebris] = lifeRatio;
            this.activeDebris++;
          }
          break;
          
        case 'smoke':
          if (this.activeSmoke < this.maxParticles) {
            const i = this.activeSmoke * 3;
            this.smokePositions[i] = p.position.x;
            this.smokePositions[i + 1] = p.position.y;
            this.smokePositions[i + 2] = p.position.z;
            this.smokeColors[i] = 0.27 * (0.5 + lifeRatio * 0.5);
            this.smokeColors[i + 1] = 0.27 * (0.5 + lifeRatio * 0.5);
            this.smokeColors[i + 2] = 0.27 * (0.5 + lifeRatio * 0.5);
            this.smokeSizes[this.activeSmoke] = p.size * (1 + (1 - lifeRatio) * 2);
            this.smokeAlphas[this.activeSmoke] = 0.6 * lifeRatio;
            this.activeSmoke++;
          }
          break;
          
        case 'glass':
          if (this.activeGlass < this.maxParticles) {
            const i = this.activeGlass * 3;
            this.glassPositions[i] = p.position.x;
            this.glassPositions[i + 1] = p.position.y;
            this.glassPositions[i + 2] = p.position.z;
            this.glassColors[i] = 0.53;
            this.glassColors[i + 1] = 0.67;
            this.glassColors[i + 2] = 0.8;
            this.glassSizes[this.activeGlass] = p.size;
            this.glassAlphas[this.activeGlass] = 0.8 * lifeRatio;
            this.activeGlass++;
          }
          break;
          
        case 'tireSmoke':
          if (this.activeTireSmoke < this.maxParticles) {
            const i = this.activeTireSmoke * 3;
            this.tireSmokePositions[i] = p.position.x;
            this.tireSmokePositions[i + 1] = p.position.y;
            this.tireSmokePositions[i + 2] = p.position.z;
            this.tireSmokeColors[i] = 0.8 * lifeRatio;
            this.tireSmokeColors[i + 1] = 0.8 * lifeRatio;
            this.tireSmokeColors[i + 2] = 0.8 * lifeRatio;
            this.tireSmokeSizes[this.activeTireSmoke] = p.size * (1 + (1 - lifeRatio));
            this.tireSmokeAlphas[this.activeTireSmoke] = 0.4 * lifeRatio;
            this.activeTireSmoke++;
          }
          break;
      }
    });
    
    this.updateGeometry();
  }
  
  updateGeometry() {
    if (this.activeSparks > 0) {
      this.sparkGeometry.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions.slice(0, this.activeSparks * 3), 3));
      this.sparkGeometry.setAttribute('color', new THREE.BufferAttribute(this.sparkColors.slice(0, this.activeSparks * 3), 3));
      this.sparkGeometry.setAttribute('size', new THREE.BufferAttribute(this.sparkSizes.slice(0, this.activeSparks), 1));
      this.sparkGeometry.setAttribute('alpha', new THREE.BufferAttribute(this.sparkAlphas.slice(0, this.activeSparks), 1));
      this.sparkGeometry.setDrawRange(0, this.activeSparks);
    } else {
      this.sparkGeometry.setDrawRange(0, 0);
    }
    
    if (this.activeDebris > 0) {
      this.debrisGeometry.setAttribute('position', new THREE.BufferAttribute(this.debrisPositions.slice(0, this.activeDebris * 3), 3));
      this.debrisGeometry.setAttribute('color', new THREE.BufferAttribute(this.debrisColors.slice(0, this.activeDebris * 3), 3));
      this.debrisGeometry.setAttribute('size', new THREE.BufferAttribute(this.debrisSizes.slice(0, this.activeDebris), 1));
      this.debrisGeometry.setAttribute('alpha', new THREE.BufferAttribute(this.debrisAlphas.slice(0, this.activeDebris), 1));
      this.debrisGeometry.setDrawRange(0, this.activeDebris);
    } else {
      this.debrisGeometry.setDrawRange(0, 0);
    }
    
    if (this.activeSmoke > 0) {
      this.smokeGeometry.setAttribute('position', new THREE.BufferAttribute(this.smokePositions.slice(0, this.activeSmoke * 3), 3));
      this.smokeGeometry.setAttribute('color', new THREE.BufferAttribute(this.smokeColors.slice(0, this.activeSmoke * 3), 3));
      this.smokeGeometry.setAttribute('size', new THREE.BufferAttribute(this.smokeSizes.slice(0, this.activeSmoke), 1));
      this.smokeGeometry.setAttribute('alpha', new THREE.BufferAttribute(this.smokeAlphas.slice(0, this.activeSmoke), 1));
      this.smokeGeometry.setDrawRange(0, this.activeSmoke);
    } else {
      this.smokeGeometry.setDrawRange(0, 0);
    }
    
    if (this.activeGlass > 0) {
      this.glassGeometry.setAttribute('position', new THREE.BufferAttribute(this.glassPositions.slice(0, this.activeGlass * 3), 3));
      this.glassGeometry.setAttribute('color', new THREE.BufferAttribute(this.glassColors.slice(0, this.activeGlass * 3), 3));
      this.glassGeometry.setAttribute('size', new THREE.BufferAttribute(this.glassSizes.slice(0, this.activeGlass), 1));
      this.glassGeometry.setAttribute('alpha', new THREE.BufferAttribute(this.glassAlphas.slice(0, this.activeGlass), 1));
      this.glassGeometry.setDrawRange(0, this.activeGlass);
    } else {
      this.glassGeometry.setDrawRange(0, 0);
    }
    
    if (this.activeTireSmoke > 0) {
      this.tireSmokeGeometry.setAttribute('position', new THREE.BufferAttribute(this.tireSmokePositions.slice(0, this.activeTireSmoke * 3), 3));
      this.tireSmokeGeometry.setAttribute('color', new THREE.BufferAttribute(this.tireSmokeColors.slice(0, this.activeTireSmoke * 3), 3));
      this.tireSmokeGeometry.setAttribute('size', new THREE.BufferAttribute(this.tireSmokeSizes.slice(0, this.activeTireSmoke), 1));
      this.tireSmokeGeometry.setAttribute('alpha', new THREE.BufferAttribute(this.tireSmokeAlphas.slice(0, this.activeTireSmoke), 1));
      this.tireSmokeGeometry.setDrawRange(0, this.activeTireSmoke);
    } else {
      this.tireSmokeGeometry.setDrawRange(0, 0);
    }
  }
  
  clear() {
    this.particlePool.clear();
    this.activeSparks = 0;
    this.activeDebris = 0;
    this.activeSmoke = 0;
    this.activeGlass = 0;
    this.activeTireSmoke = 0;
    this.updateGeometry();
  }
  
  getActiveCount() {
    return this.activeSparks + this.activeDebris + this.activeSmoke + this.activeGlass + this.activeTireSmoke;
  }
  
  dispose() {
    this.scene.remove(this.sparkMesh);
    this.scene.remove(this.debrisMesh);
    this.scene.remove(this.smokeMesh);
    this.scene.remove(this.glassMesh);
    this.scene.remove(this.tireSmokeMesh);
    
    this.sparkGeometry.dispose();
    this.debrisGeometry.dispose();
    this.smokeGeometry.dispose();
    this.glassGeometry.dispose();
    this.tireSmokeGeometry.dispose();
    
    this.sparkMaterial.dispose();
    this.debrisMaterial.dispose();
    this.smokeMaterial.dispose();
    this.glassMaterial.dispose();
    this.tireSmokeMaterial.dispose();
  }
}
