export class HUD {
  constructor() {
    this.visible = false;
    this.mode = 'free';
    this.stats = {
      collisions: 0,
      destroyed: 0,
      maxImpact: 0,
      damageDealt: 0
    };
    
    this.elements = {
      speedValue: document.getElementById('speed-value'),
      damageFill: document.getElementById('damage-fill'),
      healthValue: document.getElementById('health-value'),
      nitroFill: document.getElementById('nitro-fill'),
      gearDisplay: document.getElementById('gear-display'),
      statCollisions: document.getElementById('stat-collisions'),
      statDestroyed: document.getElementById('stat-destroyed'),
      statMaxImpact: document.getElementById('stat-max-impact'),
      statDamage: document.getElementById('stat-damage'),
      modeText: document.getElementById('mode-text'),
      statsPanel: document.getElementById('stats-panel'),
      modeIndicator: document.getElementById('mode-indicator'),
      hudContainer: document.getElementById('hud')
    };
  }
  
  show() {
    this.visible = true;
    this.elements.hudContainer.classList.remove('hidden');
  }
  
  hide() {
    this.visible = false;
    this.elements.hudContainer.classList.add('hidden');
  }
  
  update(vehicle, mode = 'free') {
    if (!this.visible) return;
    
    this.mode = mode;
    
    const speed = Math.round(vehicle.state.speedKMH);
    this.elements.speedValue.textContent = speed;
    
    this.elements.speedValue.className = 'hud-value';
    if (speed > 150) this.elements.speedValue.classList.add('danger');
    else if (speed > 100) this.elements.speedValue.classList.add('warning');
    
    const health = Math.round(vehicle.damage.health);
    this.elements.healthValue.textContent = health + '%';
    this.elements.damageFill.style.width = (100 - health) + '%';
    
    this.elements.healthValue.className = 'hud-value';
    if (health < 30) this.elements.healthValue.classList.add('danger');
    else if (health < 60) this.elements.healthValue.classList.add('warning');
    
    this.elements.nitroFill.style.width = vehicle.nitro.amount + '%';
    
    const gear = vehicle.state.gear;
    this.elements.gearDisplay.textContent = gear === 0 ? 'R' : (gear === -1 ? 'N' : gear);
    
    if (mode !== 'free') {
      this.elements.statsPanel.style.display = 'grid';
      this.elements.modeIndicator.style.display = 'block';
      this.elements.modeText.textContent = mode.toUpperCase().replace('_', ' ');
      
      this.elements.statCollisions.textContent = this.stats.collisions;
      this.elements.statDestroyed.textContent = this.stats.destroyed;
      this.elements.statMaxImpact.textContent = Math.round(this.stats.maxImpact);
      this.elements.statDamage.textContent = Math.round(this.stats.damageDealt);
    } else {
      this.elements.statsPanel.style.display = 'none';
      this.elements.modeIndicator.style.display = 'none';
    }
  }
  
  recordCollision(force) {
    this.stats.collisions++;
    this.stats.maxImpact = Math.max(this.stats.maxImpact, force);
    this.stats.damageDealt += force * 0.01;
  }
  
  recordDestruction() {
    this.stats.destroyed++;
  }
  
  resetStats() {
    this.stats = {
      collisions: 0,
      destroyed: 0,
      maxImpact: 0,
      damageDealt: 0
    };
  }
  
  getStats() {
    return { ...this.stats };
  }
  
  setMode(mode) {
    this.mode = mode;
  }
}