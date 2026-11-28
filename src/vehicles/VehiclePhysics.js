import * as THREE from 'three';

export class VehiclePhysics {
  constructor(vehicle) {
    this.vehicle = vehicle;
    this.groundNormal = new THREE.Vector3(0, 1, 0);
    this.groundHit = false;
    
    this.dragCoefficient = 0.32;
    this.frontalArea = 2.2;
    this.airDensity = 1.225;
    this.rollingResistance = 0.015;
    
    this.raycaster = new THREE.Raycaster();
    this.wheelRayLength = 0.5;
  }
  
  update(deltaTime, input, world) {
    this.processInput(input);
    this.updateEngine(deltaTime);
    this.updateSuspension(world);
    this.calculateForces(deltaTime);
    this.integrate(deltaTime);
    this.updateWheels(deltaTime);
    this.checkGroundContact(world);
  }
  
  processInput(input) {
    const v = this.vehicle;
    v.controls.throttle = input.throttle || 0;
    v.controls.brake = input.brake || 0;
    v.controls.steering = input.steering || 0;
    v.controls.handbrake = input.handbrake || false;
    v.controls.nitro = input.nitro || false;
  }
  
  updateEngine(deltaTime) {
    const v = this.vehicle;
    const e = v.engine;
    
    const wheelRPM = this.getAverageWheelRPM();
    const targetRPM = e.idleRPM + (e.maxRPM - e.idleRPM) * e.throttle;
    
    if (e.throttle > 0) {
      e.currentRPM += (targetRPM - e.currentRPM) * deltaTime * 3;
    } else {
      e.currentRPM += (e.idleRPM - e.currentRPM) * deltaTime * 2;
    }
    
    e.currentRPM = THREE.MathUtils.clamp(e.currentRPM, e.idleRPM, e.redlineRPM);
    
    this.updateGear();
    
    v.state.rpm = e.currentRPM;
    v.state.gear = e.gear;
  }
  
  getAverageWheelRPM() {
    const v = this.vehicle;
    let totalRPM = 0;
    let count = 0;
    ['FL', 'FR', 'RL', 'RR'].forEach(key => {
      const wheel = v.wheels[key];
      if (wheel.onGround) {
        totalRPM += (v.velocity.length() / (v.dimensions.wheelRadius * 2 * Math.PI)) * 60;
        count++;
      }
    });
    return count > 0 ? totalRPM / count : 0;
  }
  
  updateGear() {
    const v = this.vehicle;
    const e = v.engine;
    const speed = v.velocity.length();
    
    const gearSpeeds = [25, 45, 70, 100, 140].map(s => s / 3.6);
    
    if (e.gear < e.maxGear && speed > gearSpeeds[e.gear - 1] * 1.1 && e.currentRPM > e.maxRPM * 0.85) {
      e.gear++;
    } else if (e.gear > 1 && speed < gearSpeeds[e.gear - 2] * 0.9) {
      e.gear--;
    }
    
    e.gear = THREE.MathUtils.clamp(e.gear, 1, e.maxGear);
  }
  
  updateSuspension(world) {
    const v = this.vehicle;
    let wheelsOnGround = 0;
    let totalCompression = 0;
    let avgNormal = new THREE.Vector3();
    
    ['FL', 'FR', 'RL', 'RR'].forEach(key => {
      const wheel = v.wheels[key];
      const worldPos = new THREE.Vector3();
      worldPos.copy(wheel.position);
      worldPos.applyEuler(v.rotation);
      worldPos.add(v.position);
      
      this.raycaster.set(worldPos, new THREE.Vector3(0, -1, 0));
      this.raycaster.far = this.wheelRayLength;
      
      const intersects = this.raycaster.intersectObjects(world.collidables || [], true);
      
      if (intersects.length > 0) {
        const hit = intersects[0];
        const compression = this.wheelRayLength - hit.distance;
        
        wheel.onGround = true;
        wheel.compression = THREE.MathUtils.clamp(compression, 0, v.suspension.maxCompression);
        wheelsOnGround++;
        totalCompression += wheel.compression;
        avgNormal.add(hit.face.normal.clone().transformDirection(hit.object.matrixWorld));
      } else {
        wheel.onGround = false;
        wheel.compression = 0;
      }
    });
    
    v.state.onGround = wheelsOnGround >= 2;
    v.state.airborne = wheelsOnGround < 2;
    
    if (wheelsOnGround > 0) {
      avgNormal.normalize();
      this.groundNormal.lerp(avgNormal, 0.1);
      this.groundHit = true;
    } else {
      this.groundNormal.set(0, 1, 0);
      this.groundHit = false;
    }
  }
  
  calculateForces(deltaTime) {
    const v = this.vehicle;
    const e = v.engine;
    const dims = v.dimensions;
    
    const forward = v.getForwardVector();
    const right = v.getRightVector();
    const up = v.getUpVector();
    
    const speed = v.velocity.length();
    v.state.speed = speed;
    v.state.speedKMH = speed * 3.6;
    
    let engineForce = 0;
    let brakeForce = 0;
    
    if (v.controls.throttle > 0) {
      const torqueCurve = this.getTorqueCurve(e.currentRPM);
      const gearRatio = e.gearRatios[e.gear - 1] * e.finalDrive;
      engineForce = torqueCurve * gearRatio * e.efficiency * v.controls.throttle / dims.wheelRadius;
      
      if (v.controls.nitro && v.nitro.amount > 0) {
        engineForce += v.nitro.boostPower / dims.wheelRadius;
        v.nitro.amount = Math.max(0, v.nitro.amount - deltaTime * 15);
        v.nitro.active = true;
      } else {
        v.nitro.active = false;
        v.nitro.amount = Math.min(v.nitro.maxAmount, v.nitro.amount + deltaTime * v.nitro.rechargeRate);
      }
    } else {
      v.nitro.active = false;
      v.nitro.amount = Math.min(v.nitro.maxAmount, v.nitro.amount + deltaTime * v.nitro.rechargeRate);
    }
    
    if (v.controls.brake > 0) {
      brakeForce = v.controls.brake * 15000;
    }
    
    const dragForce = 0.5 * this.airDensity * this.dragCoefficient * this.frontalArea * speed * speed;
    const rollingForce = v.mass * 9.81 * this.rollingResistance;
    
    const totalLongitudinalForce = engineForce - brakeForce - dragForce - rollingForce * Math.sign(speed || 1);
    
    const acceleration = forward.clone().multiplyScalar(totalLongitudinalForce / v.mass);
    v.velocity.addScaledVector(acceleration, deltaTime);
    
    this.calculateLateralForces(deltaTime);
    
    if (!v.state.onGround) {
      v.velocity.y -= 9.81 * deltaTime;
    } else {
      v.velocity.y = Math.max(v.velocity.y, 0);
      v.position.y = Math.max(v.position.y, dims.wheelRadius + 0.1);
    }
    
    if (v.controls.handbrake && speed > 2) {
      this.applyHandbrakeEffect(deltaTime);
    }
  }
  
  getTorqueCurve(rpm) {
    const e = this.vehicle.engine;
    const normalizedRPM = rpm / e.maxRPM;
    return e.maxTorque * (1 - Math.pow(normalizedRPM - 0.8, 2) * 2.5);
  }
  
  calculateLateralForces(deltaTime) {
    const v = this.vehicle;
    const speed = v.velocity.length();
    
    if (speed < 0.5) return;
    
    const forward = v.getForwardVector();
    const right = v.getRightVector();
    
    const steerAngle = v.controls.steering * 0.6;
    
    ['FL', 'FR', 'RL', 'RR'].forEach(key => {
      const wheel = v.wheels[key];
      const isFront = key.startsWith('F');
      
      if (isFront) {
        wheel.steering = THREE.MathUtils.lerp(wheel.steering, steerAngle, deltaTime * 10);
      } else {
        wheel.steering = THREE.MathUtils.lerp(wheel.steering, 0, deltaTime * 10);
      }
    });
    
    const avgFrontSteering = (v.wheels.FL.steering + v.wheels.FR.steering) / 2;
    
    if (Math.abs(avgFrontSteering) > 0.01 && v.state.onGround) {
      const turnRadius = v.dimensions.wheelBase / Math.sin(Math.abs(avgFrontSteering));
      const angularVelocity = speed / turnRadius * Math.sign(avgFrontSteering);
      
      v.rotation.y += angularVelocity * deltaTime;
      
      const lateralForce = right.clone().multiplyScalar(-angularVelocity * speed * v.mass * 0.5);
      v.velocity.addScaledVector(lateralForce, deltaTime);
      
      const slipAngle = Math.atan2(v.velocity.dot(right), v.velocity.dot(forward));
      v.state.drifting = Math.abs(slipAngle) > 0.3 && v.controls.handbrake;
    }
    
    if (!v.controls.handbrake) {
      const lateralVel = v.velocity.clone().projectOnVector(right);
      const lateralSpeed = lateralVel.length() * Math.sign(lateralVel.dot(right));
      const counterForce = right.clone().multiplyScalar(-lateralSpeed * v.mass * 2);
      v.velocity.addScaledVector(counterForce, deltaTime);
    }
  }
  
  applyHandbrakeEffect(deltaTime) {
    const v = this.vehicle;
    const right = v.getRightVector();
    const speed = v.velocity.length();
    
    if (speed > 1) {
      const lateralVel = v.velocity.clone().projectOnVector(right);
      const lateralSpeed = lateralVel.length();
      
      if (lateralSpeed < speed * 0.8) {
        const driftForce = right.clone().multiplyScalar(Math.sign(v.controls.steering) * speed * v.mass * 1.5);
        v.velocity.addScaledVector(driftForce, deltaTime);
      }
      
      v.rotation.y += v.controls.steering * speed * 0.5 * deltaTime;
    }
  }
  
  integrate(deltaTime) {
    const v = this.vehicle;
    
    v.position.addScaledVector(v.velocity, deltaTime);
    
    v.updateTransform();
  }
  
  updateWheels(deltaTime) {
    v.updateWheels(deltaTime);
  }
  
  checkGroundContact(world) {
    // Already handled in updateSuspension
  }
  
  applyImpulse(impulse, point) {
    const v = this.vehicle;
    v.velocity.addScaledVector(impulse, 1 / v.mass);
  }
  
  applyCollisionImpulse(otherVehicle, contactPoint, contactNormal, penetration, deltaTime) {
    const v = this.vehicle;
    const other = otherVehicle;
    
    const relativeVel = v.velocity.clone().sub(other.velocity);
    const velAlongNormal = relativeVel.dot(contactNormal);
    
    if (velAlongNormal > 0) return;
    
    const e = 0.3;
    const totalMass = v.mass + other.mass;
    const j = -(1 + e) * velAlongNormal / (1 / v.mass + 1 / other.mass);
    
    const impulse = contactNormal.clone().multiplyScalar(j);
    
    v.velocity.addScaledVector(impulse, 1 / v.mass);
    other.velocity.subScaledVector(impulse, 1 / other.mass);
    
    const separation = contactNormal.clone().multiplyScalar(penetration * 0.5);
    v.position.add(separation);
    other.position.sub(separation);
    
    const impactForce = deltaTime ? (j / deltaTime) : (j * 60);
    
    return impactForce;
  }
}