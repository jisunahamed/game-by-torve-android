import * as THREE from 'three';

export class AudioManager {
  constructor(options = {}) {
    this.masterVolume = options.masterVolume || 0.8;
    this.sfxVolume = options.sfxVolume || 0.8;
    this.engineVolume = options.engineVolume || 0.8;
    
    this.audioContext = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.engineGain = null;
    
    this.sounds = new Map();
    this.buffers = new Map();
    this.playingSources = new Map();
    
    this.engineSource = null;
    this.engineGainNode = null;
    this.engineFilter = null;
    this.enginePlaying = false;
    
    this.tireScreechSource = null;
    this.tireScreechGain = null;
    this.tireScreechPlaying = false;
    
    this.nitroSource = null;
    this.nitroGain = null;
    this.nitroPlaying = false;
    
    this.listenerPosition = { x: 0, y: 0, z: 0 };
    this.listenerOrientation = { x: 0, y: 0, z: -1 };
    
    this.initAudioContext();
    this.generateProceduralSounds();
  }
  
  initAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      
      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.audioContext.destination);
      
      this.sfxGain = this.audioContext.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);
      
      this.engineGain = this.audioContext.createGain();
      this.engineGain.gain.value = this.engineVolume;
      this.engineGain.connect(this.masterGain);
      
      this.engineFilter = this.audioContext.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 800;
      this.engineFilter.connect(this.engineGain);
      
      this.tireScreechGain = this.audioContext.createGain();
      this.tireScreechGain.gain.value = 0;
      this.tireScreechGain.connect(this.sfxGain);
      
      this.nitroGain = this.audioContext.createGain();
      this.nitroGain.gain.value = 0;
      this.nitroGain.connect(this.engineGain);
      
    } catch (e) {
      console.warn('Web Audio API not supported:', e);
    }
  }
  
  generateProceduralSounds() {
    if (!this.audioContext) return;
    
    this.createEngineSound();
    this.createTireScreechSound();
    this.createCollisionSound();
    this.createGlassBreakSound();
    this.createMetalCrunchSound();
    this.createDebrisSound();
    this.createNitroSound();
  }
  
  createEngineSound() {
    const sampleRate = this.audioContext.sampleRate;
    const duration = 2;
    const length = sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const baseFreq = 80;
      const harmonics = [1, 2, 3, 4, 5, 6];
      let sample = 0;
      
      harmonics.forEach((h, idx) => {
        const freq = baseFreq * h;
        const amplitude = 1 / (h * h) * 0.3;
        sample += Math.sin(2 * Math.PI * freq * t) * amplitude;
      });
      
      const modulation = 1 + 0.3 * Math.sin(2 * Math.PI * 15 * t);
      sample *= modulation * 0.1;
      
      data[i] = sample;
    }
    
    this.buffers.set('engine', buffer);
  }
  
  createTireScreechSound() {
    const sampleRate = this.audioContext.sampleRate;
    const duration = 1;
    const length = sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const freq = 2000 + Math.sin(t * 50) * 500;
      const envelope = Math.exp(-t * 3);
      data[i] = Math.sin(2 * Math.PI * freq * t) * envelope * 0.2;
    }
    
    this.buffers.set('tireScreech', buffer);
  }
  
  createCollisionSound() {
    const sampleRate = this.audioContext.sampleRate;
    const duration = 0.5;
    const length = sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 10);
      const noise = (Math.random() * 2 - 1) * envelope;
      const tone = Math.sin(2 * Math.PI * 150 * t) * envelope * 0.5;
      data[i] = (noise + tone) * 0.3;
    }
    
    this.buffers.set('collision', buffer);
  }
  
  createGlassBreakSound() {
    const sampleRate = this.audioContext.sampleRate;
    const duration = 0.3;
    const length = sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 20);
      const noise = (Math.random() * 2 - 1) * envelope;
      data[i] = noise * 0.4;
    }
    
    this.buffers.set('glassBreak', buffer);
  }
  
  createMetalCrunchSound() {
    const sampleRate = this.audioContext.sampleRate;
    const duration = 0.4;
    const length = sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 8);
      const noise = (Math.random() * 2 - 1) * envelope;
      const lowTone = Math.sin(2 * Math.PI * 80 * t) * envelope * 0.3;
      data[i] = (noise + lowTone) * 0.35;
    }
    
    this.buffers.set('metalCrunch', buffer);
  }
  
  createDebrisSound() {
    const sampleRate = this.audioContext.sampleRate;
    const duration = 0.6;
    const length = sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const envelope = Math.exp(-t * 5);
      const noise = (Math.random() * 2 - 1) * envelope;
      data[i] = noise * 0.25;
    }
    
    this.buffers.set('debris', buffer);
  }
  
  createNitroSound() {
    const sampleRate = this.audioContext.sampleRate;
    const duration = 2;
    const length = sampleRate * duration;
    const buffer = this.audioContext.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const noise = (Math.random() * 2 - 1) * 0.1;
      const whistle = Math.sin(2 * Math.PI * 2000 * t) * 0.05 * Math.exp(-t * 0.5);
      data[i] = noise + whistle;
    }
    
    this.buffers.set('nitro', buffer);
  }
  
  playSound(name, options = {}) {
    if (!this.audioContext || !this.buffers.has(name)) return null;
    
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    
    const buffer = this.buffers.get(name);
    const source = this.audioContext.createBufferSource();
    source.buffer = buffer;
    source.loop = options.loop || false;
    
    const gain = this.audioContext.createGain();
    gain.gain.value = (options.volume || 1) * this.sfxVolume;
    
    if (options.position) {
      const panner = this.audioContext.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 1;
      panner.maxDistance = 100;
      panner.rolloffFactor = 1;
      panner.positionX.value = options.position.x;
      panner.positionY.value = options.position.y;
      panner.positionZ.value = options.position.z;
      
      source.connect(panner);
      panner.connect(gain);
    } else {
      source.connect(gain);
    }
    
    gain.connect(this.sfxGain);
    
    source.start(this.audioContext.currentTime + (options.delay || 0));
    
    if (!options.loop) {
      source.onended = () => {
        gain.disconnect();
        panner?.disconnect();
        source.disconnect();
      };
    }
    
    return { source, gain, panner: options.position ? gain.input : null };
  }
  
  startEngine(rpm = 800) {
    if (!this.audioContext || this.enginePlaying) return;
    
    const buffer = this.buffers.get('engine');
    this.engineSource = this.audioContext.createBufferSource();
    this.engineSource.buffer = buffer;
    this.engineSource.loop = true;
    
    this.engineGainNode = this.audioContext.createGain();
    this.engineGainNode.gain.value = 0;
    
    this.engineFilter.frequency.value = 200 + rpm * 0.1;
    
    this.engineSource.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGainNode);
    this.engineGainNode.connect(this.engineGain);
    
    this.engineSource.start();
    this.enginePlaying = true;
    
    this.fadeEngineVolume(0.3, 0.5);
  }
  
  updateEngine(rpm, throttle, speed) {
    if (!this.audioContext || !this.enginePlaying || !this.engineSource) return;
    
    const playbackRate = 0.5 + (rpm / 6500) * 1.5;
    this.engineSource.playbackRate.value = playbackRate;
    
    this.engineFilter.frequency.value = 200 + rpm * 0.15;
    
    const targetVolume = 0.2 + throttle * 0.6 + (speed / 50) * 0.2;
    this.engineGainNode.gain.value = THREE.MathUtils.lerp(this.engineGainNode.gain.value, targetVolume, 0.1);
  }
  
  fadeEngineVolume(target, time) {
    if (!this.engineGainNode) return;
    const currentTime = this.audioContext.currentTime;
    this.engineGainNode.gain.setTargetAtTime(target, currentTime, time);
  }
  
  stopEngine() {
    if (!this.enginePlaying || !this.engineSource) return;
    
    this.fadeEngineVolume(0, 0.5);
    
    setTimeout(() => {
      if (this.engineSource) {
        this.engineSource.stop();
        this.engineSource.disconnect();
        this.engineSource = null;
      }
      if (this.engineGainNode) {
        this.engineGainNode.disconnect();
        this.engineGainNode = null;
      }
      this.enginePlaying = false;
    }, 500);
  }
  
  playTireScreech(intensity) {
    if (!this.audioContext) return;
    
    if (!this.tireScreechPlaying && intensity > 0.3) {
      const buffer = this.buffers.get('tireScreech');
      this.tireScreechSource = this.audioContext.createBufferSource();
      this.tireScreechSource.buffer = buffer;
      this.tireScreechSource.loop = true;
      this.tireScreechSource.connect(this.tireScreechGain);
      this.tireScreechSource.start();
      this.tireScreechPlaying = true;
    }
    
    if (this.tireScreechPlaying) {
      const targetGain = intensity * 0.5;
      this.tireScreechGain.gain.value = THREE.MathUtils.lerp(this.tireScreechGain.gain.value, targetGain, 0.2);
      
      if (intensity < 0.1) {
        this.stopTireScreech();
      }
    }
  }
  
  stopTireScreech() {
    if (!this.tireScreechPlaying || !this.tireScreechSource) return;
    
    this.tireScreechGain.gain.value = 0;
    this.tireScreechSource.stop();
    this.tireScreechSource.disconnect();
    this.tireScreechSource = null;
    this.tireScreechPlaying = false;
  }
  
  playNitro(active) {
    if (!this.audioContext) return;
    
    if (active && !this.nitroPlaying) {
      const buffer = this.buffers.get('nitro');
      this.nitroSource = this.audioContext.createBufferSource();
      this.nitroSource.buffer = buffer;
      this.nitroSource.loop = true;
      this.nitroSource.connect(this.nitroGain);
      this.nitroSource.start();
      this.nitroPlaying = true;
      this.nitroGain.gain.value = 0.3;
    } else if (!active && this.nitroPlaying) {
      this.nitroGain.gain.value = 0;
      this.nitroSource.stop();
      this.nitroSource.disconnect();
      this.nitroSource = null;
      this.nitroPlaying = false;
    }
  }
  
  playCollision(force, position) {
    const volume = Math.min(1, force / 50000);
    const soundType = force > 20000 ? 'metalCrunch' : 'collision';
    this.playSound(soundType, { volume, position });
    
    if (force > 15000) {
      this.playSound('glassBreak', { volume: volume * 0.5, position });
      this.playSound('debris', { volume: volume * 0.3, position });
    }
  }
  
  setMasterVolume(volume) {
    this.masterVolume = volume;
    if (this.masterGain) this.masterGain.gain.value = volume;
  }
  
  setSfxVolume(volume) {
    this.sfxVolume = volume;
    if (this.sfxGain) this.sfxGain.gain.value = volume;
  }
  
  setEngineVolume(volume) {
    this.engineVolume = volume;
    if (this.engineGain) this.engineGain.gain.value = volume;
  }
  
  updateListener(position, forward, up) {
    if (!this.audioContext) return;
    
    this.listenerPosition = position;
    this.listenerOrientation = forward;
    
    this.audioContext.listener.positionX.value = position.x;
    this.audioContext.listener.positionY.value = position.y;
    this.audioContext.listener.positionZ.value = position.z;
    
    this.audioContext.listener.forwardX.value = forward.x;
    this.audioContext.listener.forwardY.value = forward.y;
    this.audioContext.listener.forwardZ.value = forward.z;
    
    this.audioContext.listener.upX.value = up.x;
    this.audioContext.listener.upY.value = up.y;
    this.audioContext.listener.upZ.value = up.z;
  }
  
  dispose() {
    this.stopEngine();
    this.stopTireScreech();
    if (this.nitroPlaying) {
      this.nitroGain.gain.value = 0;
      this.nitroSource?.stop();
      this.nitroSource?.disconnect();
    }
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}