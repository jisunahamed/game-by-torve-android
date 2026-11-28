export class Settings {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.element = document.getElementById('settings-menu');
    this.visible = false;
    
    this.settings = {
      graphics: 'medium',
      shadows: 'on',
      particles: 'medium',
      perfMonitor: 'off',
      masterVolume: 0.8,
      sfxVolume: 0.8,
      engineVolume: 0.8,
      fullscreen: 'off'
    };
    
    this.bindEvents();
    this.loadSettings();
  }
  
  bindEvents() {
    document.getElementById('setting-graphics').addEventListener('change', (e) => {
      this.settings.graphics = e.target.value;
      this.callbacks.onGraphicsChange?.(e.target.value);
      this.saveSettings();
    });
    
    document.getElementById('setting-shadows').addEventListener('change', (e) => {
      this.settings.shadows = e.target.value;
      this.callbacks.onShadowsChange?.(e.target.value === 'on');
      this.saveSettings();
    });
    
    document.getElementById('setting-particles').addEventListener('change', (e) => {
      this.settings.particles = e.target.value;
      this.callbacks.onParticlesChange?.(e.target.value);
      this.saveSettings();
    });
    
    document.getElementById('setting-perf').addEventListener('change', (e) => {
      this.settings.perfMonitor = e.target.value;
      this.callbacks.onPerfMonitorChange?.(e.target.value === 'on');
      this.saveSettings();
    });
    
    document.getElementById('setting-volume').addEventListener('change', (e) => {
      this.settings.masterVolume = parseFloat(e.target.value);
      this.callbacks.onVolumeChange?.(this.settings.masterVolume);
      this.saveSettings();
    });
    
    document.getElementById('setting-sfx').addEventListener('change', (e) => {
      this.settings.sfxVolume = parseFloat(e.target.value);
      this.callbacks.onSfxVolumeChange?.(this.settings.sfxVolume);
      this.saveSettings();
    });
    
    document.getElementById('setting-engine').addEventListener('change', (e) => {
      this.settings.engineVolume = parseFloat(e.target.value);
      this.callbacks.onEngineVolumeChange?.(this.settings.engineVolume);
      this.saveSettings();
    });
    
    document.getElementById('setting-fullscreen').addEventListener('change', (e) => {
      this.settings.fullscreen = e.target.value;
      this.callbacks.onFullscreenChange?.(e.target.value === 'on');
      this.saveSettings();
    });
    
    document.getElementById('btn-settings-back').addEventListener('click', () => {
      this.hide();
      this.callbacks.onBack?.();
    });
  }
  
  loadSettings() {
    try {
      const saved = localStorage.getItem('street-mayhem-settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.settings = { ...this.settings, ...parsed };
        this.applyToUI();
      }
    } catch (e) {
      console.warn('Failed to load settings:', e);
    }
  }
  
  saveSettings() {
    try {
      localStorage.setItem('street-mayhem-settings', JSON.stringify(this.settings));
    } catch (e) {
      console.warn('Failed to save settings:', e);
    }
  }
  
  applyToUI() {
    document.getElementById('setting-graphics').value = this.settings.graphics;
    document.getElementById('setting-shadows').value = this.settings.shadows;
    document.getElementById('setting-particles').value = this.settings.particles;
    document.getElementById('setting-perf').value = this.settings.perfMonitor;
    document.getElementById('setting-volume').value = this.settings.masterVolume;
    document.getElementById('setting-sfx').value = this.settings.sfxVolume;
    document.getElementById('setting-engine').value = this.settings.engineVolume;
    document.getElementById('setting-fullscreen').value = this.settings.fullscreen;
  }
  
  show() {
    this.visible = true;
    this.element.classList.remove('hidden');
    this.applyToUI();
  }
  
  hide() {
    this.visible = false;
    this.element.classList.add('hidden');
  }
  
  isVisible() {
    return this.visible;
  }
  
  getSettings() {
    return { ...this.settings };
  }
}