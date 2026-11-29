import * as THREE from 'three';
import { Vehicle } from '../vehicles/Vehicle.js';
import { VehiclePhysics } from '../vehicles/VehiclePhysics.js';
import { ObjectPool } from '../utils/ObjectPool.js';

export class TrafficSpawner {
  constructor(world, maxVehicles = 10) {
    this.world = world;
    this.maxVehicles = maxVehicles;
    this.vehicles = [];
    this.vehiclePool = null;
    this.spawnTimer = 0;
    this.spawnInterval = 3;
    this.despawnDistance = 200;
    this.spawnDistance = 150;
    
    this.initPool();
    this.generateSpawnPoints();
  }
  
  initPool() {
    this.vehiclePool = new ObjectPool(
      () => {
        const vehicle = new Vehicle({ isPlayer: false, mass: 1400 + Math.random() * 400 });
        vehicle.physics = new VehiclePhysics(vehicle);
        return vehicle;
      },
      (vehicle) => {
        vehicle.reset();
        vehicle.aiInput = { throttle: 0, brake: 0, steering: 0, handbrake: false, nitro: false };
        vehicle.aiState = {
          targetSpeed: 20 + Math.random() * 15,
          currentLane: 0,
          laneChangeTimer: 0,
          laneChangeCooldown: 5 + Math.random() * 10,
          obstacleAvoidance: 0,
          stuckTimer: 0,
          lastPosition: vehicle.position.clone()
        };
      },
      5
    );
  }
  
  generateSpawnPoints() {
    this.spawnPoints = [];
    
    this.world.roads.forEach(road => {
      const { start, end, lanes, direction, right, length } = road;
      
      for (let l = 0; l < lanes; l++) {
        const laneOffset = (l - (lanes - 1) / 2) * 3.5;
        const laneCenter = start.clone().addScaledVector(right, laneOffset);
        
        for (let d = 20; d < length - 20; d += 50) {
          const spawnPos = laneCenter.clone().addScaledVector(direction, d);
          this.spawnPoints.push({
            position: spawnPos,
            direction: direction.clone(),
            lane: l,
            road: road
          });
        }
      }
    });
  }
  
  update(deltaTime, playerPosition) {
    if (!playerPosition) return;
    
    this.spawnTimer += deltaTime;
    
    if (this.spawnTimer >= this.spawnInterval && this.vehicles.length < this.maxVehicles) {
      this.trySpawn(playerPosition);
      this.spawnTimer = 0;
    }
    
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const vehicle = this.vehicles[i];
      const dist = vehicle.position.distanceTo(playerPosition);
      
      if (dist > this.despawnDistance) {
        this.despawnVehicle(vehicle);
        continue;
      }
      
      this.updateVehicleAI(vehicle, deltaTime, playerPosition);
      vehicle.physics.update(deltaTime, vehicle.aiInput, this.world);
      vehicle.damage.updateDetachedParts(deltaTime);
    }
  }
  
  trySpawn(playerPosition) {
    const validSpawns = this.spawnPoints.filter(sp => {
      const dist = sp.position.distanceTo(playerPosition);
      return dist > this.spawnDistance && dist < this.despawnDistance;
    });
    
    if (validSpawns.length === 0) return;
    
    const spawnPoint = validSpawns[Math.floor(Math.random() * validSpawns.length)];
    
    const occupied = this.vehicles.some(v => v.position.distanceTo(spawnPoint.position) < 15);
    if (occupied) return;
    
    const vehicle = this.vehiclePool.acquire();
    if (!vehicle) return;
    
    vehicle.position.copy(spawnPoint.position);
    vehicle.position.y = 1;
    vehicle.rotation.y = Math.atan2(spawnPoint.direction.x, spawnPoint.direction.z);
    
    vehicle.velocity.copy(spawnPoint.direction).multiplyScalar(5 + Math.random() * 10);
    
    vehicle.aiState.currentLane = spawnPoint.lane;
    vehicle.aiState.targetSpeed = 15 + Math.random() * 20;
    
    this.vehicles.push(vehicle);
    this.world.addVehicle(vehicle);
  }
  
  despawnVehicle(vehicle) {
    this.world.removeVehicle(vehicle);
    this.vehiclePool.release(vehicle);
    const idx = this.vehicles.indexOf(vehicle);
    if (idx !== -1) this.vehicles.splice(idx, 1);
  }
  
  updateVehicleAI(vehicle, deltaTime, playerPosition) {
    const ai = vehicle.aiState;
    const v = vehicle;
    const speed = v.velocity.length();
    
    ai.stuckTimer += deltaTime;
    if (v.position.distanceTo(ai.lastPosition) > 2) {
      ai.stuckTimer = 0;
      ai.lastPosition.copy(v.position);
    }
    
    if (ai.stuckTimer > 3) {
      ai.obstacleAvoidance = (Math.random() - 0.5) * 2;
      ai.stuckTimer = 0;
    } else {
      ai.obstacleAvoidance *= 0.95;
    }
    
    this.checkObstacles(vehicle, ai);
    
    ai.laneChangeTimer += deltaTime;
    if (ai.laneChangeTimer >= ai.laneChangeCooldown) {
      if (Math.random() < 0.08 && this.canChangeLane(vehicle, ai)) {
        ai.currentLane += Math.random() < 0.5 ? 1 : -1;
        ai.laneChangeTimer = 0;
        ai.laneChangeCooldown = 5 + Math.random() * 10;
      }
    }
    
    const targetSpeed = ai.targetSpeed * (1 - Math.abs(ai.obstacleAvoidance) * 0.5);
    const speedDiff = targetSpeed - speed;
    
    if (speedDiff > 1) {
      ai.throttle = Math.min(1, speedDiff * 0.1);
      ai.brake = 0;
    } else if (speedDiff < -1) {
      ai.throttle = 0;
      ai.brake = Math.min(1, -speedDiff * 0.15);
    } else {
      ai.throttle = 0.3;
      ai.brake = 0;
    }
    
    const laneTarget = this.getLaneCenter(vehicle, ai.currentLane);
    if (laneTarget) {
      const toLane = new THREE.Vector3().subVectors(laneTarget, v.position);
      toLane.y = 0;
      const laneDist = toLane.length();
      
      if (laneDist > 1) {
        const right = v.getRightVector();
        const laneDir = toLane.normalize().dot(right);
        ai.steering = THREE.MathUtils.clamp(laneDir * 2 + ai.obstacleAvoidance, -1, 1);
      } else {
        ai.steering = ai.obstacleAvoidance;
      }
    }
    
    const toPlayer = new THREE.Vector3().subVectors(playerPosition, v.position);
    const playerDist = toPlayer.length();
    if (playerDist < 30) {
      const right = v.getRightVector();
      const playerDir = toPlayer.normalize().dot(right);
      if (Math.abs(playerDir) > 0.3) {
        ai.steering -= playerDir * 0.5 * (1 - playerDist / 30);
      }
    }
    
    vehicle.aiInput = {
      throttle: THREE.MathUtils.clamp(ai.throttle, 0, 1),
      brake: THREE.MathUtils.clamp(ai.brake, 0, 1),
      steering: THREE.MathUtils.clamp(ai.steering, -1, 1),
      handbrake: false,
      nitro: false
    };
  }
  
  checkObstacles(vehicle, ai) {
    const forward = vehicle.getForwardVector();
    const position = vehicle.position.clone();
    position.y += 0.5;
    
    const rayLength = 30;
    const rays = [
      { origin: position.clone(), dir: forward },
      { origin: position.clone().add(vehicle.getRightVector().multiplyScalar(1.5)), dir: forward },
      { origin: position.clone().add(vehicle.getRightVector().multiplyScalar(-1.5)), dir: forward }
    ];
    
    let closestDist = rayLength;
    let obstacleSide = 0;
    
    rays.forEach((ray, i) => {
      this.world.raycaster.set(ray.origin, ray.dir);
      this.world.raycaster.far = rayLength;
      
      const intersects = this.world.raycaster.intersectObjects(this.world.collidables || [], true);
      
      if (intersects.length > 0) {
        const dist = intersects[0].distance;
        if (dist < closestDist) {
          closestDist = dist;
          obstacleSide = i === 1 ? -1 : (i === 2 ? 1 : 0);
        }
      }
    });
    
    if (closestDist < 20) {
      ai.obstacleAvoidance = obstacleSide * (1 - closestDist / 20);
      if (closestDist < 10) {
        ai.brake = 1;
        ai.throttle = 0;
      }
    }
  }
  
  canChangeLane(vehicle, ai) {
    const newLane = ai.currentLane + (Math.random() < 0.5 ? 1 : -1);
    const laneCenter = this.getLaneCenter(vehicle, newLane);
    if (!laneCenter) return false;
    
    const right = vehicle.getRightVector();
    const checkPos = vehicle.position.clone().addScaledVector(right, (newLane - ai.currentLane) * 3.5);
    
    this.world.raycaster.set(checkPos.clone().setY(0.5), new THREE.Vector3(0, -1, 0));
    this.world.raycaster.far = 2;
    const groundHits = this.world.raycaster.intersectObjects(this.world.collidables || [], true);
    
    if (groundHits.length === 0) return false;
    
    this.world.raycaster.set(checkPos.clone().setY(1), vehicle.getForwardVector());
    this.world.raycaster.far = 20;
    const forwardHits = this.world.raycaster.intersectObjects(this.world.collidables || [], true);
    
    return forwardHits.length === 0 || forwardHits[0].distance > 15;
  }
  
  getLaneCenter(vehicle, laneIndex) {
    const roads = this.world.roads || [];
    if (roads.length === 0) return null;
    
    let closestRoad = null;
    let closestDist = Infinity;
    
    roads.forEach(road => {
      const { start, end } = road;
      const roadDir = new THREE.Vector3().subVectors(end, start).normalize();
      const roadRight = new THREE.Vector3(-roadDir.z, 0, roadDir.x);
      const toVehicle = new THREE.Vector3().subVectors(vehicle.position, start);
      const proj = toVehicle.dot(roadDir);
      
      if (proj >= 0 && proj <= start.distanceTo(end)) {
        const perpDist = Math.abs(toVehicle.dot(roadRight));
        if (perpDist < closestDist) {
          closestDist = perpDist;
          closestRoad = road;
        }
      }
    });
    
    if (!closestRoad) return null;
    
    const { start, end, lanes } = closestRoad;
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const right = new THREE.Vector3(-direction.z, 0, direction.x);
    const toVehicle = new THREE.Vector3().subVectors(vehicle.position, start);
    const proj = toVehicle.dot(direction);
    const laneCenterPos = start.clone().addScaledVector(direction, proj);
    const laneOffset = (laneIndex - (lanes - 1) / 2) * 3.5;
    
    return laneCenterPos.addScaledVector(right, laneOffset);
  }
  
  getVehicles() {
    return this.vehicles;
  }
  
  setMaxVehicles(max) {
    this.maxVehicles = max;
  }
  
  clear() {
    this.vehicles.forEach(v => {
      this.world.removeVehicle(v);
      this.vehiclePool.release(v);
    });
    this.vehicles = [];
  }
  
  dispose() {
    this.clear();
    this.vehiclePool = null;
  }
}