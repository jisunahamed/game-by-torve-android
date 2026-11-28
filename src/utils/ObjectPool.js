export class ObjectPool {
  constructor(createFn, resetFn, initialSize = 0) {
    this.createFn = createFn;
    this.resetFn = resetFn;
    this.available = [];
    this.inUse = new Set();
    
    for (let i = 0; i < initialSize; i++) {
      this.available.push(this.createFn());
    }
  }
  
  acquire() {
    let obj = this.available.pop();
    if (!obj) {
      obj = this.createFn();
    }
    this.inUse.add(obj);
    return obj;
  }
  
  release(obj) {
    if (this.inUse.has(obj)) {
      this.inUse.delete(obj);
      if (this.resetFn) {
        this.resetFn(obj);
      }
      this.available.push(obj);
    }
  }
  
  releaseAll() {
    for (const obj of this.inUse) {
      if (this.resetFn) {
        this.resetFn(obj);
      }
      this.available.push(obj);
    }
    this.inUse.clear();
  }
  
  getAvailableCount() { return this.available.length; }
  getInUseCount() { return this.inUse.size; }
  getTotalCount() { return this.available.length + this.inUse.size; }
}

export class ParticlePool {
  constructor(maxParticles = 500) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.activeCount = 0;
    
    for (let i = 0; i < maxParticles; i++) {
      this.particles.push({
        position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: 0, z: 0 },
        color: 0xffffff,
        size: 1,
        life: 0,
        maxLife: 1,
        type: 'debris',
        active: false
      });
    }
  }
  
  spawn(position, velocity, color, size, life, type = 'debris') {
    if (this.activeCount >= this.maxParticles) return null;
    
    const p = this.particles[this.activeCount];
    p.position.x = position.x;
    p.position.y = position.y;
    p.position.z = position.z;
    p.velocity.x = velocity.x;
    p.velocity.y = velocity.y;
    p.velocity.z = velocity.z;
    p.color = color;
    p.size = size;
    p.life = life;
    p.maxLife = life;
    p.type = type;
    p.active = true;
    
    this.activeCount++;
    return p;
  }
  
  spawnBurst(count, position, baseVelocity, spread, color, size, life, type) {
    const spawned = [];
    for (let i = 0; i < count; i++) {
      const velocity = {
        x: baseVelocity.x + (Math.random() - 0.5) * spread,
        y: baseVelocity.y + (Math.random() - 0.5) * spread,
        z: baseVelocity.z + (Math.random() - 0.5) * spread
      };
      const p = this.spawn(position, velocity, color, size * (0.5 + Math.random() * 0.5), life * (0.5 + Math.random() * 0.5), type);
      if (p) spawned.push(p);
    }
    return spawned;
  }
  
  update(deltaTime) {
    let i = 0;
    while (i < this.activeCount) {
      const p = this.particles[i];
      if (!p.active) {
        i++;
        continue;
      }
      
      p.position.x += p.velocity.x * deltaTime;
      p.position.y += p.velocity.y * deltaTime;
      p.position.z += p.velocity.z * deltaTime;
      
      p.velocity.y -= 9.81 * deltaTime;
      p.velocity.x *= 0.98;
      p.velocity.z *= 0.98;
      
      p.life -= deltaTime;
      
      if (p.life <= 0) {
        p.active = false;
        this.activeCount--;
        if (i < this.activeCount) {
          const last = this.particles[this.activeCount];
          this.particles[this.activeCount] = p;
          this.particles[i] = last;
        } else {
          i++;
        }
      } else {
        i++;
      }
    }
  }
  
  getActiveParticles() {
    return this.particles.slice(0, this.activeCount).filter(p => p.active);
  }
  
  clear() {
    for (let i = 0; i < this.activeCount; i++) {
      this.particles[i].active = false;
    }
    this.activeCount = 0;
  }
}