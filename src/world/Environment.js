import * as THREE from 'three';

export class Environment {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    
    this.buildings = [];
    this.trees = [];
    this.props = [];
    this.streetLights = [];
    
    this.buildingMeshes = [];
    this.treeMeshes = [];
    this.propMeshes = [];
    this.lightMeshes = [];
    
    this.createBuildings();
    this.createTrees();
    this.createStreetLights();
    this.createProps();
  }
  
  createBuildings() {
    const buildingPositions = [
      { pos: new THREE.Vector3(-120, 0, -120), size: new THREE.Vector3(30, 40, 30), rotation: 0 },
      { pos: new THREE.Vector3(-120, 0, -50), size: new THREE.Vector3(25, 30, 25), rotation: 0 },
      { pos: new THREE.Vector3(-120, 0, 20), size: new THREE.Vector3(35, 50, 35), rotation: 0 },
      { pos: new THREE.Vector3(-120, 0, 90), size: new THREE.Vector3(30, 35, 30), rotation: 0 },
      { pos: new THREE.Vector3(90, 0, -120), size: new THREE.Vector3(30, 45, 30), rotation: 0 },
      { pos: new THREE.Vector3(90, 0, -50), size: new THREE.Vector3(25, 25, 25), rotation: 0 },
      { pos: new THREE.Vector3(90, 0, 20), size: new THREE.Vector3(40, 60, 40), rotation: 0 },
      { pos: new THREE.Vector3(90, 0, 90), size: new THREE.Vector3(30, 40, 30), rotation: 0 },
      { pos: new THREE.Vector3(-50, 0, -150), size: new THREE.Vector3(25, 30, 25), rotation: 0 },
      { pos: new THREE.Vector3(20, 0, -150), size: new THREE.Vector3(35, 35, 35), rotation: 0 },
      { pos: new THREE.Vector3(-50, 0, 120), size: new THREE.Vector3(30, 28, 30), rotation: 0 },
      { pos: new THREE.Vector3(20, 0, 120), size: new THREE.Vector3(25, 32, 25), rotation: 0 },
      { pos: new THREE.Vector3(-200, 0, -200), size: new THREE.Vector3(40, 50, 40), rotation: 0 },
      { pos: new THREE.Vector3(200, 0, -200), size: new THREE.Vector3(45, 55, 45), rotation: 0 },
      { pos: new THREE.Vector3(-200, 0, 200), size: new THREE.Vector3(35, 45, 35), rotation: 0 },
      { pos: new THREE.Vector3(200, 0, 200), size: new THREE.Vector3(40, 50, 40), rotation: 0 }
    ];
    
    const buildingColors = [
      0x3a3a4a, 0x4a3a3a, 0x3a4a3a, 0x4a4a3a, 0x3a3a3a,
      0x444455, 0x554444, 0x445544, 0x555544, 0x444444
    ];
    
    const windowColors = [0x1a1a2a, 0x2a1a1a, 0x1a2a1a, 0x2a2a1a, 0x1a1a1a];
    
    buildingPositions.forEach((bp, i) => {
      const building = this.createBuilding(
        bp.pos, bp.size, bp.rotation,
        buildingColors[i % buildingColors.length],
        windowColors[i % windowColors.length]
      );
      this.buildings.push(building);
      this.buildingMeshes.push(...building.meshes);
      building.meshes.forEach(m => this.world.collidables.push(m));
    });
  }
  
  createBuilding(position, size, rotation, baseColor, windowColor) {
    const group = new THREE.Group();
    const meshes = [];
    
    const bodyGeo = new THREE.BoxGeometry(size.x, size.y, size.z);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.7,
      metalness: 0.2
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.y = size.y / 2;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);
    meshes.push(bodyMesh);
    
    const floors = Math.floor(size.y / 4);
    const windowsPerFloor = Math.max(2, Math.floor(size.x / 4));
    const windowDepth = 0.05;
    
    for (let f = 0; f < floors; f++) {
      const floorY = 2 + f * 4;
      
      for (let side = 0; side < 4; side++) {
        const sideWidth = side < 2 ? size.x : size.z;
        const windowsThisSide = Math.max(2, Math.floor(sideWidth / 4));
        
        for (let w = 0; w < windowsThisSide; w++) {
          const windowGeo = new THREE.PlaneGeometry(1.2, 2);
          const windowMat = new THREE.MeshStandardMaterial({
            color: windowColor,
            roughness: 0.1,
            metalness: 0.8,
            emissive: windowColor,
            emissiveIntensity: Math.random() > 0.7 ? 0.5 : 0,
            side: THREE.DoubleSide
          });
          
          const windowMesh = new THREE.Mesh(windowGeo, windowMat);
          
          const offset = (w - (windowsThisSide - 1) / 2) * (sideWidth / windowsThisSide);
          
          switch (side) {
            case 0:
              windowMesh.position.set(offset, floorY, size.z / 2 + windowDepth);
              break;
            case 1:
              windowMesh.position.set(-offset, floorY, -size.z / 2 - windowDepth);
              windowMesh.rotation.y = Math.PI;
              break;
            case 2:
              windowMesh.position.set(size.x / 2 + windowDepth, floorY, -offset);
              windowMesh.rotation.y = -Math.PI / 2;
              break;
            case 3:
              windowMesh.position.set(-size.x / 2 - windowDepth, floorY, offset);
              windowMesh.rotation.y = Math.PI / 2;
              break;
          }
          
          windowMesh.castShadow = true;
          group.add(windowMesh);
          meshes.push(windowMesh);
        }
      }
    }
    
    group.position.copy(position);
    group.rotation.y = rotation;
    this.scene.add(group);
    
    return { group, meshes, position, size };
  }
  
  createTrees() {
    const treePositions = [
      new THREE.Vector3(-80, 0, -80), new THREE.Vector3(-80, 0, -30), new THREE.Vector3(-80, 0, 20), new THREE.Vector3(-80, 0, 70),
      new THREE.Vector3(50, 0, -80), new THREE.Vector3(50, 0, -30), new THREE.Vector3(50, 0, 20), new THREE.Vector3(50, 0, 70),
      new THREE.Vector3(-30, 0, -110), new THREE.Vector3(20, 0, -110), new THREE.Vector3(-30, 0, 80), new THREE.Vector3(20, 0, 80),
      new THREE.Vector3(-150, 0, -150), new THREE.Vector3(150, 0, -150), new THREE.Vector3(-150, 0, 150), new THREE.Vector3(150, 0, 150)
    ];
    
    treePositions.forEach(pos => {
      const tree = this.createTree(pos);
      this.trees.push(tree);
      this.treeMeshes.push(...tree.meshes);
      tree.meshes.forEach(m => this.world.collidables.push(m));
    });
  }
  
  createTree(position) {
    const group = new THREE.Group();
    const meshes = [];
    
    const trunkHeight = 3;
    const trunkGeo = new THREE.CylinderGeometry(0.3, 0.5, trunkHeight, 8);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x3d2314,
      roughness: 0.9,
      metalness: 0.1
    });
    const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
    trunkMesh.position.y = trunkHeight / 2;
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    group.add(trunkMesh);
    meshes.push(trunkMesh);
    
    const foliageColors = [0x2d5a2d, 0x1a4a1a, 0x3a6a3a, 0x2d4a2d];
    const foliageColor = foliageColors[Math.floor(Math.random() * foliageColors.length)];
    
    const foliageGeo = new THREE.ConeGeometry(2.5, 5, 8);
    const foliageMat = new THREE.MeshStandardMaterial({
      color: foliageColor,
      roughness: 0.8,
      metalness: 0.1
    });
    
    for (let i = 0; i < 3; i++) {
      const foliageMesh = new THREE.Mesh(foliageGeo, foliageMat);
      foliageMesh.position.y = trunkHeight + 1.5 + i * 1.5;
      foliageMesh.scale.setScalar(1 - i * 0.15);
      foliageMesh.castShadow = true;
      foliageMesh.receiveShadow = true;
      group.add(foliageMesh);
      meshes.push(foliageMesh);
    }
    
    group.position.copy(position);
    this.scene.add(group);
    
    return { group, meshes, position };
  }
  
  createStreetLights() {
    const lightPositions = [];
    
    this.world.roads.forEach(road => {
      const { start, end, direction, right, length, totalWidth } = road;
      const postsPerSide = Math.ceil(length / 30);
      
      [-1, 1].forEach(side => {
        for (let i = 0; i <= postsPerSide; i++) {
          const pos = start.clone()
            .addScaledVector(direction, (i / postsPerSide) * length)
            .addScaledVector(right, side * (totalWidth / 2 + 4));
          lightPositions.push({ pos, side });
        }
      });
    });
    
    lightPositions.forEach(lp => {
      const light = this.createStreetLight(lp.pos);
      this.streetLights.push(light);
      this.lightMeshes.push(...light.meshes);
    });
  }
  
  createStreetLight(position) {
    const group = new THREE.Group();
    const meshes = [];
    
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 8, 8);
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x444444,
      roughness: 0.4,
      metalness: 0.8
    });
    const poleMesh = new THREE.Mesh(poleGeo, poleMat);
    poleMesh.position.y = 4;
    poleMesh.castShadow = true;
    group.add(poleMesh);
    meshes.push(poleMesh);
    
    const armGeo = new THREE.CylinderGeometry(0.05, 0.05, 2, 6);
    const armMesh = new THREE.Mesh(armGeo, poleMat);
    armMesh.position.set(1, 7.5, 0);
    armMesh.rotation.z = -Math.PI / 2;
    armMesh.castShadow = true;
    group.add(armMesh);
    meshes.push(armMesh);
    
    const lightGeo = new THREE.BoxGeometry(0.5, 0.15, 0.3);
    const lightMat = new THREE.MeshStandardMaterial({
      color: 0xffffee,
      roughness: 0.1,
      metalness: 0.9,
      emissive: 0xffffee,
      emissiveIntensity: 2
    });
    const lightMesh = new THREE.Mesh(lightGeo, lightMat);
    lightMesh.position.set(2, 7.4, 0);
    lightMesh.castShadow = true;
    group.add(lightMesh);
    meshes.push(lightMesh);
    
    const pointLight = new THREE.PointLight(0xffffee, 1, 25, 2);
    pointLight.position.set(2, 7.4, 0);
    pointLight.castShadow = true;
    pointLight.shadow.mapSize.width = 512;
    pointLight.shadow.mapSize.height = 512;
    group.add(pointLight);
    
    group.position.copy(position);
    this.scene.add(group);
    
    return { group, meshes, position, pointLight };
  }
  
  createProps() {
    const propTypes = [
      { type: 'trashcan', count: 8, color: 0x222222 },
      { type: 'bench', count: 6, color: 0x333333 },
      { type: 'hydrant', count: 4, color: 0xcc0000 },
      { type: 'sign', count: 10, color: 0x0066cc }
    ];
    
    this.world.roads.forEach(road => {
      const { start, end, direction, right, length, totalWidth } = road;
      
      propTypes.forEach(propType => {
        for (let i = 0; i < propType.count; i++) {
          if (Math.random() < 0.3) {
            const side = Math.random() < 0.5 ? -1 : 1;
            const dist = Math.random() * length;
            const offset = side * (totalWidth / 2 + 2 + Math.random() * 3);
            
            const pos = start.clone()
              .addScaledVector(direction, dist)
              .addScaledVector(right, offset);
            
            const prop = this.createProp(propType.type, pos, propType.color);
            this.props.push(prop);
            this.propMeshes.push(...prop.meshes);
            prop.meshes.forEach(m => this.world.collidables.push(m));
          }
        }
      });
    });
  }
  
  createProp(type, position, color) {
    const group = new THREE.Group();
    const meshes = [];
    const mat = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.7,
      metalness: 0.3
    });
    
    switch (type) {
      case 'trashcan':
        const canGeo = new THREE.CylinderGeometry(0.3, 0.25, 1, 8);
        const canMesh = new THREE.Mesh(canGeo, mat);
        canMesh.position.y = 0.5;
        canMesh.castShadow = true;
        group.add(canMesh);
        meshes.push(canMesh);
        break;
        
      case 'bench':
        const seatGeo = new THREE.BoxGeometry(1.5, 0.1, 0.4);
        const seatMesh = new THREE.Mesh(seatGeo, mat);
        seatMesh.position.y = 0.45;
        seatMesh.castShadow = true;
        group.add(seatMesh);
        meshes.push(seatMesh);
        
        const legGeo = new THREE.BoxGeometry(0.1, 0.45, 0.1);
        [-0.65, 0.65].forEach(x => {
          const legMesh = new THREE.Mesh(legGeo, mat);
          legMesh.position.set(x, 0.225, 0);
          legMesh.castShadow = true;
          group.add(legMesh);
          meshes.push(legMesh);
        });
        break;
        
      case 'hydrant':
        const hydGeo = new THREE.CylinderGeometry(0.15, 0.2, 0.8, 8);
        const hydMesh = new THREE.Mesh(hydGeo, mat);
        hydMesh.position.y = 0.4;
        hydMesh.castShadow = true;
        group.add(hydMesh);
        meshes.push(hydMesh);
        
        const topGeo = new THREE.BoxGeometry(0.3, 0.2, 0.25);
        const topMesh = new THREE.Mesh(topGeo, mat);
        topMesh.position.y = 0.9;
        topMesh.castShadow = true;
        group.add(topMesh);
        meshes.push(topMesh);
        break;
        
      case 'sign':
        const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 3, 6);
        const poleMesh = new THREE.Mesh(poleGeo, mat);
        poleMesh.position.y = 1.5;
        poleMesh.castShadow = true;
        group.add(poleMesh);
        meshes.push(poleMesh);
        
        const signGeo = new THREE.BoxGeometry(0.6, 0.6, 0.05);
        const signMat = new THREE.MeshStandardMaterial({
          color: color,
          roughness: 0.3,
          metalness: 0.7,
          emissive: color,
          emissiveIntensity: 0.5
        });
        const signMesh = new THREE.Mesh(signGeo, signMat);
        signMesh.position.y = 3.3;
        signMesh.castShadow = true;
        group.add(signMesh);
        meshes.push(signMesh);
        break;
    }
    
    group.position.copy(position);
    this.scene.add(group);
    
    return { group, meshes, position, type };
  }
  
  update(deltaTime) {
    this.streetLights.forEach(light => {
      if (light.pointLight) {
        light.pointLight.intensity = 1 + Math.sin(performance.now() * 0.001 + light.position.x) * 0.1;
      }
    });
  }
  
  dispose() {
    [...this.buildingMeshes, ...this.treeMeshes, ...this.propMeshes, ...this.lightMeshes].forEach(mesh => {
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
    
    this.buildings.forEach(b => this.scene.remove(b.group));
    this.trees.forEach(t => this.scene.remove(t.group));
    this.props.forEach(p => this.scene.remove(p.group));
    this.streetLights.forEach(l => this.scene.remove(l.group));
    
    this.buildings = [];
    this.trees = [];
    this.props = [];
    this.streetLights = [];
    this.buildingMeshes = [];
    this.treeMeshes = [];
    this.propMeshes = [];
    this.lightMeshes = [];
  }
}