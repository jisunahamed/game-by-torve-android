export class MainMenu {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.element = document.getElementById('main-menu');
    this.visible = true;
    
    this.bindEvents();
  }
  
  bindEvents() {
    document.getElementById('btn-free-drive').addEventListener('click', () => {
      this.hide();
      this.callbacks.onModeSelect?.('free');
    });
    
    document.getElementById('btn-traffic-chaos').addEventListener('click', () => {
      this.hide();
      this.callbacks.onModeSelect?.('traffic');
    });
    
    document.getElementById('btn-destruction-challenge').addEventListener('click', () => {
      this.hide();
      this.callbacks.onModeSelect?.('challenge');
    });
    
    document.getElementById('btn-settings').addEventListener('click', () => {
      this.hide();
      this.callbacks.onSettings?.();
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