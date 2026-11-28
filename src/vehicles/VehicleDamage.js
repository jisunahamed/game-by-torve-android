import * as THREE from 'three';
import { ParticlePool } from '../utils/ObjectPool.js';

export class VehicleDamage {
  constructor(vehicle, effectsSystem) {
    this.vehicle = vehicle;
    this.effects = effectsSystem;
    this.lastImpactTime = 0;
    this.impactCooldown = 0.1;
    
    this.damageZones = {
      front: {
        parts: ['frontBumper', 'hood', 'frontLeftLight', 'frontRightLight', 'frontLeftMirror', 'frontRightMirror', 'windshield'],
        threshold: 0.5
      },
      rear: {
        parts: ['rearBumper', 'trunk', 'rearLeftLight', 'rearRightLight'],
        threshold: 0.5
      },
      left: {
        parts: ['frontLeftDoor', 'rearLeftDoor', 'frontLeftMirror', 'frontLeftLight', 'rearLeftLight'],
        threshold: 0.4
      },
      right: {
        parts: ['frontRightDoor', 'rearRightDoor', 'frontRightMirror', 'frontRightLight', 'rearRightLight'],
        threshold: 0.4
      },
      frontLeft: {
        parts: ['frontBumper', 'hood', 'frontLeftLight', 'frontLeftMirror', 'frontLeftDoor', 'frontLeftWheel'],
        threshold: 0.45
      },
      frontRight: {
        parts: ['frontBumper', 'hood', 'frontRightLight', 'frontRightMirror', 'frontRightDoor', 'frontRightWheel'],
        threshold: 0.45
      },
      rearLeft: {
        parts: ['rearBumper', 'trunk', 'rearLeftLight', 'rearLeftDoor', 'rearLeftWheel'],
        threshold: 0.45
      },
      rearRight: {
        parts: ['rearBumper', 'trunk', 'rearRightLight', 'rearRightDoor', 'rearRightWheel'],
        threshold: 0.45
      }
    };
  }
  
  processCollision(otherVehicle, contactPoint, contactNormal, relativeVelocity) {
    const now = performance.now() / 1000;
    if (now - this.lastImpactTime < this.impactCooldown) return;
    this.lastImpactTime = now;
    
    const impactSpeed = relativeVelocity.length();
    const impactForce = impactSpeed * this.vehicle.mass * 0.5;
    
    if (impactForce < 500) return;
    
    const localImpact = this.getLocalImpactPoint(contactPoint);
    const zone = this.getDamageZone(localImpact, contactNormal);
    
    const damageAmount = this.calculateDamage(impactForce, impactSpeed);
    
    this.applyZoneDamage(zone, damageAmount, contactPoint, contactNormal);
    this.createImpactEffects(contactPoint, contactNormal, impactForce);
    this.applyCameraShake(impactForce);
    
    return {
      force: impactForce,
      speed: impactSpeed,
      zone: zone,
      damage: damageAmount
    };
  }
  
  getLocalImpactPoint(worldPoint) {
    const localPoint = worldPoint.clone();
    localPoint.sub(this.vehicle.position);
    localPoint.applyEuler(new THREE.Euler(0, -this.vehicle.rotation.y, 0));
    return localPoint;
  }
  
  getDamageZone(localPoint, contactNormal) {
    const { length, width } = this.vehicle.dimensions;
    const x = localPoint.x;
    const z = localPoint.z;
    
    const frontThreshold = length * 0.3;
    const rearThreshold = -length * 0.3;
    const sideThreshold = width * 0.3;
    
    if (z > frontThreshold) {
      if (x < -sideThreshold) return 'frontLeft';
      if (x > sideThreshold) return 'frontRight';
      return 'front';
    }
    if (z < rearThreshold) {
      if (x < -sideThreshold) return 'rearLeft';
      if (x > sideThreshold) return 'rearRight';
      return 'rear';
    }
    if (x < -sideThreshold) return 'left';
    if (x > sideThreshold) return 'right';
    
    return Math.abs(z) > Math.abs(x) ? (z > 0 ? 'front' : 'rear') : (x < 0 ? 'left' : 'right');
  }
  
  calculateDamage(impactForce, impactSpeed) {
    let damage = impactForce * 0.0001;
    damage *= 1 + impactSpeed * 0.02;
    return Math.min(50, damage);
  }
  
  applyZoneDamage(zone, amount, impactPoint, impactDirection) {
    const zoneData = this.damageZones[zone];
    if (!zoneData) return;
    
    const baseDamage = amount;
    
    zoneData.parts.forEach((partName, index) => {
      const partDamage = baseDamage * (1 - index * 0.1);
      const levelUp = this.vehicle.applyDamage(partName, partDamage, impactPoint, impactDirection);
      
      if (levelUp && this.vehicle.isPlayer) {
        this.effects.createDamageFlash();
      }
    });
  }
  
  createImpactEffects(point, normal, force) {
    const intensity = Math.min(1, force / 50000);
    
    const sparkCount = Math.floor(5 + intensity * 20);
    this.effects.spawnSparks(point, normal, sparkCount);
    
    const debrisCount = Math.floor(3 + intensity * 15);
    this.effects.spawnDebris(point, normal, debrisCount, this.vehicle.isPlayer ? 0xcc0000 : 0x555555);
    
    const glassCount = Math.floor(intensity * 10);
    if (glassCount > 0) {
      this.effects.spawnGlass(point, normal, glassCount);
    }
    
    const smokeIntensity = Math.floor(2 + intensity * 8);
    this.effects.spawnSmoke(point, smokeIntensity);
    
    if (force > 15000) {
      this.effects.createSlowMotion(0.15);
    }
  }
  
  applyCameraShake(force) {
    const intensity = Math.min(1, force / 30000);
    this.effects.cameraShake(intensity * 0.5, 0.3 + intensity * 0.5);
  }
  
  checkStructuralIntegrity() {
    const v = this.vehicle;
    const criticalParts = ['frontLeftWheel', 'frontRightWheel', 'rearLeftWheel', 'rearRightWheel'];
    
    let brokenWheels = 0;
    criticalParts.forEach(part => {
      if (v.damage.parts[part].detached) brokenWheels++;
    });
    
    if (brokenWheels >= 2) {
      v.state.drivable = false;
    }
    
    return v.state.drivable !== false;
  }
}