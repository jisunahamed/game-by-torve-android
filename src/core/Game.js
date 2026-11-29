import * as THREE from 'three';
import { Renderer } from './Renderer.js';
import { SceneManager } from './SceneManager.js';
import { GameLoop } from './GameLoop.js';
import { Vehicle } from '../vehicles/Vehicle.js';
import { VehiclePhysics } from '../vehicles/VehiclePhysics.js';
import { VehicleDamage } from '../vehicles/VehicleDamage.js';
import { VehicleController } from '../vehicles/VehicleController.js';
import { TrafficAI } from '../vehicles/TrafficAI.js';
import { CollisionSystem } from '../physics/CollisionSystem.js';
import { World } from '../world/World.js';
import { CameraController } from '../camera/CameraController.js';
import { ParticleSystem } from '../effects/ParticleSystem.js';
import { CrashEffects } from '../effects/CrashEffects.js';
import { AudioManager } from '../audio/AudioManager.js';
import { HUD } from '../ui/HUD.js';
import { MainMenu } from '../ui/MainMenu.js';
import { PauseMenu } from '../ui/PauseMenu.js';
import { Settings } from '../ui/Settings.js';
import { PerformanceMonitor } from '../utils/PerformanceMonitor.js';
import { ObjectPool } from '../utils/ObjectPool.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    
    this.renderer = null;
    this.sceneManager = null;
    this.gameLoop = null;
    this.world = null;
    this.playerVehicle = null;
    this.playerPhysics = null;
    this.playerDamage = null;
    this.playerController = null;
    this.trafficAI = null;
    this.collisionSystem = null;
    this.cameraController = null;
    this.particleSystem = null;
    this.crashEffects = null;
    this.audioManager = null;
    this.hud = null;
    this.mainMenu = null;
    this.pauseMenu = null;
    this.settings = null;
    this.performanceMonitor = null;
    
    this.state = {
      running: false,
      paused: false,
      mode: 'free',
      loading: true
    };
    
    this.vehiclePool = null;
    this.loadingProgress = 0;
    this.loadingText = 'Initializing...';
    
    this.init();
  }
  
  async init() {
    this.updateLoading(10, 'Creating renderer...');
    this.renderer = new Renderer(this.canvas);
    
    this.updateLoading(20, 'Creating scene...');
    this.sceneManager = new SceneManager(this.renderer);
    this.renderer.setScene(this.sceneManager.getScene());
    
    this.updateLoading(30, 'Creating world...');
    this.world = new World(this.sceneManager.getScene());
    
    this.updateLoading(40, 'Creating player vehicle...');
    this.createPlayerVehicle();
    
    this.updateLoading(50, 'Creating traffic system...');
    this.createTrafficSystem();
    
    this.updateLoading(60, 'Creating physics & collision...');
    this.createPhysicsSystems();
    
    this.updateLoading(70, 'Creating camera...');
    this.createCamera();
    
    this.updateLoading(80, 'Creating effects...');
    this.createEffects();
    
    this.updateLoading(85, 'Creating audio...');
    this.createAudio();
    
    this.updateLoading(90, 'Creating UI...');
    this.createUI();
    
    this.updateLoading(95, 'Creating game loop...');
    this.createGameLoop();
    
    this.updateLoading(100, 'Ready!');
    
    setTimeout(() => {
      this.finishLoading();
    }, 500);
  }
  
  updateLoading(progress, text) {
    this.loadingProgress = progress;
    this.loadingText = text;
    
    const progressEl = document.getElementById('loading-progress');
    const textEl = document.getElementById('loading-text');
    if (progressEl) progressEl.style.width = progress + '%';
    if (textEl) textEl.textContent = text;
  }
  
  finishLoading() {
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) loadingScreen.classList.add('hidden');
    
    this.state.loading = false;
    this.mainMenu.show();
  }
  
  createPlayerVehicle() {
    this.playerVehicle = new Vehicle({ isPlayer: true, mass: 1500 });
    this.playerVehicle.position.set(0, 1, -50);
    this.playerVehicle.rotation.y = 0;
    
    this.playerPhysics = new VehiclePhysics(this.playerVehicle);
    this.playerDamage = new VehicleDamage(this.playerVehicle, this);
    
    this.world.setPlayerVehicle(this.playerVehicle);
    this.world.addVehicle(this.playerVehicle);
    
    this.playerController = new VehicleController(this.playerVehicle);
    
    this.vehiclePool = new ObjectPool(
      () => {
        const v = new Vehicle({ isPlayer: false, mass: 1400 + Math.random() * 400 });
        v.physics = new VehiclePhysics(v);
        return v;
      },
      (v) => {
        v.reset();
        v.aiInput = { throttle: 0, brake: 0, steering: 0, handbrake: false, nitro: false };
        v.aiState = {
          targetSpeed: 20 + Math.random() * 15,
          currentLane: 0,
          laneChangeTimer: 0,
          laneChangeCooldown: 5 + Math.random() * 10,
          obstacleAvoidance: 0,
          stuckTimer: 0,
          lastPosition: v.position.clone()
        };
      },
      5
    );
  }
  
  createTrafficSystem() {
    this.trafficAI = new TrafficAI(this.world, this.vehiclePool, 10);
  }
  
  createPhysicsSystems() {
    this.collisionSystem = new CollisionSystem(this.world);
  }
  
  createCamera() {
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.renderer.setCamera(camera);
    
    this.cameraController = new CameraController(camera, this.playerVehicle);
  }
  
  createEffects() {
    this.particleSystem = new ParticleSystem(this.sceneManager.getScene(), { maxParticles: 1000 });
    this.crashEffects = new CrashEffects(this.renderer.getCamera(), this.renderer);
  }
  
  createAudio() {
    this.audioManager = new AudioManager({
      masterVolume: 0.8,
      sfxVolume: 0.8,
      engineVolume: 0.8
    });
    
    this.audioManager.startEngine();
  }
  
  createUI() {
    this.hud = new HUD();
    
    this.mainMenu = new MainMenu({
      onModeSelect: (mode) => this.startGame(mode),
      onSettings: () => this.settings.show()
    });
    
    this.pauseMenu = new PauseMenu({
      onResume: () => this.resume(),
      onRestart: () => this.restart(),
      onSettings: () => this.settings.show(),
      onMainMenu: () => this.returnToMainMenu()
    });
    
    this.settings = new Settings({
      onGraphicsChange: (quality) => this.renderer.setQuality(quality),
      onShadowsChange: (enabled) => {
        this.renderer.setShadowsEnabled(enabled);
        this.sceneManager.setShadowsEnabled(enabled);
      },
      onParticlesChange: (quality) => {
        // Particle quality handled in particle system
      },
      onPerfMonitorChange: (enabled) => this.performanceMonitor.setEnabled(enabled),
      onVolumeChange: (vol) => this.audioManager.setMasterVolume(vol),
      onSfxVolumeChange: (vol) => this.audioManager.setSfxVolume(vol),
      onEngineVolumeChange: (vol) => this.audioManager.setEngineVolume(vol),
      onFullscreenChange: (enabled) => this.toggleFullscreen(enabled),
      onBack: () => {
        if (this.pauseMenu.isVisible()) this.pauseMenu.show();
        else this.mainMenu.show();
      }
    });
    
    this.performanceMonitor = new PerformanceMonitor();
    this.performanceMonitor.init(document.getElementById('perf-overlay'));
    
    this.setupGlobalKeys();
  }
  
  setupGlobalKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !this.state.loading) {
        if (this.pauseMenu.isVisible()) {
          this.resume();
        } else if (this.state.running) {
          this.pause();
        }
      }
      
      if (e.code === 'KeyR' && this.state.running && !this.pauseMenu.isVisible()) {
        if (this.playerController.consumeReset()) {
          this.resetPlayer();
        }
      }
      
      if (e.code === 'KeyC' && this.state.running && !this.pauseMenu.isVisible()) {
        if (this.playerController.consumeCamera()) {
          this.cameraController.nextMode();
        }
      }
    });
  }
  
  createGameLoop() {
    this.gameLoop = new GameLoop();
    
    this.gameLoop.addFixedUpdateCallback((dt) => this.fixedUpdate(dt));
    this.gameLoop.addUpdateCallback((dt) => this.update(dt));
    this.gameLoop.addRenderCallback((dt) => this.render(dt));
  }
  
  startGame(mode) {
    this.state.mode = mode;
    this.state.running = true;
    this.state.paused = false;
    
    this.mainMenu.hide();
    this.hud.show();
    this.hud.resetStats();
    this.hud.setMode(mode);
    
    if (mode === 'traffic' || mode === 'challenge') {
      this.trafficAI.setMaxVehicles(mode === 'challenge' ? 8 : 10);
    } else {
      this.trafficAI.clear();
    }
    
    this.playerVehicle.reset();
    this.playerVehicle.position.set(0, 1, -50);
    this.playerVehicle.rotation.y = 0;
    this.audioManager.startEngine();
    
    this.gameLoop.start();
  }
  
  pause() {
    this.state.paused = true;
    this.gameLoop.pause();
    this.pauseMenu.show();
    this.hud.hide();
    this.audioManager.stopEngine();
  }
  
  resume() {
    this.state.paused = false;
    this.gameLoop.resume();
    this.pauseMenu.hide();
    this.hud.show();
    this.audioManager.startEngine(this.playerVehicle.engine.currentRPM);
  }
  
  restart() {
    this.playerVehicle.reset();
    this.playerVehicle.position.set(0, 1, -50);
    this.playerVehicle.rotation.y = 0;
    this.trafficAI.clear();
    this.particleSystem.clear();
    this.crashEffects.reset();
    this.hud.resetStats();
    this.resume();
  }
  
  resetPlayer() {
    this.playerVehicle.reset();
    this.playerVehicle.position.set(0, 1, -50);
    this.playerVehicle.rotation.y = 0;
    this.particleSystem.clear();
    this.crashEffects.reset();
  }
  
  returnToMainMenu() {
    this.state.running = false;
    this.state.paused = false;
    this.gameLoop.stop();
    
    this.pauseMenu.hide();
    this.hud.hide();
    this.trafficAI.clear();
    this.particleSystem.clear();
    this.crashEffects.reset();
    this.audioManager.stopEngine();
    
    this.playerVehicle.reset();
    this.playerVehicle.position.set(0, 1, -50);
    this.playerVehicle.rotation.y = 0;
    
    this.mainMenu.show();
  }
  
  toggleFullscreen(enabled) {
    if (enabled) {
      if (document.fullscreenElement !== this.canvas) {
        this.canvas.requestFullscreen().catch(() => {});
      }
    } else {
      if (document.fullscreenElement === this.canvas) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }
  
  fixedUpdate(deltaTime) {
    if (this.state.paused) return;
    
    const input = this.playerController.getInput();
    this.playerPhysics.update(deltaTime, input, this.world);
    
    this.trafficAI.update(deltaTime, this.playerVehicle.position);
    
    this.collisionSystem.update(deltaTime, [this.playerVehicle, ...this.trafficAI.getVehicles()]);
    
    this.collisionSystem.checkWorldCollision(this.playerVehicle);
    this.trafficAI.getVehicles().forEach(v => this.collisionSystem.checkWorldCollision(v));
    
    this.playerVehicle.updateDetachedParts(deltaTime);
    
    this.audioManager.updateEngine(
      this.playerVehicle.engine.currentRPM,
      this.playerVehicle.controls.throttle,
      this.playerVehicle.state.speed
    );
    
    this.audioManager.playTireScreech(this.getTireScreechIntensity());
    this.audioManager.playNitro(this.playerVehicle.nitro.active);
    
    const cameraPos = this.cameraController.camera.position.clone();
    const cameraForward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.cameraController.camera.quaternion);
    const cameraUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.cameraController.camera.quaternion);
    this.audioManager.updateListener(cameraPos, cameraForward, cameraUp);
  }
  
  getTireScreechIntensity() {
    const v = this.playerVehicle;
    const speed = v.state.speed;
    if (speed < 5) return 0;
    
    const forward = v.getForwardVector();
    const right = v.getRightVector();
    const velDir = v.velocity.clone().normalize();
    
    const sideSlip = Math.abs(velDir.dot(right));
    const handbrakeFactor = v.controls.handbrake ? 1.5 : 0;
    
    return Math.min(1, sideSlip * 2 + handbrakeFactor);
  }
  
  update(deltaTime) {
    if (this.state.paused) return;
    
    const scaledDelta = deltaTime * this.crashEffects.getTimeScale();
    
    this.playerVehicle.updateWheels(scaledDelta);
    this.playerVehicle.updateTransform();
    
    this.trafficAI.getVehicles().forEach(vehicle => {
      vehicle.updateWheels(scaledDelta);
      vehicle.updateTransform();
      vehicle.damage.updateDetachedParts(scaledDelta);
    });
    
    this.cameraController.update(scaledDelta);
    
    this.particleSystem.update(scaledDelta);
    this.crashEffects.update(scaledDelta);
    
    this.world.update(scaledDelta);
    
    this.performanceMonitor.update();
    this.performanceMonitor.setStats({
      objects: this.renderer.getInfo().render.geometries,
      vehicles: 1 + this.trafficAI.getVehicles().length,
      particles: this.particleSystem.getActiveCount(),
      drawCalls: this.renderer.getInfo().render.calls,
      triangles: this.renderer.getInfo().render.triangles
    });
    
    this.hud.update(this.playerVehicle, this.state.mode);
  }
  
  render(deltaTime) {
    if (this.state.paused) return;
    
    this.renderer.renderScene();
  }
  
  onCollision(a, b, force, point, normal) {
    this.hud.recordCollision(force);
    
    this.audioManager.playCollision(force, point);
    
    if (force > 10000) {
      this.particleSystem.spawnSparks(point, normal, Math.floor(5 + force / 5000));
      this.particleSystem.spawnDebris(point, normal, Math.floor(3 + force / 10000), a.isPlayer ? 0xcc0000 : 0x555555);
      this.particleSystem.spawnSmoke(point, Math.floor(2 + force / 15000));
    }
    
    if (force > 15000) {
      this.particleSystem.spawnGlass(point, normal, Math.floor(force / 10000));
      this.crashEffects.createSlowMotion(0.15, 0.3);
    }
    
    if (!a.isPlayer && b.isPlayer) {
      if (b.damage.health <= 0) {
        this.hud.recordDestruction();
      }
    }
    
    if (a.isPlayer && !b.isPlayer) {
      if (a.damage.health <= 0) {
        this.hud.recordDestruction();
      }
    }
  }
  
  createDamageFlash() {
    // Screen flash effect handled by CSS or post-processing
  }
  
  spawnSparks(position, normal, count) {
    this.particleSystem.spawnSparks(position, normal, count);
  }
  
  spawnDebris(position, normal, count, color) {
    this.particleSystem.spawnDebris(position, normal, count, color);
  }
  
  spawnSmoke(position, count) {
    this.particleSystem.spawnSmoke(position, count);
  }
  
  spawnGlass(position, normal, count) {
    this.particleSystem.spawnGlass(position, normal, count);
  }
  
  cameraShake(intensity, duration) {
    this.crashEffects.cameraShake(intensity, duration);
  }
  
  createSlowMotion(factor, duration) {
    this.crashEffects.createSlowMotion(factor, duration);
  }
  
  resize() {
    this.renderer.resize(window.innerWidth, window.innerHeight);
    this.cameraController.camera.aspect = window.innerWidth / window.innerHeight;
    this.cameraController.camera.updateProjectionMatrix();
  }
  
  dispose() {
    this.gameLoop.stop();
    
    this.playerVehicle.dispose();
    this.trafficAI.dispose();
    this.world.dispose();
    this.particleSystem.dispose();
    this.audioManager.dispose();
    this.playerController.dispose();
    this.renderer.dispose();
    
    this.sceneManager.dispose();
  }
}
