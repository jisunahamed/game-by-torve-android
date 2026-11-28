import * as THREE from 'three';

export class CollisionSystem {
  constructor(world) {
    this.world = world;
    this.broadPhaseGrid = new Map();
    this.gridSize = 50;
    this.collisionPairs = [];
  }
  
  update(deltaTime, vehicles) {
    this.broadPhaseGrid.clear();
    this.collisionPairs = [];
    
    this.broadPhase(vehicles);
    this.narrowPhase(deltaTime);
  }
  
  broadPhase(vehicles) {
    vehicles.forEach(vehicle => {
      const box = vehicle.getBoundingBox();
      const min = box.min.clone().divideScalar(this.gridSize).floor();
      const max = box.max.clone().divideScalar(this.gridSize).floor();
      
      for (let x = min.x; x <= max.x; x++) {
        for (let z = min.z; z <= max.z; z++) {
          const key = `${x},${z}`;
          if (!this.broadPhaseGrid.has(key)) {
            this.broadPhaseGrid.set(key, []);
          }
          this.broadPhaseGrid.get(key).push(vehicle);
        }
      }
    });
    
    this.broadPhaseGrid.forEach((cellVehicles, key) => {
      for (let i = 0; i < cellVehicles.length; i++) {
        for (let j = i + 1; j < cellVehicles.length; j++) {
          const a = cellVehicles[i];
          const b = cellVehicles[j];
          
          if (this.quickAABBCheck(a, b)) {
            this.collisionPairs.push({ a, b });
          }
        }
      }
    });
  }
  
  quickAABBCheck(a, b) {
    const boxA = a.getBoundingBox();
    const boxB = b.getBoundingBox();
    
    return boxA.intersectsBox(boxB);
  }
  
  narrowPhase(deltaTime) {
    this.collisionPairs.forEach(pair => {
      this.resolveCollision(pair.a, pair.b, deltaTime);
    });
  }
  
  resolveCollision(a, b, deltaTime) {
    const boxA = a.getBoundingBox();
    const boxB = b.getBoundingBox();
    
    const centerA = new THREE.Vector3();
    const centerB = new THREE.Vector3();
    boxA.getCenter(centerA);
    boxB.getCenter(centerB);
    
    const collisionNormal = new THREE.Vector3().subVectors(centerA, centerB);
    const distance = collisionNormal.length();
    
    if (distance === 0) {
      collisionNormal.set(1, 0, 0);
    } else {
      collisionNormal.normalize();
    }
    
    const minDist = (a.dimensions.length + b.dimensions.length) * 0.5;
    const penetration = minDist - distance;
    
    if (penetration <= 0) return;
    
    const relativeVel = new THREE.Vector3().subVectors(a.velocity, b.velocity);
    const velAlongNormal = relativeVel.dot(collisionNormal);
    
    if (velAlongNormal > 0) return;
    
    const e = 0.3;
    const totalMass = a.mass + b.mass;
    const j = -(1 + e) * velAlongNormal / (1 / a.mass + 1 / b.mass);
    
    const impulse = collisionNormal.clone().multiplyScalar(j);
    
    a.velocity.addScaledVector(impulse, 1 / a.mass);
    b.velocity.subScaledVector(impulse, 1 / b.mass);
    
    const separation = collisionNormal.clone().multiplyScalar(penetration * 0.5);
    a.position.add(separation);
    b.position.sub(separation);
    
    a.updateTransform();
    b.updateTransform();
    
    const impactForce = Math.abs(j) * 60;
    
    if (a.damage && b.damage) {
      const contactPoint = centerA.clone().add(centerB).multiplyScalar(0.5);
      a.damage.processCollision(b, contactPoint, collisionNormal, relativeVel);
      b.damage.processCollision(a, contactPoint, collisionNormal.negate(), relativeVel.negate());
    }
    
    this.world.onCollision(a, b, impactForce, contactPoint, collisionNormal);
  }
  
  checkWorldCollision(vehicle) {
    const box = vehicle.getBoundingBox();
    const collidables = this.world.collidables || [];
    
    let collided = false;
    let collisionNormal = new THREE.Vector3(0, 1, 0);
    let penetration = 0;
    
    collidables.forEach(obj => {
      if (obj.userData && obj.userData.ignoreCollision) return;
      
      const objBox = new THREE.Box3().setFromObject(obj);
      if (box.intersectsBox(objBox)) {
        const centerA = new THREE.Vector3();
        const centerB = new THREE.Vector3();
        box.getCenter(centerA);
        objBox.getCenter(centerB);
        
        const normal = new THREE.Vector3().subVectors(centerA, centerB);
        const dist = normal.length();
        
        if (dist > 0) {
          normal.normalize();
          
          const minDist = Math.max(vehicle.dimensions.length, vehicle.dimensions.width) * 0.5 + Math.max(objBox.getSize(new THREE.Vector3()).x, objBox.getSize(new THREE.Vector3()).z) * 0.5;
          const pen = minDist - dist;
          
          if (pen > penetration) {
            penetration = pen;
            collisionNormal.copy(normal);
            collided = true;
          }
        }
      }
    });
    
    if (collided && penetration > 0) {
      vehicle.position.addScaledVector(collisionNormal, penetration * 0.8);
      vehicle.velocity.projectOnPlane(collisionNormal).multiplyScalar(0.5);
      vehicle.velocity.addScaledVector(collisionNormal, Math.max(0, vehicle.velocity.dot(collisionNormal)) * -0.3);
      vehicle.updateTransform();
    }
    
    return collided;
  }
  
  raycast(origin, direction, maxDistance, filter = null) {
    this.world.raycaster.set(origin, direction);
    this.world.raycaster.far = maxDistance;
    
    const objects = filter || this.world.collidables || [];
    const intersects = this.world.raycaster.intersectObjects(objects, true);
    
    return intersects[0] || null;
  }
}