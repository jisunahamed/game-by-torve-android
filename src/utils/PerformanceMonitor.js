export class PerformanceMonitor {
  constructor() {
    this.frames = [];
    this.maxFrames = 60;
    this.lastTime = performance.now();
    this.frameCount = 0;
    this.fps = 60;
    this.frameTime = 16.67;
    this.enabled = false;
    this.overlay = null;
    this.stats = {
      objects: 0,
      vehicles: 0,
      particles: 0,
      drawCalls: 0,
      triangles: 0
    };
  }
  
  init(overlay) {
    this.overlay = overlay;
  }
  
  setEnabled(enabled) {
    this.enabled = enabled;
    if (this.overlay) {
      this.overlay.classList.toggle('hidden', !enabled);
    }
  }
  
  update() {
    const now = performance.now();
    const delta = now - this.lastTime;
    this.lastTime = now;
    
    this.frames.push(delta);
    if (this.frames.length > this.maxFrames) {
      this.frames.shift();
    }
    
    this.frameCount++;
    
    if (this.frames.length > 1) {
      const avgFrameTime = this.frames.reduce((a, b) => a + b, 0) / this.frames.length;
      this.frameTime = avgFrameTime;
      this.fps = Math.round(1000 / avgFrameTime);
    }
    
    if (this.enabled && this.overlay && this.frameCount % 4 === 0) {
      this.updateOverlay();
    }
  }
  
  updateOverlay() {
    const fpsEl = document.getElementById('perf-fps');
    const frameEl = document.getElementById('perf-frame');
    const objectsEl = document.getElementById('perf-objects');
    const vehiclesEl = document.getElementById('perf-vehicles');
    const particlesEl = document.getElementById('perf-particles');
    const drawCallsEl = document.getElementById('perf-drawcalls');
    const trianglesEl = document.getElementById('perf-triangles');
    
    if (fpsEl) fpsEl.textContent = this.fps;
    if (frameEl) frameEl.textContent = this.frameTime.toFixed(2);
    if (objectsEl) objectsEl.textContent = this.stats.objects;
    if (vehiclesEl) vehiclesEl.textContent = this.stats.vehicles;
    if (particlesEl) particlesEl.textContent = this.stats.particles;
    if (drawCallsEl) drawCallsEl.textContent = this.stats.drawCalls;
    if (trianglesEl) trianglesEl.textContent = this.stats.triangles.toLocaleString();
    
    if (fpsEl) {
      fpsEl.className = 'perf-value';
      if (this.fps < 30) fpsEl.classList.add('danger');
      else if (this.fps < 50) fpsEl.classList.add('warning');
    }
    if (frameEl) {
      frameEl.className = 'perf-value';
      if (this.frameTime > 33) frameEl.classList.add('danger');
      else if (this.frameTime > 20) frameEl.classList.add('warning');
    }
  }
  
  setStats(stats) {
    this.stats = { ...this.stats, ...stats };
  }
  
  getFPS() { return this.fps; }
  getFrameTime() { return this.frameTime; }
  getStats() { return { ...this.stats }; }
}