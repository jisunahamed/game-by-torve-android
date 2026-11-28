export class PauseMenu {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.element = document.getElementById('pause-menu');
    this.visible = false;
    
    this.bindEvents();
  }
  
  bindEvents() {
    document.getElementById('btn-resume').addEventListener('click', () => {
      this.hide();
      this.callbacks.onResume?.();
    });
    
    document.getElementById('btn-restart').addEventListener('click', () => {
      this.hide();
      this.callbacks.onRestart?.();
    });
    
    document.getElementById('btn-pause-settings').addEventListener('click', () => {
      this.hide();
      this.callbacks.onSettings?.();
    });
    
    document.getElementById('btn-main-menu').addEventListener('click', () => {
      this.hide();
      this.callbacks.onMainMenu?.();
    });
  }
  
  show() {
    this.visible = true;
    this.element.classList.remove('hidden');
  }
  
  hide() {
    this.visible = false;
    this.element.classList.add('hidden');
  }
  
  isVisible() {
    return this.visible;
  }
}