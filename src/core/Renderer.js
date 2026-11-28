import * as THREE from 'three';

export class Renderer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.options = {
      antialias: options.antialias !== false,
      alpha: options.alpha !== false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
      ...options
    };
    
    this.threeRenderer = null;
    this.scene = null;
    this.camera = null;
    this.composer = null;
    this.renderTarget = null;
    this.pixelRatio = Math.min(window.devicePixelRatio, 2);
    this.quality = 'medium';
    this.shadowsEnabled = true;
    
    this.init();
  }
  
  init() {
    this.threeRenderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: this.options.antialias,
      alpha: this.options.alpha,
      preserveDrawingBuffer: this.options.preserveDrawingBuffer,
      powerPreference: this.options.powerPreference
    });
    
    this.threeRenderer.setPixelRatio(this.pixelRatio);
    this.threeRenderer.setSize(window.innerWidth, window.innerHeight);
    this.threeRenderer.shadowMap.enabled = this.shadowsEnabled;
    this.threeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.threeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.threeRenderer.toneMappingExposure = 1.0;
    this.threeRenderer.outputColorSpace = THREE.SRGBColorSpace;
    this.threeRenderer.physicallyCorrectLights = true;
    this.threeRenderer.autoClear = true;
    
    this.setupContextLost();
  }
  
  setupContextLost() {
    this.canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      console.warn('WebGL context lost');
    }, false);
    
    this.canvas.addEventListener('webglcontextrestored', () => {
      console.log('WebGL context restored');
      this.init();
    }, false);
  }
  
  setScene(scene) {
    this.scene = scene;
  }
  
  setCamera(camera) {
    this.camera = camera;
  }
  
  setQuality(quality) {
    this.quality = quality;
    this.applyQualitySettings();
  }
  
  applyQualitySettings() {
    switch (this.quality) {
      case 'low':
        this.threeRenderer.setPixelRatio(1);
        this.threeRenderer.shadowMap.enabled = false;
        this.threeRenderer.toneMapping = THREE.NoToneMapping;
        break;
      case 'medium':
        this.threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        this.threeRenderer.shadowMap.enabled = this.shadowsEnabled;
        this.threeRenderer.shadowMap.type = THREE.PCFShadowMap;
        this.threeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
        break;
      case 'high':
        this.threeRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.threeRenderer.shadowMap.enabled = this.shadowsEnabled;
        this.threeRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.threeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
        break;
    }
    this.resize(window.innerWidth, window.innerHeight);
  }
  
  setShadowsEnabled(enabled) {
    this.shadowsEnabled = enabled;
    this.threeRenderer.shadowMap.enabled = enabled && this.quality !== 'low';
  }
  
  resize(width, height) {
    this.threeRenderer.setSize(width, height);
    if (this.camera) {
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    }
  }
  
  render(scene, camera) {
    if (this.threeRenderer && scene && camera) {
      this.threeRenderer.render(scene, camera);
    }
  }
  
  renderScene() {
    if (this.scene && this.camera) {
      this.threeRenderer.render(this.scene, this.camera);
    }
  }
  
  getThreeRenderer() {
    return this.threeRenderer;
  }
  
  getCamera() {
    return this.camera;
  }
  
  getInfo() {
    return this.threeRenderer.info;
  }
  
  dispose() {
    this.threeRenderer.dispose();
    this.threeRenderer.forceContextLoss();
  }
}
