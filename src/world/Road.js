import * as THREE from 'three';

export class Road {
  constructor(start, end, lanes = 2, scene) {
    this.start = start.clone();
    this.end = end.clone();
    this.lanes = lanes;
    this.laneWidth = 3.5;
    this.scene = scene;
    
    this.meshes = [];
    this.collidables = [];
    
    this.createRoad();
    this.createMarkings();
    this.createSidewalks();
    this.createBarriers();
  }
  
  createRoad() {
    const direction = new THREE.Vector3().subVectors(this.end, this.start).normalize();
    const length = this.start.distanceTo(this.end);
    const right = new THREE.Vector3(-direction.z, 0, direction.x);
    const totalWidth = this.lanes * this.laneWidth * 2;
    
    const roadGeo = new THREE.PlaneGeometry(totalWidth, length, 1, Math.ceil(length / 10));
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      roughness: 0.9,
      metalness: 0.1
    });
    
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.copy(this.start).addScaledVector(direction, length / 2);
    roadMesh.position.y = 0.02;
    roadMesh.receiveShadow = true;
    roadMesh.name = 'road';
    this.scene.add(roadMesh);
    this.meshes.push(roadMesh);
    this.collidables.push(roadMesh);
    
    this.roadMesh = roadMesh;
    this.direction = direction;
    this.right = right;
    this.length = length;
    this.totalWidth = totalWidth;
  }
  
  createMarkings() {
    const markingMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.1,
      emissive: 0xffffff,
      emissiveIntensity: 0.2
    });
    
    const centerLineGeo = new THREE.PlaneGeometry(0.15, this.length, 1, Math.ceil(this.length / 20));
    
    for (let l = 1; l < this.lanes * 2; l++) {
      const isCenter = l === this.lanes;
      const offset = (l - this.lanes) * this.laneWidth;
      
      const markingMesh = new THREE.Mesh(centerLineGeo, markingMat.clone());
      markingMesh.rotation.x = -Math.PI / 2;
      markingMesh.position.copy(this.start)
        .addScaledVector(this.direction, this.length / 2)
        .addScaledVector(this.right, offset);
      markingMesh.position.y = 0.03;
      markingMesh.receiveShadow = true;
      
      if (!isCenter) {
        markingMesh.scale.y = 0.3;
      }
      
      this.scene.add(markingMesh);
      this.meshes.push(markingMesh);
    }
    
    const edgeGeo = new THREE.PlaneGeometry(0.2, this.length);
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.1,
      emissive: 0xffffff,
      emissiveIntensity: 0.3
    });
    
    [-1, 1].forEach(side => {
      const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
      edgeMesh.rotation.x = -Math.PI / 2;
      edgeMesh.position.copy(this.start)
        .addScaledVector(this.direction, this.length / 2)
        .addScaledVector(this.right, side * this.totalWidth / 2);
      edgeMesh.position.y = 0.03;
      this.scene.add(edgeMesh);
      this.meshes.push(edgeMesh);
    });
  }
  
  createSidewalks() {
    const sidewalkWidth = 3;
    const sidewalkHeight = 0.15;
    const sidewalkGeo = new THREE.BoxGeometry(sidewalkWidth, sidewalkHeight, this.length);
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0x3a3a4a,
      roughness: 0.8,
      metalness: 0.1
    });
    
    [-1, 1].forEach(side => {
      const sidewalkMesh = new THREE.Mesh(sidewalkGeo, sidewalkMat);
      sidewalkMesh.position.copy(this.start)
        .addScaledVector(this.direction, this.length / 2)
        .addScaledVector(this.right, side * (this.totalWidth / 2 + sidewalkWidth / 2));
      sidewalkMesh.position.y = sidewalkHeight / 2;
      sidewalkMesh.castShadow = true;
      sidewalkMesh.receiveShadow = true;
      sidewalkMesh.name = 'sidewalk';
      this.scene.add(sidewalkMesh);
      this.meshes.push(sidewalkMesh);
      this.collidables.push(sidewalkMesh);
    });
  }
  
  createBarriers() {
    const barrierHeight = 0.8;
    const barrierWidth = 0.3;
    const barrierGeo = new THREE.BoxGeometry(barrierWidth, barrierHeight, 4);
    const barrierMat = new THREE.MeshStandardMaterial({
      color: 0xcccccc,
      roughness: 0.4,
      metalness: 0.6
    });
    
    const postsPerSide = Math.ceil(this.length / 4);
    
    [-1, 1].forEach(side => {
      for (let i = 0; i < postsPerSide; i++) {
        const barrierMesh = new THREE.Mesh(barrierGeo, barrierMat);
        const pos = this.start
          .clone()
          .addScaledVector(this.direction, i * 4 + 2)
          .addScaledVector(this.right, side * (this.totalWidth / 2 + 1.8));
        barrierMesh.position.copy(pos);
        barrierMesh.position.y = barrierHeight / 2;
        barrierMesh.castShadow = true;
        barrierMesh.receiveShadow = true;
        barrierMesh.name = 'barrier';
        this.scene.add(barrierMesh);
        this.meshes.push(barrierMesh);
        this.collidables.push(barrierMesh);
      }
    });
  }
  
  getLaneCenter(laneIndex) {
    const offset = (laneIndex - (this.lanes - 1) / 2) * this.laneWidth;
    return this.start.clone().addScaledVector(this.right, offset);
  }
  
  getWorldPosition(localPos) {
    return this.start.clone()
      .addScaledVector(this.direction, localPos.z)
      .addScaledVector(this.right, localPos.x);
  }
  
  getLocalPosition(worldPos) {
    const toPos = new THREE.Vector3().subVectors(worldPos, this.start);
    return new THREE.Vector3(
      toPos.dot(this.right),
      toPos.y,
      toPos.dot(this.direction)
    );
  }
  
  isOnRoad(position) {
    const local = this.getLocalPosition(position);
    return local.z >= 0 && local.z <= this.length && 
           Math.abs(local.x) <= this.totalWidth / 2;
  }
  
  dispose() {
    this.meshes.forEach(mesh => {
      this.scene.remove(mesh);
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach(m => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });
    this.meshes = [];
    this.collidables = [];
  }
}