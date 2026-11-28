import * as THREE from 'three';
import { Road } from './Road.js';
import { Environment } from './Environment.js';
import { TrafficSpawner } from './TrafficSpawner.js';

export class World {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.options = options;
    
    this.roads = [];
    this.collidables = [];
    this.vehicles = [];
    this.playerVehicle = null;
    
    this.raycaster = new THREE.Raycaster();
    this.groundMaterial = null;
    
    this.bounds = {
      min: new THREE.Vector3(-500, 0, -500),
      max: new THREE.Vector3(500, 100, 500)
    };
    
    this.createGround();
    this.createRoads();
    this.environment = new Environment(this.scene, this);
    this.trafficSpawner = new TrafficSpawner(this);
  }
  
  createGround() {
    const groundGeo = new THREE.PlaneGeometry(1000, 1000, 50, 50);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x2a2a3a,
      roughness: 0.9,
      metalness: 0.1
    });
    
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.name = 'ground';
    this.scene.add(ground);
    this.groundMesh = ground;
    this.groundMaterial = groundMat;
    this.collidables.push(ground);
  }
  
  createRoads() {
    const roadNetwork = [
      { start: new THREE.Vector3(-400, 0, 0), end: new THREE.Vector3(400, 0, 0), lanes: 2 },
      { start: new THREE.Vector3(0, 0, -300), end: new THREE.Vector3(0, 0, 300), lanes: 2 },
      { start: new THREE.Vector3(-300, 0, -300), end: new THREE.Vector3(300, 0, -300), lanes: 2 },
      { start: new THREE.Vector3(-300, 0, 300), end: new THREE.Vector3(300, 0, 300), lanes: 2 },
      { start: new THREE.Vector3(-300, 0, -150), end: new THREE.Vector3(300, 0, -150), lanes: 1 },
      { start: new THREE.Vector3(-300, 0, 150), end: new THREE.Vector3(300, 0, 150), lanes: 1 },
      { start: new THREE.Vector3(-150, 0, -300), end: new THREE.Vector3(-150, 0, 300), lanes: 1 },
      { start: new THREE.Vector3(150, 0, -300), end: new THREE.Vector3(150, 0, 300), lanes: 1 }
    ];
    
    roadNetwork.forEach(roadData => {
      const road = new Road(roadData.start, roadData.end, roadData.lanes, this.scene);
      this.roads.push(road);
      road.meshes.forEach(m => this.collidables.push(m));
    });
  }
  
  addVehicle(vehicle) {
    this.vehicles.push(vehicle);
    this.scene.add(vehicle.mesh);
    vehicle.mesh.traverse(obj => {
      if (obj.isMesh) this.collidables.push(obj);
    });
  }
  
  removeVehicle(vehicle) {
    const idx = this.vehicles.indexOf(vehicle);
    if (idx !== -1) this.vehicles.splice(idx, 1);
    this.scene.remove(vehicle.mesh);
    vehicle.mesh.traverse(obj => {
      if (obj.isMesh) {
        const cIdx = this.collidables.indexOf(obj);
        if (cIdx !== -1) this.collidables.splice(cIdx, 1);
      }
    });
  }
  
  setPlayerVehicle(vehicle) {
    this.playerVehicle = vehicle;
  }
  
  getPlayerVehicle() {
    return this.playerVehicle;
  }
  
  getVehicles() {
    return this.vehicles;
  }
  
  getRoads() {
    return this.roads;
  }
  
  getCollidables() {
    return this.collidables;
  }
  
  getRaycaster() {
    return this.raycaster;
  }
  
  onCollision(a, b, force, point, normal) {
    // Override in game
  }
  
  update(deltaTime) {
    this.environment.update(deltaTime);
    this.trafficSpawner.update(deltaTime);
  }
  
  dispose() {
    this.roads.forEach(r => r.dispose());
    this.environment.dispose();
    this.trafficSpawner.dispose();
    
    if (this.groundMesh) {
      this.groundMesh.geometry.dispose();
      this.groundMesh.material.dispose();
    }
  }
}