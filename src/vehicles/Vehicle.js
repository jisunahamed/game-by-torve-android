import * as THREE from 'three';
import { ObjectPool } from '../utils/ObjectPool.js';

export class Vehicle {
  constructor(options = {}) {
    this.id = options.id || Math.random().toString(36).substr(2, 9);
    this.isPlayer = options.isPlayer || false;
    
    this.mesh = new THREE.Group();
    this.bodyMesh = null;
    this.wheelMeshes = [];
    this.detachedParts = [];
    
    this.position = new THREE.Vector3();
    this.rotation = new THREE.Euler(0, 0, 0, 'YXZ');
    this.velocity = new THREE.Vector3();
    this.angularVelocity = new THREE.Vector3();
    
    this.dimensions = {
      length: 4.5,
      width: 1.9,
      height: 1.4,
      wheelBase: 2.7,
      trackWidth: 1.6,
      wheelRadius: 0.35,
      wheelWidth: 0.22
    };
    
    this.mass = options.mass || 1500;
    this.inertia = this.mass * (this.dimensions.length ** 2 + this.dimensions.width ** 2) / 12;
    
    this.engine = {
      maxPower: options.maxPower || 180000,
      maxTorque: options.maxTorque || 400,
      maxRPM: 6500,
      idleRPM: 800,
      redlineRPM: 6500,
      currentRPM: 800,
      throttle: 0,
      gear: 1,
      maxGear: 5,
      gearRatios: [3.5, 2.2, 1.4, 1.0, 0.8],
      finalDrive: 3.8,
      efficiency: 0.85
    };
    
    this.drivetrain = options.drivetrain || 'RWD';
    
    this.wheels = {
      FL: { position: new THREE.Vector3(-this.dimensions.trackWidth/2, 0, this.dimensions.wheelBase/2), rotation: 0, steering: 0, suspensionLength: 0.15, compression: 0, onGround: false },
      FR: { position: new THREE.Vector3(this.dimensions.trackWidth/2, 0, this.dimensions.wheelBase/2), rotation: 0, steering: 0, suspensionLength: 0.15, compression: 0, onGround: false },
      RL: { position: new THREE.Vector3(-this.dimensions.trackWidth/2, 0, -this.dimensions.wheelBase/2), rotation: 0, steering: 0, suspensionLength: 0.15, compression: 0, onGround: false },
      RR: { position: new THREE.Vector3(this.dimensions.trackWidth/2, 0, -this.dimensions.wheelBase/2), rotation: 0, steering: 0, suspensionLength: 0.15, compression: 0, onGround: false }
    };
    
    this.suspension = {
      stiffness: 35000,
      damping: 3500,
      restLength: 0.15,
      maxCompression: 0.12,
      maxExtension: 0.1
    };
    
    this.tire = {
      grip: 1.8,
      slipAngle: 0,
      maxSlipAngle: 0.4,
      lateralStiffness: 25,
      longitudinalStiffness: 30,
      radius: this.dimensions.wheelRadius,
      width: this.dimensions.wheelWidth
    };
    
    this.damage = {
      level: 0,
      maxLevel: 4,
      health: 100,
      maxHealth: 100,
      parts: {
        frontBumper: { health: 100, detached: false },
        rearBumper: { health: 100, detached: false },
        hood: { health: 100, detached: false },
        trunk: { health: 100, detached: false },
        frontLeftDoor: { health: 100, detached: false },
        frontRightDoor: { health: 100, detached: false },
        rearLeftDoor: { health: 100, detached: false },
        rearRightDoor: { health: 100, detached: false },
        frontLeftWheel: { health: 100, detached: false },
        frontRightWheel: { health: 100, detached: false },
        rearLeftWheel: { health: 100, detached: false },
        rearRightWheel: { health: 100, detached: false },
        windshield: { health: 100, cracked: false },
        rearWindow: { health: 100, cracked: false },
        frontLeftLight: { health: 100, broken: false },
        frontRightLight: { health: 100, broken: false },
        rearLeftLight: { health: 100, broken: false },
        rearRightLight: { health: 100, broken: false },
        frontLeftMirror: { health: 100, detached: false },
        frontRightMirror: { health: 100, detached: false }
      }
    };
    
    this.nitro = {
      amount: 100,
      maxAmount: 100,
      boostPower: 50000,
      rechargeRate: 5,
      active: false
    };
    
    this.controls = {
      throttle: 0,
      brake: 0,
      steering: 0,
      handbrake: false,
      nitro: false
    };
    
    this.state = {
      speed: 0,
      speedKMH: 0,
      rpm: 800,
      gear: 1,
      onGround: true,
      airborne: false,
      drifting: false,
      lastImpact: 0,
      totalDamage: 0
    };
    
    this.audio = {
      enginePlaying: false,
      tireScreechPlaying: false,
      nitroPlaying: false
    };
    
    this.createVisuals();
  }
  
  createVisuals() {
    const bodyGroup = new THREE.Group();
    
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: this.isPlayer ? 0xcc0000 : this.getRandomColor(),
      roughness: 0.4,
      metalness: 0.7,
      clearcoat: 0.3,
      clearcoatRoughness: 0.2
    });
    
    const darkMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      roughness: 0.8,
      metalness: 0.2
    });
    
    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x223344,
      roughness: 0.05,
      metalness: 0.1,
      transmission: 0.7,
      thickness: 0.01,
      ior: 1.5,
      transparent: true,
      opacity: 0.7
    });
    
    const lightMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffee,
      roughness: 0.1,
      metalness: 0.9,
      emissive: 0xffffee,
      emissiveIntensity: 0
    });
    
    const redLightMaterial = new THREE.MeshStandardMaterial({
      color: 0xff0000,
      roughness: 0.1,
      metalness: 0.9,
      emissive: 0xff0000,
      emissiveIntensity: 0
    });
    
    const chromeMaterial = new THREE.MeshStandardMaterial({
      color: 0xcccccc,
      roughness: 0.1,
      metalness: 1.0
    });
    
    const wheelMaterial = new THREE.MeshStandardMaterial({
      color: 0x111111,
      roughness: 0.9,
      metalness: 0.1
    });
    
    const rimMaterial = new THREE.MeshStandardMaterial({
      color: 0xaaaaaa,
      roughness: 0.2,
      metalness: 0.8
    });
    
    const { length, width, height, wheelBase, trackWidth, wheelRadius, wheelWidth } = this.dimensions;
    
    const bodyGeo = new THREE.BoxGeometry(length * 0.9, height * 0.6, width * 0.95);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMaterial);
    bodyMesh.position.set(0, height * 0.35, 0);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    bodyMesh.name = 'body';
    bodyGroup.add(bodyMesh);
    this.bodyMesh = bodyMesh;
    
    const cabinGeo = new THREE.BoxGeometry(length * 0.5, height * 0.45, width * 0.85);
    const cabinMesh = new THREE.Mesh(cabinGeo, bodyMaterial);
    cabinMesh.position.set(0, height * 0.75, -width * 0.02);
    cabinMesh.castShadow = true;
    cabinMesh.receiveShadow = true;
    cabinMesh.name = 'cabin';
    bodyGroup.add(cabinMesh);
    
    const hoodGeo = new THREE.BoxGeometry(length * 0.45, height * 0.15, width * 0.9);
    const hoodMesh = new THREE.Mesh(hoodGeo, bodyMaterial);
    hoodMesh.position.set(0, height * 0.25, length * 0.35);
    hoodMesh.castShadow = true;
    hoodMesh.receiveShadow = true;
    hoodMesh.name = 'hood';
    bodyGroup.add(hoodMesh);
    this.hoodMesh = hoodMesh;
    
    const trunkGeo = new THREE.BoxGeometry(length * 0.4, height * 0.15, width * 0.9);
    const trunkMesh = new THREE.Mesh(trunkGeo, bodyMaterial);
    trunkMesh.position.set(0, height * 0.25, -length * 0.35);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    trunkMesh.name = 'trunk';
    bodyGroup.add(trunkMesh);
    this.trunkMesh = trunkMesh;
    
    const windshieldGeo = new THREE.BoxGeometry(length * 0.48, height * 0.38, 0.02);
    const windshieldMesh = new THREE.Mesh(windshieldGeo, glassMaterial);
    windshieldMesh.position.set(0, height * 0.65, length * 0.15);
    windshieldMesh.rotation.x = -0.5;
    windshieldMesh.castShadow = true;
    windshieldMesh.name = 'windshield';
    bodyGroup.add(windshieldMesh);
    this.windshieldMesh = windshieldMesh;
    
    const rearWindowGeo = new THREE.BoxGeometry(length * 0.45, height * 0.28, 0.02);
    const rearWindowMesh = new THREE.Mesh(rearWindowGeo, glassMaterial);
    rearWindowMesh.position.set(0, height * 0.65, -length * 0.25);
    rearWindowMesh.rotation.x = 0.4;
    rearWindowMesh.castShadow = true;
    rearWindowMesh.name = 'rearWindow';
    bodyGroup.add(rearWindowMesh);
    this.rearWindowMesh = rearWindowMesh;
    
    const flDoorGeo = new THREE.BoxGeometry(length * 0.35, height * 0.35, 0.03);
    const flDoorMesh = new THREE.Mesh(flDoorGeo, bodyMaterial);
    flDoorMesh.position.set(-width * 0.43, height * 0.3, -length * 0.05);
    flDoorMesh.castShadow = true;
    flDoorMesh.receiveShadow = true;
    flDoorMesh.name = 'frontLeftDoor';
    bodyGroup.add(flDoorMesh);
    this.flDoorMesh = flDoorMesh;
    
    const frDoorGeo = new THREE.BoxGeometry(length * 0.35, height * 0.35, 0.03);
    const frDoorMesh = new THREE.Mesh(frDoorGeo, bodyMaterial);
    frDoorMesh.position.set(width * 0.43, height * 0.3, -length * 0.05);
    frDoorMesh.castShadow = true;
    frDoorMesh.receiveShadow = true;
    frDoorMesh.name = 'frontRightDoor';
    bodyGroup.add(frDoorMesh);
    this.frDoorMesh = frDoorMesh;
    
    const rlDoorGeo = new THREE.BoxGeometry(length * 0.3, height * 0.35, 0.03);
    const rlDoorMesh = new THREE.Mesh(rlDoorGeo, bodyMaterial);
    rlDoorMesh.position.set(-width * 0.43, height * 0.3, -length * 0.25);
    rlDoorMesh.castShadow = true;
    rlDoorMesh.receiveShadow = true;
    rlDoorMesh.name = 'rearLeftDoor';
    bodyGroup.add(rlDoorMesh);
    this.rlDoorMesh = rlDoorMesh;
    
    const rrDoorGeo = new THREE.BoxGeometry(length * 0.3, height * 0.35, 0.03);
    const rrDoorMesh = new THREE.Mesh(rrDoorGeo, bodyMaterial);
    rrDoorMesh.position.set(width * 0.43, height * 0.3, -length * 0.25);
    rrDoorMesh.castShadow = true;
    rrDoorMesh.receiveShadow = true;
    rrDoorMesh.name = 'rearRightDoor';
    bodyGroup.add(rrDoorMesh);
    this.rrDoorMesh = rrDoorMesh;
    
    const frontBumperGeo = new THREE.BoxGeometry(width * 1.05, height * 0.25, length * 0.12);
    const frontBumperMesh = new THREE.Mesh(frontBumperGeo, darkMaterial);
    frontBumperMesh.position.set(0, height * 0.12, length * 0.5);
    frontBumperMesh.castShadow = true;
    frontBumperMesh.receiveShadow = true;
    frontBumperMesh.name = 'frontBumper';
    bodyGroup.add(frontBumperMesh);
    this.frontBumperMesh = frontBumperMesh;
    
    const rearBumperGeo = new THREE.BoxGeometry(width * 1.05, height * 0.25, length * 0.12);
    const rearBumperMesh = new THREE.Mesh(rearBumperGeo, darkMaterial);
    rearBumperMesh.position.set(0, height * 0.12, -length * 0.5);
    rearBumperMesh.castShadow = true;
    rearBumperMesh.receiveShadow = true;
    rearBumperMesh.name = 'rearBumper';
    bodyGroup.add(rearBumperMesh);
    this.rearBumperMesh = rearBumperMesh;
    
    const flLightGeo = new THREE.BoxGeometry(0.25, 0.1, 0.05);
    const flLightMesh = new THREE.Mesh(flLightGeo, lightMaterial);
    flLightMesh.position.set(-width * 0.45, height * 0.2, length * 0.47);
    flLightMesh.name = 'frontLeftLight';
    bodyGroup.add(flLightMesh);
    this.flLightMesh = flLightMesh;
    
    const frLightGeo = new THREE.BoxGeometry(0.25, 0.1, 0.05);
    const frLightMesh = new THREE.Mesh(frLightGeo, lightMaterial);
    frLightMesh.position.set(width * 0.45, height * 0.2, length * 0.47);
    frLightMesh.name = 'frontRightLight';
    bodyGroup.add(frLightMesh);
    this.frLightMesh = frLightMesh;
    
    const rlLightGeo = new THREE.BoxGeometry(0.25, 0.1, 0.05);
    const rlLightMesh = new THREE.Mesh(rlLightGeo, redLightMaterial);
    rlLightMesh.position.set(-width * 0.45, height * 0.2, -length * 0.47);
    rlLightMesh.name = 'rearLeftLight';
    bodyGroup.add(rlLightMesh);
    this.rlLightMesh = rlLightMesh;
    
    const rrLightGeo = new THREE.BoxGeometry(0.25, 0.1, 0.05);
    const rrLightMesh = new THREE.Mesh(rrLightGeo, redLightMaterial);
    rrLightMesh.position.set(width * 0.45, height * 0.2, -length * 0.47);
    rrLightMesh.name = 'rearRightLight';
    bodyGroup.add(rrLightMesh);
    this.rrLightMesh = rrLightMesh;
    
    const flMirrorGeo = new THREE.BoxGeometry(0.03, 0.12, 0.15);
    const flMirrorMesh = new THREE.Mesh(flMirrorGeo, chromeMaterial);
    flMirrorMesh.position.set(-width * 0.5, height * 0.45, length * 0.1);
    flMirrorMesh.name = 'frontLeftMirror';
    bodyGroup.add(flMirrorMesh);
    this.flMirrorMesh = flMirrorMesh;
    
    const frMirrorGeo = new THREE.BoxGeometry(0.03, 0.12, 0.15);
    const frMirrorMesh = new THREE.Mesh(frMirrorGeo, chromeMaterial);
    frMirrorMesh.position.set(width * 0.5, height * 0.45, length * 0.1);
    frMirrorMesh.name = 'frontRightMirror';
    bodyGroup.add(frMirrorMesh);
    this.frMirrorMesh = frMirrorMesh;
    
    const wheelGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    
    const tireGeo = new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth + 0.02, 16);
    tireGeo.rotateZ(Math.PI / 2);
    
    const wheelPositions = [
      { x: -trackWidth/2, z: wheelBase/2, name: 'FL' },
      { x: trackWidth/2, z: wheelBase/2, name: 'FR' },
      { x: -trackWidth/2, z: -wheelBase/2, name: 'RL' },
      { x: trackWidth/2, z: -wheelBase/2, name: 'RR' }
    ];
    
    wheelPositions.forEach((wp, i) => {
      const wheelGroup = new THREE.Group();
      
      const tireMesh = new THREE.Mesh(tireGeo, wheelMaterial);
      tireMesh.castShadow = true;
      tireMesh.receiveShadow = true;
      tireMesh.name = `tire_${wp.name}`;
      wheelGroup.add(tireMesh);
      
      const rimGeo = new THREE.CylinderGeometry(wheelRadius * 0.65, wheelRadius * 0.65, wheelWidth + 0.01, 10);
      rimGeo.rotateZ(Math.PI / 2);
      const rimMesh = new THREE.Mesh(rimGeo, rimMaterial);
      rimMesh.castShadow = true;
      rimMesh.name = `rim_${wp.name}`;
      wheelGroup.add(rimMesh);
      
      wheelGroup.position.set(wp.x, wheelRadius, wp.z);
      wheelGroup.name = `wheel_${wp.name}`;
      bodyGroup.add(wheelGroup);
      
      this.wheelMeshes.push({ group: wheelGroup, tire: tireMesh, rim: rimMesh, index: i, name: wp.name });
    });
    
    this.mesh.add(bodyGroup);
    this.bodyGroup = bodyGroup;
    
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
  }
  
  getRandomColor() {
    const colors = [
      0x334455, 0x553333, 0x335533, 0x444455, 0x554433,
      0x223344, 0x443322, 0x333333, 0x555544, 0x445555
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }
  
  updateTransform() {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotation.y;
  }
  
  updateWheels(deltaTime) {
    this.wheelMeshes.forEach((wm, i) => {
      const wheelKey = ['FL', 'FR', 'RL', 'RR'][i];
      const wheel = this.wheels[wheelKey];
      
      wheel.rotation += this.velocity.length() * deltaTime * (wheel.onGround ? 1 : 0.1);
      wm.group.rotation.x = wheel.rotation;
      wm.group.rotation.y = wheel.steering;
      
      const suspensionOffset = wheel.suspensionLength - wheel.compression;
      wm.group.position.y = this.dimensions.wheelRadius + suspensionOffset;
    });
  }
  
  applyDamage(partName, amount, impactPoint = null, impactDirection = null) {
    const part = this.damage.parts[partName];
    if (!part || part.detached) return false;
    
    part.health = Math.max(0, part.health - amount);
    this.damage.health = Math.max(0, this.damage.health - amount * 0.5);
    this.damage.totalDamage += amount;
    
    const oldLevel = this.damage.level;
    this.damage.level = Math.min(this.damage.maxLevel, Math.floor((100 - this.damage.health) / 25));
    
    this.updateVisualDamage(partName);
    
    if (part.health <= 0 && !part.detached && this.shouldDetach(partName)) {
      this.detachPart(partName, impactPoint, impactDirection);
    }
    
    return this.damage.level > oldLevel;
  }
  
  shouldDetach(partName) {
    const detachThresholds = {
      frontBumper: 2,
      rearBumper: 2,
      hood: 3,
      trunk: 3,
      frontLeftDoor: 3,
      frontRightDoor: 3,
      rearLeftDoor: 3,
      rearRightDoor: 3,
      frontLeftMirror: 1,
      frontRightMirror: 1,
      frontLeftLight: 2,
      frontRightLight: 2,
      rearLeftLight: 2,
      rearRightLight: 2,
      frontLeftWheel: 4,
      frontRightWheel: 4,
      rearLeftWheel: 4,
      rearRightWheel: 4
    };
    return this.damage.level >= (detachThresholds[partName] || 4);
  }
  
  updateVisualDamage(partName) {
    const part = this.damage.parts[partName];
    if (!part) return;
    
    const healthRatio = part.health / 100;
    const damageLevel = this.damage.level;
    
    const meshes = {
      frontBumper: this.frontBumperMesh,
      rearBumper: this.rearBumperMesh,
      hood: this.hoodMesh,
      trunk: this.trunkMesh,
      frontLeftDoor: this.flDoorMesh,
      frontRightDoor: this.frDoorMesh,
      rearLeftDoor: this.rlDoorMesh,
      rearRightDoor: this.rrDoorMesh,
      windshield: this.windshieldMesh,
      rearWindow: this.rearWindowMesh,
      frontLeftLight: this.flLightMesh,
      frontRightLight: this.frLightMesh,
      rearLeftLight: this.rlLightMesh,
      rearRightLight: this.rrLightMesh,
      frontLeftMirror: this.flMirrorMesh,
      frontRightMirror: this.frMirrorMesh
    };
    
    const mesh = meshes[partName];
    if (!mesh) return;
    
    if (partName.includes('Light')) {
      const mat = mesh.material;
      if (part.health < 50) {
        mat.emissiveIntensity = 0;
        mat.color.setHex(0x331111);
      }
      if (part.health <= 0) {
        part.broken = true;
        mat.emissiveIntensity = 0;
        mat.color.setHex(0x111111);
      }
    } else if (partName.includes('Mirror')) {
      if (part.health < 50) {
        mesh.scale.y = 0.5;
      }
    } else if (partName === 'windshield' || partName === 'rearWindow') {
      if (part.health < 70 && !part.cracked) {
        part.cracked = true;
        mesh.material.opacity = 0.5;
        mesh.material.color.setHex(0x112233);
      }
      if (part.health < 30) {
        mesh.material.opacity = 0.2;
        mesh.material.color.setHex(0x0a111a);
      }
    } else {
      const baseColor = this.isPlayer ? 0xcc0000 : mesh.material.color.getHex();
      const damageColor = new THREE.Color().lerpColors(
        new THREE.Color(baseColor),
        new THREE.Color(0x331111),
        1 - healthRatio
      );
      mesh.material.color.copy(damageColor);
      
      if (damageLevel >= 3) {
        const deformation = (damageLevel - 2) * 0.05;
        mesh.position.x += (Math.random() - 0.5) * deformation;
        mesh.position.y += (Math.random() - 0.5) * deformation;
        mesh.position.z += (Math.random() - 0.5) * deformation;
        mesh.rotation.x += (Math.random() - 0.5) * deformation * 0.5;
        mesh.rotation.y += (Math.random() - 0.5) * deformation * 0.5;
        mesh.rotation.z += (Math.random() - 0.5) * deformation * 0.5;
      }
    }
  }
  
  detachPart(partName, impactPoint, impactDirection) {
    const part = this.damage.parts[partName];
    if (!part || part.detached) return;
    
    part.detached = true;
    
    const meshes = {
      frontBumper: this.frontBumperMesh,
      rearBumper: this.rearBumperMesh,
      hood: this.hoodMesh,
      trunk: this.trunkMesh,
      frontLeftDoor: this.flDoorMesh,
      frontRightDoor: this.frDoorMesh,
      rearLeftDoor: this.rlDoorMesh,
      rearRightDoor: this.rrDoorMesh,
      frontLeftMirror: this.flMirrorMesh,
      frontRightMirror: this.frMirrorMesh,
      frontLeftLight: this.flLightMesh,
      frontRightLight: this.frLightMesh,
      rearLeftLight: this.rlLightMesh,
      rearRightLight: this.rrLightMesh
    };
    
    const mesh = meshes[partName];
    if (!mesh) return;
    
    const worldPos = new THREE.Vector3();
    mesh.getWorldPosition(worldPos);
    const worldQuat = new THREE.Quaternion();
    mesh.getWorldQuaternion(worldQuat);
    
    this.bodyGroup.remove(mesh);
    
    const detachedMesh = mesh.clone();
    detachedMesh.position.copy(worldPos);
    detachedMesh.quaternion.copy(worldQuat);
    detachedMesh.material = mesh.material.clone();
    
    this.mesh.add(detachedMesh);
    
    const velocity = new THREE.Vector3();
    if (impactDirection) {
      velocity.copy(impactDirection).multiplyScalar(5 + Math.random() * 10);
    } else {
      velocity.set(
        (Math.random() - 0.5) * 10,
        Math.random() * 5 + 2,
        (Math.random() - 0.5) * 10
      );
    }
    
    const angularVelocity = new THREE.Vector3(
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 10
    );
    
    this.detachedParts.push({
      mesh: detachedMesh,
      velocity: velocity,
      angularVelocity: angularVelocity,
      life: 30,
      partName: partName
    });
  }
  
  updateDetachedParts(deltaTime) {
    for (let i = this.detachedParts.length - 1; i >= 0; i--) {
      const part = this.detachedParts[i];
      part.mesh.position.addScaledVector(part.velocity, deltaTime);
      part.mesh.rotation.x += part.angularVelocity.x * deltaTime;
      part.mesh.rotation.y += part.angularVelocity.y * deltaTime;
      part.mesh.rotation.z += part.angularVelocity.z * deltaTime;
      part.velocity.y -= 9.81 * deltaTime;
      part.velocity.multiplyScalar(0.99);
      part.life -= deltaTime;
      
      if (part.life <= 0 || part.mesh.position.y < -10) {
        this.mesh.remove(part.mesh);
        part.mesh.geometry.dispose();
        part.mesh.material.dispose();
        this.detachedParts.splice(i, 1);
      }
    }
  }
  
  reset() {
    this.position.set(0, 1, 0);
    this.rotation.set(0, 0, 0);
    this.velocity.set(0, 0, 0);
    this.angularVelocity.set(0, 0, 0);
    
    Object.keys(this.wheels).forEach(key => {
      this.wheels[key].rotation = 0;
      this.wheels[key].steering = 0;
      this.wheels[key].compression = 0;
      this.wheels[key].onGround = true;
    });
    
    this.engine.currentRPM = 800;
    this.engine.gear = 1;
    this.engine.throttle = 0;
    
    this.nitro.amount = 100;
    this.nitro.active = false;
    
    this.damage.level = 0;
    this.damage.health = 100;
    this.damage.totalDamage = 0;
    
    Object.keys(this.damage.parts).forEach(key => {
      const part = this.damage.parts[key];
      part.health = 100;
      part.detached = false;
      part.cracked = false;
      part.broken = false;
    });
    
    this.state.speed = 0;
    this.state.speedKMH = 0;
    this.state.rpm = 800;
    this.state.gear = 1;
    this.state.onGround = true;
    this.state.airborne = false;
    this.state.drifting = false;
    
    this.controls.throttle = 0;
    this.controls.brake = 0;
    this.controls.steering = 0;
    this.controls.handbrake = false;
    this.controls.nitro = false;
    
    this.detachedParts.forEach(part => {
      this.mesh.remove(part.mesh);
      part.mesh.geometry.dispose();
      part.mesh.material.dispose();
    });
    this.detachedParts = [];
    
    this.restoreVisuals();
    this.updateTransform();
  }
  
  restoreVisuals() {
    const baseColor = this.isPlayer ? 0xcc0000 : this.getRandomColor();
    const bodyMaterial = this.bodyMesh.material;
    bodyMaterial.color.setHex(baseColor);
    
    const meshes = [
      this.bodyMesh, this.cabinMesh, this.hoodMesh, this.trunkMesh,
      this.flDoorMesh, this.frDoorMesh, this.rlDoorMesh, this.rrDoorMesh,
      this.frontBumperMesh, this.rearBumperMesh,
      this.flMirrorMesh, this.frMirrorMesh
    ];
    
    meshes.forEach(m => {
      if (m && m.material) {
        m.material.color.setHex(baseColor);
        m.position.set(0, 0, 0);
        m.rotation.set(0, 0, 0);
        m.scale.set(1, 1, 1);
      }
    });
    
    if (this.windshieldMesh) {
      this.windshieldMesh.material.opacity = 0.7;
      this.windshieldMesh.material.color.setHex(0x223344);
      this.damage.parts.windshield.cracked = false;
    }
    if (this.rearWindowMesh) {
      this.rearWindowMesh.material.opacity = 0.7;
      this.rearWindowMesh.material.color.setHex(0x223344);
      this.damage.parts.rearWindow.cracked = false;
    }
    
    const lights = [
      { mesh: this.flLightMesh, color: 0xffffee, broken: false },
      { mesh: this.frLightMesh, color: 0xffffee, broken: false },
      { mesh: this.rlLightMesh, color: 0xff0000, broken: false },
      { mesh: this.rrLightMesh, color: 0xff0000, broken: false }
    ];
    
    lights.forEach(l => {
      if (l.mesh && l.mesh.material) {
        l.mesh.material.color.setHex(l.color);
        l.mesh.material.emissiveIntensity = 0;
        this.damage.parts[`${l.mesh.name}`].broken = false;
      }
    });
    
    if (this.flMirrorMesh) this.flMirrorMesh.scale.set(1, 1, 1);
    if (this.frMirrorMesh) this.frMirrorMesh.scale.set(1, 1, 1);
  }
  
  getBoundingBox() {
    const box = new THREE.Box3().setFromObject(this.mesh);
    return box;
  }
  
  getWorldPosition() {
    return this.position.clone();
  }
  
  getForwardVector() {
    const forward = new THREE.Vector3(0, 0, 1);
    forward.applyEuler(this.rotation);
    return forward;
  }
  
  getRightVector() {
    const right = new THREE.Vector3(1, 0, 0);
    right.applyEuler(this.rotation);
    return right;
  }
  
  getUpVector() {
    const up = new THREE.Vector3(0, 1, 0);
    up.applyEuler(this.rotation);
    return up;
  }
  
  dispose() {
    this.detachedParts.forEach(part => {
      part.mesh.geometry.dispose();
      part.mesh.material.dispose();
    });
    this.mesh.traverse(obj => {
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
