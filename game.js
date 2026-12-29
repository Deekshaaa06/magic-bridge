/* ============================================================================
 * MAGIC BRIDGE — Aethelgard Sky Adventure
 * Playable 2D Fantasy Puzzle-Platformer Prototype (Phase 1)
 * ============================================================================ */

(() => {
  'use strict';

  // ----------------------------- Constants ----------------------------------
  const WORLD_W = 1280;
  const WORLD_H = 720;
  const LOGICAL_H = 720;
  const GRAVITY = 1350;
  const MOVE_SPEED = 235;
  const JUMP_VEL = -520;
  const BOOST_VEL = -790;
  const PLAYER_W = 28;
  const PLAYER_H = 44;

  const ENERGY_PER_PX = 0.25;
  const MIN_BRIDGE_LEN = 26;
  const MAX_BRIDGE_LEN = 260;
  const MAX_SLOPE = 1.22; // ~50.6 deg max walkable angle
  const SNAP_RADIUS = 24;

  const FRAGILE_DURATION = 1.25;
  const FRAGILE_RESPAWN = 3.5;
  const PHASE_DURATION = 2.5;
  const PHASE_RESPAWN = 2.0;

  const COYOTE_TIME = 0.13;
  const JUMP_BUFFER = 0.13;
  const GROUND_ACCEL = 1850;
  const GROUND_FRICTION = 1650;
  const AIR_ACCEL = 1220;
  const AIR_DRAG = 260;
  const FALL_GRAVITY_MULT = 1.18;
  const MAX_FALL_SPEED = 900;
  const LEDGE_STEP_TOLERANCE = 10;
  const BRIDGE_THICKNESS = 12;
  const AETHER_REGEN_PER_SECOND = 1.25;
  const BRIDGE_DURATION = 18;

  // ----------------------------- Characters ---------------------------------
  const CHARACTERS = {
    witch: {
      id: 'witch',
      name: 'Lyra',
      role: 'WITCH',
      title: 'Moonbloom Witch',
      catalyst: 'Starlit Broom-Wand',
      accent: '#e2aaff',
      accentGlow: 'rgba(226, 130, 255, 0.85)',
      trail: 'rgba(218, 128, 255, 0.34)',
      sparkle: '#e8a8ff',
      beam: 'rgba(232, 160, 255, 0.34)',
      dot: '#d98cff',
    },
    wizard: {
      id: 'wizard',
      name: 'Aldric',
      role: 'WIZARD',
      title: 'Starweave Wizard',
      catalyst: 'Arcane Oak Staff',
      accent: '#7ce8ff',
      accentGlow: 'rgba(91, 220, 255, 0.85)',
      trail: 'rgba(91, 215, 255, 0.32)',
      sparkle: '#ffd479',
      beam: 'rgba(130, 240, 255, 0.34)',
      dot: '#5cd8ff',
    },
  };

  function loadSelectedChar() {
    try {
      const saved = localStorage.getItem('magicBridgeChar_v1');
      if (saved === 'witch' || saved === 'wizard') return saved;
    } catch {}
    return 'witch';
  }

  function saveSelectedChar(id) {
    try {
      localStorage.setItem('magicBridgeChar_v1', id);
    } catch {}
  }

  function formatHeroText(text) {
    const hero = CHARACTERS[selectedChar] || CHARACTERS.witch;
    return text
      .replaceAll('Lyra', hero.name)
      .replaceAll('Lumen Staff', hero.catalyst)
      .replaceAll('her master’s', hero.id === 'witch' ? 'her master’s' : 'his master’s')
      .replaceAll('Between her', hero.id === 'witch' ? 'Between her' : 'Between him');
  }

  // ----------------------------- Level Data (Single-Screen 1280x720) --------
  const LEVELS = [
    {
      id: 0,
      numeral: 'I',
      name: 'Magical Training Room',
      actLabel: 'LEVEL 1 OF 3',
      biome: 'dawn',
      worldW: WORLD_W,
      worldH: WORLD_H,
      maxEnergy: 120,
      starThresholds: [1, 30, 55],
      story:
        'Welcome to the Magical Training Room. Practice A and D or the arrow keys to move, ' +
        'press Space or W to jump, and drag or press B to weave a bridge. The short course ' +
        'has no rifts or fragile platforms, so take your time and learn how Aether is spent.',
      completionStory:
        'The Training Beacon shines! Your movement, jumping, and bridge skills are ready, ' +
        'and the first real journey beyond the training room now awaits.',
      mechanics: [
        { label: 'A/D or Arrows — Move', kind: '' },
        { label: 'Space/W — Jump', kind: 'gold' },
        { label: 'B or Drag — Magic Bridge', kind: '' },
        { label: '◆ Collect Shards to Restore Aether', kind: 'gold' },
      ],
      spawn: { x: 108, y: 476 },
      platforms: [
        // Beginner start platform
        { id: 'l1_i1', type: 'island', x: 42, y: 520, w: 220, h: 170, rune: true, arch: true, isStart: true },
        // Short stepping stones keep the first bridge practical
        { id: 'l1_s1', type: 'stone', x: 330, y: 500, w: 90, h: 28 },
        { id: 'l1_s2', type: 'stone', x: 520, y: 500, w: 90, h: 28 },
        // Wide rest platform
        { id: 'l1_i2', type: 'island', x: 650, y: 520, w: 170, h: 170, rune: true, crystal: true, waystone: true },
        // Final stepping stone
        { id: 'l1_s3', type: 'stone', x: 915, y: 500, w: 90, h: 28 },
        // Safe destination beacon
        { id: 'l1_goal', type: 'island', x: 1080, y: 520, w: 160, h: 170, rune: true, isGoal: true, crystal: true },
      ],
      shards: [
        { x: 375, y: 455, value: 16 },
        { x: 735, y: 465, value: 16 },
        { x: 1120, y: 470, value: 16 },
      ],
      rifts: [],
      goal: { x: 1160, y: 520 },
      destination: { x: 1160, y: 520, label: 'DESTINATION BEACON' },
    },
    {
      id: 1,
      numeral: 'II',
      name: 'Shifting Stage',
      actLabel: 'LEVEL 2 OF 3',
      biome: 'mist',
      worldW: WORLD_W,
      worldH: WORLD_H,
      maxEnergy: 96,
      starThresholds: [1, 25, 45],
      timeLimit: 90,
      story:
        'Enter the Shifting Stage, where rune platforms slide across mist currents and changed ' +
        'spacing alters every bridge. Watch one complete movement cycle, choose a safe crossing ' +
        'moment, and avoid the moving saws and pulse orbs. Multiple gaps require careful Aether planning.',
      completionStory:
        'The Shifting Stage settles into perfect balance. Your timing and bridge judgment unlock ' +
        'the path toward the Celestial Spire.',
      mechanics: [
        { label: '⇄ Observe Before Moving', kind: 'gold' },
        { label: '✦ Place Bridges at Safe Width', kind: '' },
        { label: '⚡ Time Fragile Platforms', kind: 'warn' },
        { label: '◷ 90 Second Countdown', kind: 'warn' },
        { label: '◆ Avoid Moving Saws and Orbs', kind: 'warn' },
      ],
      spawn: { x: 98, y: 476 },
      platforms: [
        // Start Platform
        { id: 'l2_i1', type: 'island', x: 42, y: 520, w: 154, h: 135, rune: true, arch: true, isStart: true },
        // Horizontal shifting platform
        { id: 'l2_d1', type: 'drift', x: 248, y: 500, w: 74, h: 24, axis: 'x', amp: 56, speed: 0.82, phase: 0 },
        // Mid Island
        { id: 'l2_i2', type: 'island', x: 415, y: 480, w: 118, h: 165, rune: true, waterfall: true, crystal: true, waystone: true },
        // Vertical shifting platform
        { id: 'l2_d2', type: 'drift', x: 585, y: 452, w: 78, h: 24, axis: 'y', amp: 58, speed: 0.72, phase: 1.1 },
        // Short static bridge anchor
        { id: 'l2_s1', type: 'stone', x: 682, y: 430, w: 54, h: 28 },
        // Fragile Sigil 1
        { id: 'l2_f1', type: 'fragile', x: 720, y: 450, w: 68, h: 22 },
        // Wide crossing relay
        { id: 'l2_s2', type: 'stone', x: 806, y: 438, w: 48, h: 28 },
        // Fragile Sigil 2
        { id: 'l2_f2', type: 'fragile', x: 868, y: 422, w: 66, h: 22 },
        // Final short relay
        { id: 'l2_s3', type: 'stone', x: 1002, y: 404, w: 52, h: 28 },
        // Destination Platform
        { id: 'l2_goal', type: 'island', x: 1090, y: 320, w: 150, h: 290, rune: true, isGoal: true, waterfall: true, crystal: true },
      ],
      obstacles: [
        { id: 'l2_o1', kind: 'saw', x: 344, y: 458, w: 34, h: 34, axis: 'y', baseX: 344, baseY: 458, amp: 46, speed: 1.25, phase: 0.2 },
        { id: 'l2_o2', kind: 'orb', x: 635, y: 420, w: 30, h: 30, axis: 'x', baseX: 635, baseY: 420, amp: 38, speed: 1.05, phase: 1.4 },
        { id: 'l2_o3', kind: 'saw', x: 920, y: 404, w: 36, h: 36, axis: 'y', baseX: 920, baseY: 404, amp: 54, speed: 1.18, phase: 2.2 },
      ],
      shards: [
        { x: 300, y: 445, value: 18 },
        { x: 624, y: 385, value: 18 },
        { x: 946, y: 350, value: 18 },
      ],
      rifts: [],
      goal: { x: 1170, y: 320 },
      destination: { x: 1170, y: 320, label: 'SHIFTING STAGE EXIT' },
    },
    {
      id: 2,
      numeral: 'III',
      name: 'Enchanted Dark Kingdom',
      actLabel: 'LEVEL 3 OF 3',
      biome: 'darkKingdom',
      worldW: WORLD_W,
      worldH: WORLD_H,
      maxEnergy: 68,
      starThresholds: [1, 16, 28],
      timeLimit: 120,
      story:
        'Beyond the shifting mist lies the Enchanted Dark Kingdom, a forbidden realm of black ' +
        'floating citadels and violet magical barriers. Read the wide gaps, route around every ' +
        'barrier, conserve only 68 Aether, time rotating and disappearing platforms, break the Guardian seals with magical bridges, and enter the Final Portal.',
      completionStory:
        'The dark kingdom awakens beneath the Heart Crystal! Its wards fall silent, revealing ' +
        'the restored Great Causeway and the end of the journey.',
      mechanics: [
        { label: '◆ 68 Aether — Plan Every Bridge', kind: 'gold' },
        { label: '◇ Magical Barriers Block Routes', kind: 'warn' },
        { label: '◌ Platforms Disappear and Reappear', kind: 'warn' },
        { label: '↻ Rotating Platforms and Moving Traps', kind: 'warn' },
        { label: '♛ Defeat the Guardian and Open the Portal', kind: 'warn' },
        { label: '◷ 120 Second Final Challenge', kind: 'warn' },
      ],
      spawn: { x: 88, y: 504 },
      platforms: [
        // Start Platform
        { id: 'l3_i1', type: 'island', x: 42, y: 548, w: 150, h: 125, rune: true, arch: true, crystal: true, isStart: true },
        { id: 'l3_b1', type: 'boost', x: 148, y: 536, w: 44, h: 12 },
        // Wide Gap 1 relay
        { id: 'l3_d1', type: 'drift', x: 286, y: 502, w: 66, h: 24, axis: 'x', amp: 42, speed: 0.94, phase: 0 },
        { id: 'l3_p1', type: 'phase', x: 350, y: 476, w: 58, h: 22, phaseOffset: 0 },
        { id: 'l3_s1', type: 'stone', x: 420, y: 458, w: 72, h: 28 },
        // Middle dark citadel
        { id: 'l3_i2', type: 'island', x: 560, y: 475, w: 132, h: 190, rune: true, waystone: true, crystal: true, waterfall: true },
        // Rotating relay platform
        { id: 'l3_r1', type: 'rotating', x: 640, y: 438, w: 82, h: 18, axis: 'y', amp: 24, speed: 1.05, phase: 0.6 },
        // Vertical drift and fragile crossing
        { id: 'l3_d2', type: 'drift', x: 724, y: 430, w: 70, h: 24, axis: 'y', amp: 52, speed: 0.82, phase: 1.2 },
        { id: 'l3_p2', type: 'phase', x: 790, y: 420, w: 54, h: 22, phaseOffset: 1.25 },
        { id: 'l3_f1', type: 'fragile', x: 842, y: 414, w: 64, h: 22 },
        // Final platform and Heart Crystal
        { id: 'l3_s2', type: 'stone', x: 970, y: 390, w: 58, h: 28 },
        { id: 'l3_goal', type: 'island', x: 1080, y: 355, w: 160, h: 270, rune: true, isGoal: true, crystal: true, waterfall: true },
      ],
      shards: [
        { x: 455, y: 402, value: 20 },
        { x: 760, y: 350, value: 20 },
        { x: 1000, y: 338, value: 20 },
      ],
      rifts: [
        { x: 385, y: 548, r: 52 },
        { x: 810, y: 330, r: 46 },
      ],
      guardian: { x: 1160, y: 355, radius: 58, health: 3 },
      barriers: [
        { id: 'l3_ba1', x: 508, y: 306, w: 18, h: 156, axis: 'y', baseX: 508, baseY: 306, amp: 34, speed: 0.65, phase: 0.4 },
        { id: 'l3_ba2', x: 902, y: 292, w: 18, h: 170, axis: 'y', baseX: 902, baseY: 292, amp: 42, speed: 0.72, phase: 1.8 },
      ],
      obstacles: [
        { id: 'l3_o1', kind: 'saw', x: 320, y: 420, w: 34, h: 34, axis: 'y', baseX: 320, baseY: 420, amp: 48, speed: 1.18, phase: 0.2 },
        { id: 'l3_o2', kind: 'orb', x: 695, y: 360, w: 32, h: 32, axis: 'x', baseX: 695, baseY: 360, amp: 62, speed: 0.88, phase: 1.3 },
        { id: 'l3_o3', kind: 'saw', x: 934, y: 360, w: 36, h: 36, axis: 'y', baseX: 934, baseY: 360, amp: 58, speed: 1.28, phase: 2.1 },
      ],
      goal: { x: 1160, y: 355 },
      destination: { x: 1160, y: 355, label: 'HEART CRYSTAL' },
    },
  ];

  // Biome visual palettes
  const BIOMES = {
    dawn: {
      skyTop: '#245896',
      skyMid: '#68a9d6',
      skyBot: '#f8d7a4',
      cloudLight: 'rgba(255, 248, 232, 0.88)',
      cloudShade: 'rgba(195, 198, 224, 0.5)',
      farIsland: 'rgba(84, 114, 152, 0.42)',
      midIsland: 'rgba(72, 102, 128, 0.62)',
      grassTop: '#6fd38a',
      grassSide: '#3a9b68',
      stoneTop: '#a69888',
      stoneMid: '#7c6e64',
      stoneDeep: '#4c4242',
      accent: '#5be9ff',
      accentWarm: '#ffd479',
      runeGlow: '#82f3ff',
      waterfall: 'rgba(170, 238, 255, 0.65)',
      starsAlpha: 0.15,
    },
    mist: {
      skyTop: '#0d2c3c',
      skyMid: '#1f5e6e',
      skyBot: '#7ec4b5',
      cloudLight: 'rgba(205, 240, 234, 0.65)',
      cloudShade: 'rgba(54, 116, 122, 0.45)',
      farIsland: 'rgba(24, 72, 82, 0.48)',
      midIsland: 'rgba(30, 82, 92, 0.68)',
      grassTop: '#56c29d',
      grassSide: '#2c7e6f',
      stoneTop: '#7c9296',
      stoneMid: '#51666e',
      stoneDeep: '#2e3f47',
      accent: '#63ffd4',
      accentWarm: '#ffcf70',
      runeGlow: '#8fffdf',
      waterfall: 'rgba(155, 255, 230, 0.55)',
      starsAlpha: 0.45,
    },
    darkKingdom: {
      skyTop: '#050616',
      skyMid: '#17152f',
      skyBot: '#49305f',
      cloudLight: 'rgba(130, 116, 172, 0.42)',
      cloudShade: 'rgba(22, 18, 48, 0.72)',
      farIsland: 'rgba(34, 25, 60, 0.72)',
      midIsland: 'rgba(56, 38, 82, 0.82)',
      grassTop: '#8c67bd',
      grassSide: '#4d356f',
      stoneTop: '#69617f',
      stoneMid: '#41394f',
      stoneDeep: '#201c2d',
      accent: '#b887ff',
      accentWarm: '#ff86ca',
      runeGlow: '#d2a7ff',
      waterfall: 'rgba(201, 169, 255, 0.46)',
      starsAlpha: 1,
    },
    aurora: {
      skyTop: '#0b0e2e',
      skyMid: '#1f235c',
      skyBot: '#563c7c',
      cloudLight: 'rgba(165, 145, 222, 0.48)',
      cloudShade: 'rgba(42, 34, 88, 0.5)',
      farIsland: 'rgba(34, 28, 72, 0.58)',
      midIsland: 'rgba(48, 38, 92, 0.72)',
      grassTop: '#76e0d4',
      grassSide: '#3a7c8c',
      stoneTop: '#7d72a6',
      stoneMid: '#52497a',
      stoneDeep: '#2c264a',
      accent: '#7df4ff',
      accentWarm: '#ff96d4',
      runeGlow: '#b5f9ff',
      waterfall: 'rgba(180, 235, 255, 0.58)',
      starsAlpha: 0.95,
    },
  };

  // ----------------------------- Procedural Audio ---------------------------
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    tone(freq, dur = 0.22, type = 'sine', gain = 0.08, delay = 0, slideTo = null) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    playJump() {
      this.tone(240, 0.16, 'triangle', 0.06, 0, 420);
    }

    playBoost() {
      this.tone(280, 0.34, 'sine', 0.09, 0, 860);
      this.tone(420, 0.28, 'triangle', 0.05, 0.04, 1180);
    }

    playWeaveBridge() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => this.tone(n, 0.38, 'sine', 0.055, i * 0.045));
    }

    playUndo() {
      this.tone(660, 0.16, 'sine', 0.05, 0, 390);
    }

    playDeny() {
      this.tone(180, 0.16, 'sawtooth', 0.045, 0, 120);
    }

    playShard() {
      this.tone(880, 0.25, 'sine', 0.075, 0);
      this.tone(1318.5, 0.32, 'triangle', 0.055, 0.055);
    }

    playCrack() {
      this.tone(140, 0.18, 'triangle', 0.065, 0, 75);
      this.tone(210, 0.1, 'square', 0.025, 0.04, 95);
    }

    playShatter() {
      this.tone(110, 0.28, 'sawtooth', 0.04, 0, 48);
    }

    playRespawn() {
      this.tone(330, 0.26, 'sine', 0.05, 0, 220);
      this.tone(440, 0.26, 'sine', 0.04, 0.12, 554);
    }

    playVictory() {
      const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
      chord.forEach((n, i) => this.tone(n, 0.72, 'triangle', 0.07, i * 0.075));
    }
  }

  const sfx = new SoundEngine();

  // ----------------------------- Storage ------------------------------------
  function loadProgress() {
    try {
      const raw = localStorage.getItem('magicBridgeProgress_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          stars: Array.isArray(parsed.stars) ? parsed.stars.slice(0, 3).map((n) => clamp(Number(n) || 0, 0, 3)) : [0, 0, 0],
          bestEnergy: Array.isArray(parsed.bestEnergy) ? parsed.bestEnergy.slice(0, 3).map((n) => Math.max(0, Number(n) || 0)) : [0, 0, 0],
          shardsFound: Array.isArray(parsed.shardsFound) ? parsed.shardsFound.slice(0, 3).map((n) => Math.max(0, Number(n) || 0)) : [0, 0, 0],
        };
      }
    } catch {}
    return { stars: [0, 0, 0], bestEnergy: [0, 0, 0], shardsFound: [0, 0, 0] };
  }

  function saveProgress(prog) {
    try {
      localStorage.setItem('magicBridgeProgress_v1', JSON.stringify(prog));
    } catch {}
  }

  const progress = loadProgress();

  // ----------------------------- DOM Refs -----------------------------------
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const hud = document.getElementById('hud');
  const hintBar = document.getElementById('hintBar');
  const trainingGuide = document.getElementById('trainingGuide');
  const toastEl = document.getElementById('toast');

  const hudLevelNum = document.getElementById('hudLevelNum');
  const hudLevelName = document.getElementById('hudLevelName');
  const hudHeroDot = document.getElementById('hudHeroDot');
  const hudHeroRole = document.getElementById('hudHeroRole');
  const hudHeroName = document.getElementById('hudHeroName');
  const hudEnergyCard = document.getElementById('hudEnergyCard');
  const hudEnergyNow = document.getElementById('hudEnergyNow');
  const hudEnergyMax = document.getElementById('hudEnergyMax');
  const hudEnergyBar = document.getElementById('hudEnergyBar');
  const hudEnergyPreview = document.getElementById('hudEnergyPreview');
  const hudEnergySub = document.getElementById('hudEnergySub');
  const hudShards = document.getElementById('hudShards');
  const hudCountdown = document.getElementById('hudCountdown');
  const hudCountdownValue = document.getElementById('hudCountdownValue');

  const btnOverview = document.getElementById('btnOverview');
  const btnCast = document.getElementById('btnCast');
  const btnUndo = document.getElementById('btnUndo');
  const btnClear = document.getElementById('btnClear');
  const btnRestart = document.getElementById('btnRestart');
  const btnMute = document.getElementById('btnMute');
  const muteIcon = document.getElementById('muteIcon');
  const btnPause = document.getElementById('btnPause');
  const btnResume = document.getElementById('btnResume');
  const btnPauseRestart = document.getElementById('btnPauseRestart');

  const homeOverlay = document.getElementById('homeOverlay');
  const instructionsOverlay = document.getElementById('instructionsOverlay');
  const exitOverlay = document.getElementById('exitOverlay');
  const titleOverlay = document.getElementById('titleOverlay');
  const storyOverlay = document.getElementById('storyOverlay');
  const completeOverlay = document.getElementById('completeOverlay');
  const victoryOverlay = document.getElementById('victoryOverlay');
  const pauseOverlay = document.getElementById('pauseOverlay');

  const btnStartGame = document.getElementById('btnStartGame');
  const btnInstructions = document.getElementById('btnInstructions');
  const btnExit = document.getElementById('btnExit');
  const btnCloseInstructions = document.getElementById('btnCloseInstructions');
  const btnReturnFromExit = document.getElementById('btnReturnFromExit');
  const btnBackHome = document.getElementById('btnBackHome');
  const btnPlay = document.getElementById('btnPlay');
  const btnStoryStart = document.getElementById('btnStoryStart');
  const btnReplayLevel = document.getElementById('btnReplayLevel');
  const btnNextLevel = document.getElementById('btnNextLevel');
  const btnReturnTitle = document.getElementById('btnReturnTitle');

  // ----------------------------- Game State ---------------------------------
  let mode = 'home'; // 'home' | 'instructions' | 'exit' | 'title' | 'story' | 'playing' | 'paused' | 'complete' | 'victory'
  let lanterns = [];
  let shootingStars = [];
  let shootingTimer = 1.6;
  let selectedChar = loadSelectedChar();
  let hoveredChar = null;
  let levelIndex = 0;
  let levelDef = LEVELS[0];
  let biome = BIOMES.dawn;

  let platforms = [];
  let bridges = [];
  let shards = [];
  let rifts = [];
  let movingObstacles = [];
  let magicalBarriers = [];
  let energyCollectibles = [];
  let particles = [];
  let magicRings = [];
  let clouds = [];
  let starsBg = [];
  let motes = [];
  let cloakTrail = [];
  let bridgeSeq = 1;

  let energy = 100;
  let maxEnergy = 100;
  let overviewMode = false;
  let screenShake = 0;
  let time = 0;
  let toastTimer = 0;
  let countdownRemaining = 0;
  let countdownActive = false;
  let countdownLastSecond = -1;
  let guardianHealth = 0;
  let guardianActive = false;
  let portalUnlocked = false;
  let guardianHitCooldown = 0;

  let player = {
    x: 100,
    y: 400,
    w: PLAYER_W,
    h: PLAYER_H,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    standingPlatform: null,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    animTime: 0,
    boostCooldown: 0,
    invulnTimer: 0,
    casting: false,
    autoCastTimer: 0,
    scaleX: 1,
    scaleY: 1,
  };

  let checkpoint = { x: 100, y: 400 };

  let cam = { x: 0, y: 0, zoom: 1 };
  let view = { w: 1280, h: 720, scale: 1 };

  // Input state
  const keys = { left: false, right: false, jump: false };
  const pointer = {
    screenX: 0,
    screenY: 0,
    worldX: 0,
    worldY: 0,
    dragging: false,
    startX: 0,
    startY: 0,
    endX: 0,
    endY: 0,
    snappedStart: false,
    snappedEnd: false,
    valid: false,
    reason: '',
    cost: 0,
    length: 0,
  };

  // ----------------------------- Helpers ------------------------------------
  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  function boxesOverlap(a, b) {
    return a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y;
  }

  function getPlayerBounds() {
    return {
      x: player.x,
      y: player.y,
      w: player.w,
      h: player.h,
    };
  }

  function getPlatformBounds(p) {
    if (p.type === 'island') {
      return { x: p.x, y: p.y, w: p.w, h: p.h };
    }
    if (p.type === 'stone') {
      return { x: p.x, y: p.y, w: p.w, h: 52 };
    }
    return { x: p.x, y: p.y, w: p.w, h: p.h };
  }

  function isSolidPlatform(p) {
    if (p.type === 'boost' || p.type === 'broken') return false;
    if (p.type === 'fragile') return p.state !== 'broken';
    if (p.type === 'phase') return p.state !== 'broken';
    return p.type === 'island' || p.type === 'stone' || p.type === 'drift' || p.type === 'rotating';
  }

  function getBridgeBounds(b) {
    const left = Math.min(b.x1, b.x2);
    const right = Math.max(b.x1, b.x2);
    const top = Math.min(b.y1, b.y2) - 2;
    const bottom = Math.max(b.y1, b.y2) + BRIDGE_THICKNESS;
    return { x: left, y: top, w: right - left, h: bottom - top };
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function showToast(msg, dur = 2.1) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    toastTimer = dur;
  }

  function starStr(n) {
    return '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n));
  }

  function refreshTitleStars() {
    for (let i = 0; i < 3; i++) {
      const el = document.getElementById(`stars-${i}`);
      if (el) el.textContent = starStr(progress.stars[i] || 0);
    }

    document.querySelectorAll('.lvl-pill').forEach((button) => {
      const level = Number(button.dataset.level);
      const unlocked = level === 0 || Boolean(progress.stars[level - 1]);
      button.classList.toggle('locked', !unlocked);
      button.disabled = !unlocked;
      button.title = unlocked
        ? `Play ${LEVELS[level].name}`
        : `Complete ${LEVELS[level - 1].name} to unlock`;
    });
  }

  // ----------------------------- Ambient Scenery ----------------------------
  function buildAmbient() {
    lanterns = [];
    for (let i = 0; i < 14; i++) {
      lanterns.push({
        x: Math.random() * levelDef.worldW,
        y: 110 + Math.random() * (levelDef.worldH - 140),
        speed: 14 + Math.random() * 18,
        phase: Math.random() * Math.PI * 2,
        size: 4 + Math.random() * 4.5,
        warm: i % 2 === 0,
      });
    }
    clouds = [];
    for (let i = 0; i < 16; i++) {
      clouds.push({
        x: Math.random() * (levelDef.worldW + 600) - 300,
        y: 60 + Math.random() * 540,
        w: 140 + Math.random() * 210,
        h: 36 + Math.random() * 44,
        speed: 6 + Math.random() * 14,
        layer: i % 2, // 0 far, 1 mid
      });
    }

    starsBg = [];
    for (let i = 0; i < 110; i++) {
      starsBg.push({
        x: Math.random(),
        y: Math.random() * 0.78,
        r: 0.7 + Math.random() * 1.9,
        twinkle: Math.random() * Math.PI * 2,
      });
    }

    motes = [];
    for (let i = 0; i < 42; i++) {
      motes.push({
        x: Math.random() * levelDef.worldW,
        y: 120 + Math.random() * (levelDef.worldH - 180),
        r: 1.5 + Math.random() * 2.5,
        vx: (Math.random() - 0.5) * 18,
        vy: -8 - Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnParticles(x, y, count, color, opts = {}) {
    const speed = opts.speed ?? 120;
    const life = opts.life ?? 0.65;
    const gravity = opts.gravity ?? 90;
    const size = opts.size ?? 3.5;
    for (let i = 0; i < count; i++) {
      const ang = opts.angle !== undefined
        ? opts.angle + (Math.random() - 0.5) * (opts.spread ?? Math.PI * 2)
        : Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.75);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - (opts.upBias ?? 0),
        life: life * (0.6 + Math.random() * 0.6),
        maxLife: life,
        size: size * (0.6 + Math.random() * 0.8),
        color,
        gravity,
      });
    }
  }

  function spawnBridgeSparkles(b, color) {
    const steps = Math.max(8, Math.floor(b.length / 16));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = lerp(b.x1, b.x2, t);
      const y = lerp(b.y1, b.y2, t);
      spawnParticles(x, y, 2, color, { speed: 65, life: 0.55, gravity: -15, size: 3.2 });
    }
  }

  // ----------------------------- Level Loading ------------------------------
  function loadLevel(idx, showStoryModal = true) {
    levelIndex = clamp(idx, 0, LEVELS.length - 1);
    levelDef = LEVELS[levelIndex];
    biome = BIOMES[levelDef.biome];

    platforms = levelDef.platforms.map((p) => ({
      ...p,
      baseX: p.x,
      baseY: p.y,
      dx: 0,
      dy: 0,
      state: 'solid', // for fragile: solid | crumbling | broken
      stateTimer: p.type === 'phase' ? -(p.phaseOffset || 0) : 0,
      shakeOffset: 0,
      pulse: 0,
    }));

    shards = levelDef.shards.map((s) => ({
      ...s,
      collected: false,
      phase: Math.random() * Math.PI * 2,
    }));

    rifts = levelDef.rifts.map((r) => ({ ...r, phase: Math.random() * Math.PI * 2 }));
    energyCollectibles = [
      { x: levelDef.spawn.x + 205, y: levelDef.spawn.y - 70, value: 12, collected: false, phase: 0 },
      { x: levelDef.worldW * 0.5, y: levelDef.worldH * 0.48, value: 14, collected: false, phase: 1.7 },
      { x: levelDef.goal.x - 150, y: levelDef.goal.y - 145, value: 16, collected: false, phase: 3.1 },
    ];
    movingObstacles = (levelDef.obstacles || []).map((o) => ({
      ...o,
      baseX: o.baseX ?? o.x,
      baseY: o.baseY ?? o.y,
      dx: 0,
      dy: 0,
      hitCooldown: 0,
    }));
    magicalBarriers = (levelDef.barriers || []).map((barrier) => ({
      ...barrier,
      baseX: barrier.baseX ?? barrier.x,
      baseY: barrier.baseY ?? barrier.y,
      dx: 0,
      dy: 0,
    }));

    bridges = [];
    particles = [];
    magicRings = [];
    cloakTrail = [];
    overviewMode = false;
    btnOverview.classList.remove('active');

    maxEnergy = levelDef.maxEnergy;
    energy = maxEnergy;
    countdownRemaining = levelDef.timeLimit || 0;
    countdownActive = false;
    countdownLastSecond = -1;
    guardianHealth = levelDef.guardian ? levelDef.guardian.health : 0;
    guardianActive = Boolean(levelDef.guardian);
    portalUnlocked = !Boolean(levelDef.guardian);

    player.x = levelDef.spawn.x;
    player.y = levelDef.spawn.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.grounded = false;
    player.standingPlatform = null;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.boostCooldown = 0;
    player.invulnTimer = 0;
    player.casting = false;
    player.autoCastTimer = 0;
    player.scaleX = 1;
    player.scaleY = 1;
    guardianHitCooldown = 0;

    checkpoint = { x: levelDef.spawn.x, y: levelDef.spawn.y };
    pointer.dragging = false;

    buildAmbient();

    // Snap camera immediately
    cam.zoom = 1;
    cam.x = clamp(player.x + 180 - view.w / 2, 0, Math.max(0, levelDef.worldW - view.w));
    cam.y = clamp(player.y - view.h * 0.56, 0, Math.max(0, levelDef.worldH - view.h));

    updateHUD();

    if (showStoryModal) {
      openStoryModal();
    } else {
      setMode('playing');
      showToast(`${levelDef.name} — ${maxEnergy} Aether`, 2.0);
    }
  }

  function setMode(newMode) {
    mode = newMode;
    if (newMode === 'paused') {
      keys.left = false;
      keys.right = false;
      keys.jump = false;
      pointer.dragging = false;
    }
    homeOverlay.classList.toggle('hidden', mode !== 'home');
    instructionsOverlay.classList.toggle('hidden', mode !== 'instructions');
    exitOverlay.classList.toggle('hidden', mode !== 'exit');
    titleOverlay.classList.toggle('hidden', mode !== 'title');
    storyOverlay.classList.toggle('hidden', mode !== 'story');
    completeOverlay.classList.toggle('hidden', mode !== 'complete');
    victoryOverlay.classList.toggle('hidden', mode !== 'victory');
    pauseOverlay.classList.toggle('hidden', mode !== 'paused');
    if (mode === 'title') refreshTitleStars();

    const playingUI = mode === 'playing';
    hud.classList.toggle('hidden', !playingUI);
    hintBar.classList.toggle('hidden', !playingUI);
    trainingGuide.classList.toggle('hidden', !playingUI || levelIndex < 0 || levelIndex > 2);
    const hasCountdown = playingUI && Boolean(levelDef.timeLimit);
    hudCountdown.classList.toggle('hidden', !hasCountdown);
    if (hasCountdown) countdownActive = true;

    if (playingUI && levelIndex === 0) {
      trainingGuide.innerHTML = `
        <div class="training-guide-title">BRIDGE CREATION CHALLENGE</div>
        <div class="training-guide-row">
          <span><b>1</b> Move to a platform edge</span>
          <span><b>2</b> Press <kbd>B</kbd> or drag between platforms</span>
          <span><b>3</b> Cross to the Destination Beacon</span>
        </div>
        <div class="training-guide-energy">Watch your Aether: each bridge costs 0.25 per pixel. Press <kbd>Z</kbd> to undo and refund it.</div>`;
    } else if (playingUI && levelIndex === 1) {
      trainingGuide.innerHTML = `
        <div class="training-guide-title">SHIFTING STAGE CHALLENGE</div>
        <div class="training-guide-row">
          <span><b>1</b> Study the platforms and moving hazards</span>
          <span><b>2</b> Choose the shortest safe gap for each bridge</span>
          <span><b>3</b> Avoid saws and orbs before the 90-second limit</span>
        </div>
        <div class="training-guide-energy">Limited Aether is 96. Drift platforms cost 0; moving hazards knock you back. Fragile platforms crumble after landing.</div>`;
    } else if (playingUI && levelIndex === 2) {
      trainingGuide.innerHTML = `
        <div class="training-guide-title">DARK KINGDOM FINAL CHALLENGE</div>
        <div class="training-guide-row">
          <span><b>1</b> Create at least 3 bridges, keeping 8 Aether</span>
          <span><b>2</b> Approach the Guardian to break all 3 seals</span>
          <span><b>3</b> Enter the unlocked Final Portal</span>
        </div>
        <div class="training-guide-energy">Final countdown: 120 seconds. The Guardian requires 3 bridges and 8 remaining Aether. Then the portal opens.</div>`;
    }
  }

  function openStoryModal() {
    document.getElementById('storyAct').textContent = levelDef.actLabel;
    document.getElementById('storyTitle').textContent = levelDef.name;
    document.getElementById('storyText').textContent = formatHeroText(levelDef.story);
    const mechBox = document.getElementById('storyMechanics');
    mechBox.innerHTML = levelDef.mechanics
      .map((m) => `<span class="mech-chip ${m.kind}">${m.label}</span>`)
      .join('');
    setMode('story');
  }

  // ----------------------------- HUD Update ---------------------------------
  function updateHUD() {
    const hero = CHARACTERS[selectedChar] || CHARACTERS.witch;
    hudHeroDot.style.background = hero.dot;
    hudHeroDot.style.boxShadow = `0 0 12px ${hero.accentGlow}`;
    hudHeroRole.textContent = hero.role;
    hudHeroRole.style.color = hero.accent;
    hudHeroName.textContent = hero.name;

    hudLevelNum.textContent = `LEVEL ${levelIndex + 1}`;
    hudLevelName.textContent = levelDef.name;

    if (levelDef.timeLimit) {
      const total = Math.max(0, Math.ceil(countdownRemaining));
      const minutes = Math.floor(total / 60);
      const seconds = total % 60;
      hudCountdownValue.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      hudCountdown.classList.toggle('urgent', countdownActive && total <= 15);
    }

    const eInt = Math.max(0, Math.round(energy));
    hudEnergyNow.textContent = eInt;
    hudEnergyMax.textContent = `/${maxEnergy}`;

    const pct = clamp((energy / maxEnergy) * 100, 0, 100);
    hudEnergyBar.style.width = `${pct}%`;
    hudEnergyBar.classList.toggle('bonus', energy > maxEnergy);
    hudEnergyBar.classList.toggle('low', pct <= 35 && pct > 15 && energy <= maxEnergy);
    hudEnergyBar.classList.toggle('critical', pct <= 15);

    const star3 = levelDef.starThresholds[2];
    const autoHint = !pointer.dragging && mode === 'playing' ? findAutoBridgeTarget() : null;
    btnCast.classList.toggle('insufficient', Boolean(autoHint && !autoHint.affordable));

    if (pointer.dragging && pointer.cost > 0) {
      const previewPct = clamp((pointer.cost / maxEnergy) * 100, 0, pct);
      hudEnergyPreview.style.opacity = '1';
      hudEnergyPreview.style.width = `${previewPct}%`;
      hudEnergyPreview.style.left = `${Math.max(0, pct - previewPct)}%`;
      hudEnergyPreview.style.background = pointer.valid
        ? 'rgba(255, 224, 120, 0.78)'
        : 'rgba(255, 80, 110, 0.85)';

      if (pointer.cost > energy) {
        hudEnergySub.textContent = `Need ${Math.ceil(pointer.cost - energy)} more Aether — shorten span or Undo (Z)`;
        hudEnergySub.className = 'energy-sub warn';
      } else if (!pointer.valid) {
        hudEnergySub.textContent = pointer.reason || 'Adjust placement';
        hudEnergySub.className = 'energy-sub warn';
      } else {
        hudEnergySub.textContent = `After cast: ${Math.floor(energy - pointer.cost)} Aether left`;
        hudEnergySub.className = 'energy-sub';
      }
    } else if (autoHint && !autoHint.blocked && !autoHint.affordable) {
      hudEnergyPreview.style.opacity = '0';
      hudEnergySub.textContent = `Insufficient Aether (${autoHint.cost} needed) — Undo (Z) or find shard`;
      hudEnergySub.className = 'energy-sub warn';
    } else if (energy > maxEnergy) {
      hudEnergyPreview.style.opacity = '0';
      hudEnergySub.textContent = `✦ Bonus Shard Aether! (+${Math.round(energy - maxEnergy)})`;
      hudEnergySub.className = 'energy-sub bonus';
    } else if (energy < 35) {
      hudEnergyPreview.style.opacity = '0';
      hudEnergySub.textContent = 'Low energy! Use stones, Drift slabs or Z to refund';
      hudEnergySub.className = 'energy-sub warn';
    } else {
      hudEnergyPreview.style.opacity = '0';
      hudEnergySub.textContent = `✦ +${AETHER_REGEN_PER_SECOND}/sec · 3★ Goal: ${star3}+ left · ${bridges.length} bridge${bridges.length === 1 ? '' : 's'} · stability ${BRIDGE_DURATION}s`;
      hudEnergySub.className = 'energy-sub';
    }

    const got = shards.filter((s) => s.collected).length;
    hudShards.textContent = `${got}/${shards.length}`;
  }

  // ----------------------------- Coordinate Mapping (Single-Screen Fit) -----
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = window.innerWidth;
    const ch = window.innerHeight;
    canvas.width = Math.floor(cw * dpr);
    canvas.height = Math.floor(ch * dpr);
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;

    // Full-bleed sky dimensions + exact single-screen world fit
    view.canvasW = cw;
    view.canvasH = ch;
    view.fitScale = Math.min(cw / WORLD_W, ch / WORLD_H);
    view.offsetX = (cw - WORLD_W * view.fitScale) / 2;
    view.offsetY = (ch - WORLD_H * view.fitScale) / 2;
    view.scale = view.fitScale;
    view.w = WORLD_W;
    view.h = WORLD_H;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - view.offsetX) / view.fitScale,
      y: (sy - view.offsetY) / view.fitScale,
    };
  }

  // ----------------------------- Snap & Bridge Validation -------------------
  function snapPoint(x, y) {
    let best = { x, y, snapped: false, d: SNAP_RADIUS };
    // Snap to static island / stone / fragile top corners
    for (const p of platforms) {
      if (p.type === 'drift' || p.type === 'boost') continue;
      if (p.type === 'fragile' && p.state === 'broken') continue;
      if (p.type === 'phase' && p.state === 'broken') continue;
      const pts = [
        { x: p.x + 2, y: p.y },
        { x: p.x + p.w - 2, y: p.y },
      ];
      for (const pt of pts) {
        const d = dist(x, y, pt.x, pt.y);
        if (d < best.d) {
          best = { x: pt.x, y: pt.y, snapped: true, d };
        }
      }
      // Also softly snap onto top surface edge if hovering right above
      if (x >= p.x && x <= p.x + p.w && Math.abs(y - p.y) < 15) {
        const d = Math.abs(y - p.y);
        if (d < best.d) {
          best = { x, y: p.y, snapped: true, d };
        }
      }
    }
    // Snap to existing bridge endpoints
    for (const b of bridges) {
      for (const pt of [{ x: b.x1, y: b.y1 }, { x: b.x2, y: b.y2 }]) {
        const d = dist(x, y, pt.x, pt.y);
        if (d < best.d) {
          best = { x: pt.x, y: pt.y, snapped: true, d };
        }
      }
    }
    return best;
  }

  function evaluateBridgePreview() {
    const x1 = pointer.startX;
    const y1 = pointer.startY;
    const x2 = pointer.endX;
    const y2 = pointer.endY;

    const length = dist(x1, y1, x2, y2);
    const cost = Math.ceil(length * ENERGY_PER_PX);
    pointer.length = length;
    pointer.cost = cost;

    const adx = Math.abs(x2 - x1);
    const ady = Math.abs(y2 - y1);

    if (length < MIN_BRIDGE_LEN) {
      pointer.valid = false;
      pointer.reason = 'Too short';
      return;
    }
    if (length > MAX_BRIDGE_LEN) {
      pointer.valid = false;
      pointer.reason = 'Too long';
      return;
    }
    if (adx < 12 || ady / adx > MAX_SLOPE) {
      pointer.valid = false;
      pointer.reason = 'Too steep';
      return;
    }
    // Check Shadow Rifts
    for (const r of rifts) {
      if (distToSegment(r.x, r.y, x1, y1, x2, y2) < r.r + 6) {
        pointer.valid = false;
        pointer.reason = 'Blocked by Rift';
        return;
      }
    }
    for (const barrier of magicalBarriers) {
      if (distToSegment(
        barrier.x + barrier.w / 2,
        barrier.y + barrier.h / 2,
        x1,
        y1,
        x2,
        y2
      ) < barrier.w * 0.75 + 8) {
        pointer.valid = false;
        pointer.reason = 'Blocked by Magic Barrier';
        return;
      }
    }
    if (cost > energy) {
      pointer.valid = false;
      pointer.reason = 'Low Aether!';
      return;
    }

    pointer.valid = true;
    pointer.reason = '';
  }

  function spawnBridgeAppearFX(b) {
    const hero = CHARACTERS[selectedChar] || CHARACTERS.witch;
    spawnBridgeSparkles(b, hero.sparkle);
    spawnBridgeSparkles(b, biome.accent);
    spawnBridgeSparkles(b, '#fff3be');
    magicRings.push(
      { x: b.x1, y: b.y1, r: 6, maxR: 48, life: 0.52, maxLife: 0.52, color: hero.sparkle },
      { x: b.x2, y: b.y2, r: 6, maxR: 54, life: 0.58, maxLife: 0.58, color: biome.accent }
    );
    player.autoCastTimer = 0.36;
  }

  function findAutoBridgeTarget() {
    // Pick nearest static platform anchor near player
    let startPlat = player.standingPlatform && player.standingPlatform.type !== 'drift' && player.standingPlatform.type !== 'boost'
      ? player.standingPlatform
      : null;

    const px = player.x + player.w / 2;
    const py = player.y + player.h;

    if (!startPlat) {
      let bestDist = 140;
      for (const p of platforms) {
        if (p.type === 'drift' || p.type === 'boost') continue;
        if (p.type === 'fragile' && p.state === 'broken') continue;
        if (p.type === 'phase' && p.state === 'broken') continue;
        const edgeX = player.facing >= 0 ? p.x + p.w - 2 : p.x + 2;
        const d = dist(px, py, edgeX, p.y);
        if (d < bestDist) {
          bestDist = d;
          startPlat = p;
        }
      }
    }

    if (!startPlat) return null;

    const sx = player.facing >= 0 ? startPlat.x + startPlat.w - 2 : startPlat.x + 2;
    const sy = startPlat.y;

    let bestCandidate = null;
    let bestScore = Infinity;

    for (const target of platforms) {
      if (target === startPlat) continue;
      if (target.type === 'drift' || target.type === 'boost') continue;
      if (target.type === 'fragile' && target.state === 'broken') continue;
      if (target.type === 'phase' && target.state === 'broken') continue;

      const tx = player.facing >= 0 ? target.x + 2 : target.x + target.w - 2;
      const ty = target.y;

      // Must be in front of start anchor in the facing direction
      if (player.facing >= 0 && tx <= sx + MIN_BRIDGE_LEN * 0.5) continue;
      if (player.facing < 0 && tx >= sx - MIN_BRIDGE_LEN * 0.5) continue;

      const length = dist(sx, sy, tx, ty);
      if (length < MIN_BRIDGE_LEN || length > MAX_BRIDGE_LEN) continue;

      const adx = Math.abs(tx - sx);
      const ady = Math.abs(ty - sy);
      if (adx < 12 || ady / adx > MAX_SLOPE) continue;

      // Skip if an equivalent bridge already spans these anchors
      const exists = bridges.some((b) => {
        const d1 = dist(b.x1, b.y1, Math.min(sx, tx), sx < tx ? sy : ty);
        const d2 = dist(b.x2, b.y2, Math.max(sx, tx), sx < tx ? ty : sy);
        return d1 < 28 && d2 < 28;
      });
      if (exists) continue;

      let blocked = false;
      for (const r of rifts) {
        if (distToSegment(r.x, r.y, sx, sy, tx, ty) < r.r + 6) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        for (const barrier of magicalBarriers) {
          if (distToSegment(
            barrier.x + barrier.w / 2,
            barrier.y + barrier.h / 2,
            sx,
            sy,
            tx,
            ty
          ) < barrier.w * 0.75 + 8) {
            blocked = true;
            break;
          }
        }
      }

      const cost = Math.ceil(length * ENERGY_PER_PX);
      const score = length + (blocked ? 500 : 0);
      if (score < bestScore) {
        bestScore = score;
        bestCandidate = {
          x1: Math.min(sx, tx),
          y1: sx < tx ? sy : ty,
          x2: Math.max(sx, tx),
          y2: sx < tx ? ty : sy,
          length,
          cost,
          blocked,
          affordable: cost <= energy,
        };
      }
    }

    return bestCandidate;
  }

  function flashEnergyDeny() {
    hudEnergyCard.classList.remove('energy-deny');
    void hudEnergyCard.offsetWidth; // restart keyframe animation cleanly
    hudEnergyCard.classList.add('energy-deny');
  }

  function castAutoBridge() {
    if (mode !== 'playing') return;
    sfx.unlock();
    const target = findAutoBridgeTarget();
    if (!target) {
      sfx.playDeny();
      showToast('No gap ahead — turn around or drag with mouse', 1.6);
      return;
    }
    if (target.blocked) {
      sfx.playDeny();
      showToast('Blocked by Shadow Rift! Find another route', 1.6);
      return;
    }
    if (!target.affordable) {
      sfx.playDeny();
      flashEnergyDeny();
      showToast(`Not enough Aether! Need ${target.cost} — press Z to refund or grab a Shard`, 2.2);
      return;
    }

    const b = {
      id: bridgeSeq++,
      x1: target.x1,
      y1: target.y1,
      x2: target.x2,
      y2: target.y2,
      length: target.length,
      cost: target.cost,
      createdAt: time,
      stability: 1,
    };

    bridges.push(b);
    energy -= b.cost;
    sfx.playWeaveBridge();
    spawnBridgeAppearFX(b);
    screenShake = Math.max(screenShake, 4);
    updateHUD();
  }

  function commitBridge() {
    evaluateBridgePreview();
    if (!pointer.valid) {
      if (pointer.length >= MIN_BRIDGE_LEN) {
        sfx.playDeny();
        if (pointer.cost > energy) {
          flashEnergyDeny();
          showToast(`Insufficient Aether! Need ${pointer.cost} — shorten span or press Z to refund`, 2.2);
        } else {
          showToast(pointer.reason || 'Cannot weave bridge here', 1.4);
        }
      }
      return;
    }

    let { startX: x1, startY: y1, endX: x2, endY: y2 } = pointer;
    if (x2 < x1) {
      [x1, x2] = [x2, x1];
      [y1, y2] = [y2, y1];
    }

    const b = {
      id: bridgeSeq++,
      x1,
      y1,
      x2,
      y2,
      length: pointer.length,
      cost: pointer.cost,
      createdAt: time,
      stability: 1,
    };

    bridges.push(b);
    energy -= b.cost;
    sfx.playWeaveBridge();
    spawnBridgeAppearFX(b);
    screenShake = Math.max(screenShake, 3.5);
    updateHUD();
  }

  function undoLastBridge() {
    if (mode !== 'playing') return;
    if (bridges.length === 0) {
      showToast('No bridges to dissolve', 1.1);
      return;
    }
    const b = bridges.pop();
    energy += b.cost;
    sfx.playUndo();
    spawnBridgeSparkles(b, '#ffd479');
    showToast(`+${b.cost} Aether refunded`, 1.2);
    updateHUD();
  }

  function clearAllBridges() {
    if (mode !== 'playing' || bridges.length === 0) return;
    let refunded = 0;
    while (bridges.length) {
      const b = bridges.pop();
      refunded += b.cost;
      spawnBridgeSparkles(b, '#ffd479');
    }
    energy += refunded;
    sfx.playUndo();
    showToast(`All dissolved (+${refunded} Aether)`, 1.5);
    updateHUD();
  }

  function bridgeYAt(b, x) {
    if (b.x2 - b.x1 < 1) return b.y1;
    const t = clamp((x - b.x1) / (b.x2 - b.x1), 0, 1);
    return b.y1 + t * (b.y2 - b.y1);
  }

  // ----------------------------- Physics & Update ---------------------------
  function updateMagicalBarriers(dt) {
    for (const barrier of magicalBarriers) {
      const oldX = barrier.x;
      const oldY = barrier.y;
      const wave = Math.sin(time * barrier.speed + barrier.phase);
      if (barrier.axis === 'x') {
        barrier.x = barrier.baseX + wave * barrier.amp;
      } else {
        barrier.y = barrier.baseY + wave * barrier.amp;
      }
      barrier.dx = barrier.x - oldX;
      barrier.dy = barrier.y - oldY;
    }
  }

  function updateMovingObstacles(dt) {
    for (const obstacle of movingObstacles) {
      const oldX = obstacle.x;
      const oldY = obstacle.y;
      const wave = Math.sin(time * obstacle.speed + obstacle.phase);

      if (obstacle.axis === 'x') {
        obstacle.x = obstacle.baseX + wave * obstacle.amp;
      } else {
        obstacle.y = obstacle.baseY + wave * obstacle.amp;
      }

      obstacle.dx = obstacle.x - oldX;
      obstacle.dy = obstacle.y - oldY;
      obstacle.hitCooldown = Math.max(0, obstacle.hitCooldown - dt);
    }
  }

  function updatePlatforms(dt) {
    for (const p of platforms) {
      const oldX = p.x;
      const oldY = p.y;

      if (p.type === 'drift') {
        const wave = Math.sin(time * p.speed + p.phase);
        if (p.axis === 'x') {
          p.x = p.baseX + wave * p.amp;
        } else {
          p.y = p.baseY + wave * p.amp;
        }
      }

      if (p.type === 'rotating') {
        p.y = p.baseY + Math.sin(time * p.speed + p.phase) * p.amp;
        p.angle = Math.sin(time * p.speed * 0.72 + p.phase) * 0.32;
      }

      p.dx = p.x - oldX;
      p.dy = p.y - oldY;

      if (p.type === 'phase') {
        p.stateTimer -= dt;
        if (p.state === 'solid' && p.stateTimer <= -PHASE_DURATION) {
          p.state = 'broken';
          p.stateTimer = PHASE_RESPAWN;
          spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 10, '#bfa1ff', {
            speed: 95,
            life: 0.42,
            gravity: 170,
            size: 3.5,
          });
        } else if (p.state === 'broken') {
          if (p.stateTimer <= 0) {
            p.state = 'solid';
            p.stateTimer = -((p.phaseOffset || 0) % 1);
            spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 8, '#d8baff', {
              speed: 70,
              life: 0.38,
              gravity: -25,
              size: 3,
            });
          }
        }
      }

      if (p.type === 'phase') {
        ctx.save();
        if (p.state === 'broken') {
          ctx.strokeStyle = 'rgba(202, 169, 255, 0.28)';
          ctx.setLineDash([6, 6]);
          ctx.lineWidth = 2;
          roundRect(p.x, p.y, p.w, p.h, 7);
          ctx.stroke();
          ctx.restore();
          return;
        }

        const remaining = clamp((p.stateTimer + PHASE_DURATION) / PHASE_DURATION, 0, 1);
        ctx.fillStyle = '#7e5daf';
        ctx.strokeStyle = '#d7b7ff';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#be85ff';
        ctx.shadowBlur = 10;
        roundRect(p.x, p.y, p.w, p.h, 7);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 238, 255, 0.9)';
        ctx.fillRect(p.x + 6, p.y + p.h - 5, (p.w - 12) * remaining, 2);
        ctx.restore();
        return;
      }

      if (p.type === 'fragile') {
        if (p.state === 'crumbling') {
          p.stateTimer -= dt;
          p.shakeOffset = (Math.random() - 0.5) * (p.stateTimer < 0.45 ? 7 : 3.5);
          if (Math.random() < 0.35) {
            spawnParticles(p.x + Math.random() * p.w, p.y + p.h, 1, '#e8a45c', {
              speed: 35,
              life: 0.45,
              gravity: 340,
              size: 3,
            });
          }
          if (p.stateTimer <= 0) {
            p.state = 'broken';
            p.stateTimer = FRAGILE_RESPAWN;
            p.shakeOffset = 0;
            sfx.playShatter();
            spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 18, '#ffbe76', {
              speed: 140,
              life: 0.7,
              gravity: 360,
              size: 4.5,
            });
          }
        } else if (p.state === 'broken') {
          p.stateTimer -= dt;
          if (p.stateTimer <= 0) {
            p.state = 'solid';
            p.stateTimer = 0;
            spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 10, '#ffd479', {
              speed: 70,
              life: 0.45,
              gravity: -30,
              size: 3,
            });
          }
        }
      }

      if (p.type === 'boost' && p.pulse > 0) {
        p.pulse = Math.max(0, p.pulse - dt * 3);
      }
    }
  }

  function moveToward(cur, target, maxDelta) {
    if (cur < target) return Math.min(target, cur + maxDelta);
    if (cur > target) return Math.max(target, cur - maxDelta);
    return cur;
  }

  function updatePlayer(dt) {
    if (player.boostCooldown > 0) player.boostCooldown -= dt;
    if (player.invulnTimer > 0) player.invulnTimer -= dt;
    if (player.autoCastTimer > 0) player.autoCastTimer -= dt;
    if (guardianHitCooldown > 0) guardianHitCooldown -= dt;

    const wasGrounded = player.grounded;
    const prevVy = player.vy;

    // Spring squash & stretch smoothly back to neutral
    player.scaleX = lerp(player.scaleX, 1, Math.min(1, dt * 14));
    player.scaleY = lerp(player.scaleY, 1, Math.min(1, dt * 14));

    const prevStandingPlat = player.standingPlatform;
    // Carry player smoothly on moving Drift Platforms
    if (player.grounded && player.standingPlatform) {
      player.x += player.standingPlatform.dx;
      player.y += player.standingPlatform.dy;
    }

    // Smooth horizontal movement (snappier on ground, responsive control in air)
    const moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const accel = player.grounded ? GROUND_ACCEL : AIR_ACCEL;
    const decel = player.grounded ? GROUND_FRICTION : AIR_DRAG;

    if (moveDir !== 0) {
      player.facing = moveDir;
      const turnBoost = Math.sign(player.vx) !== 0 && Math.sign(player.vx) !== moveDir ? 1.5 : 1;
      player.vx = moveToward(player.vx, moveDir * MOVE_SPEED, accel * turnBoost * dt);
      if (player.grounded) {
        player.animTime += dt * (7.5 + (Math.abs(player.vx) / MOVE_SPEED) * 4.5);
      }
    } else {
      player.vx = moveToward(player.vx, 0, decel * dt);
    }

    // Coyote time & jump buffer timers for forgiving platforming
    if (player.grounded) {
      player.coyoteTimer = COYOTE_TIME;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (player.jumpBufferTimer > 0) {
      player.jumpBufferTimer -= dt;
    }

    // Jump takeoff (Space / W / Up)
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = JUMP_VEL;
      player.grounded = false;
      player.standingPlatform = null;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.scaleX = 0.84;
      player.scaleY = 1.18;
      sfx.playJump();
      const hero = CHARACTERS[selectedChar] || CHARACTERS.witch;
      spawnParticles(player.x + player.w / 2, player.y + player.h, 8, hero.sparkle, {
        speed: 85,
        life: 0.42,
        gravity: 35,
        size: 3.2,
      });
    }

    const prevX = player.x;
    const prevY = player.y;
    const prevCenterX = prevX + player.w / 2;
    const prevBottom = prevY + player.h;

    // Gravity with crisp variable jump height & slight extra fall weight
    const grav = player.vy > 0 ? GRAVITY * FALL_GRAVITY_MULT : GRAVITY;
    player.vy = Math.min(MAX_FALL_SPEED, player.vy + grav * dt);

    // ---- Step 1: Horizontal movement + bounding-box platform / bridge collisions ----
    player.x += player.vx * dt;
    player.x = clamp(player.x, 8, levelDef.worldW - player.w - 8);

    for (const p of platforms) {
      if (!isSolidPlatform(p)) continue;
      const bounds = getPlatformBounds(p);
      if (!boxesOverlap(getPlayerBounds(), bounds)) continue;

      if (prevX + player.w <= bounds.x + 6) {
        player.x = bounds.x - player.w;
        player.vx = 0;
      } else if (prevX >= bounds.x + bounds.w - 6) {
        player.x = bounds.x + bounds.w;
        player.vx = 0;
      }
    }

    for (const barrier of magicalBarriers) {
      const bounds = {
        x: barrier.x,
        y: barrier.y,
        w: barrier.w,
        h: barrier.h,
      };
      if (!boxesOverlap(getPlayerBounds(), bounds)) continue;
      if (prevX + player.w <= bounds.x + 6) {
        player.x = bounds.x - player.w;
        player.vx = 0;
      } else if (prevX >= bounds.x + bounds.w - 6) {
        player.x = bounds.x + bounds.w;
        player.vx = 0;
      }
    }

    // Bridge bodies also collide from the sides.
    for (const b of bridges) {
      const bounds = getBridgeBounds(b);
      if (!boxesOverlap(getPlayerBounds(), bounds)) continue;

      if (prevX + player.w <= bounds.x + 6) {
        player.x = bounds.x - player.w;
        player.vx = 0;
      } else if (prevX >= bounds.x + bounds.w - 6) {
        player.x = bounds.x + bounds.w;
        player.vx = 0;
      }
    }

    // ---- Step 2: Vertical movement + ground / platform / bridge collision ----
    player.y += player.vy * dt;

    const centerX = player.x + player.w / 2;
    const bottom = player.y + player.h;

    // Prevent upward jumps and falling movement from passing through bridge bodies.
    for (const b of bridges) {
      if (centerX < b.x1 - 2 || centerX > b.x2 + 2) continue;
      const surfY = bridgeYAt(b, centerX);
      const bridgeBottom = surfY + BRIDGE_THICKNESS;
      if (
        player.vy < 0 &&
        prevY >= bridgeBottom &&
        player.y + player.h > surfY &&
        player.y < bridgeBottom
      ) {
        player.y = bridgeBottom;
        player.vy = 0;
      }
    }

    // Prevent upward jumps from passing through the solid bodies of platforms.
    for (const p of platforms) {
      if (!isSolidPlatform(p)) continue;
      const bounds = getPlatformBounds(p);
      if (
        player.x + player.w > bounds.x &&
        player.x < bounds.x + bounds.w &&
        player.vy < 0
      ) {
        const underside = bounds.y + bounds.h;
        if (prevY >= underside && player.y < underside) {
          player.y = underside;
          player.vy = 0;
        }
      }
    }

    let landed = false;
    let landedPlat = null;
    let bestSurfaceY = Infinity;

    // Check platforms & Arcane Boost Pads
    for (const p of platforms) {
      if (p.type === 'boost') {
        if (
          player.boostCooldown <= 0 &&
          player.vy >= -80 &&
          player.x + player.w > p.x + 2 &&
          player.x < p.x + p.w - 2 &&
          bottom >= p.y - 4 &&
          bottom <= p.y + p.h + 18
        ) {
          player.vy = BOOST_VEL;
          player.grounded = false;
          player.standingPlatform = null;
          player.boostCooldown = 0.25;
          player.scaleX = 0.78;
          player.scaleY = 1.24;
          p.pulse = 1;
          sfx.playBoost();
          screenShake = Math.max(screenShake, 5);
          spawnParticles(p.x + p.w / 2, p.y, 20, '#d38cff', {
            speed: 190,
            life: 0.65,
            gravity: -40,
            angle: -Math.PI / 2,
            spread: Math.PI * 0.65,
            size: 4,
          });
        }
        continue;
      }

      if (p.type === 'fragile' && p.state === 'broken') continue;
      if (p.type === 'phase' && p.state === 'broken') continue;

      const withinX = player.x + player.w - 4 > p.x && player.x + 4 < p.x + p.w;
      const topSnap = wasGrounded ? LEDGE_STEP_TOLERANCE + 8 : 16;
      if (withinX && player.vy >= 0 && prevBottom <= p.y + topSnap && bottom >= p.y - 2) {
        if (p.y < bestSurfaceY) {
          bestSurfaceY = p.y;
          landed = true;
          landedPlat = p;
        }
      }
    }

    // Check Magic Bridges (smooth sloped one-way surfaces — jump UP through freely, walk smoothly across!)
    for (const b of bridges) {
      if (centerX >= b.x1 - 10 && centerX <= b.x2 + 10) {
        const prevSurf = bridgeYAt(b, prevCenterX);
        const surfY = bridgeYAt(b, centerX);
        const slopeSnap = wasGrounded ? 20 : 16;
        if (
          player.vy >= -35 &&
          prevBottom <= prevSurf + slopeSnap &&
          bottom >= surfY - (wasGrounded ? 10 : 6)
        ) {
          if (surfY < bestSurfaceY) {
            bestSurfaceY = surfY;
            landed = true;
            landedPlat = null;
          }
        }
      }
    }

    if (landed) {
      if (!wasGrounded && prevVy > 150) {
        player.scaleX = 1.18;
        player.scaleY = 0.84;
        const hero = CHARACTERS[selectedChar] || CHARACTERS.witch;
        spawnParticles(player.x + player.w / 2, bestSurfaceY, 6, hero.sparkle, {
          speed: 70,
          life: 0.32,
          gravity: 55,
          size: 2.8,
        });
      }

      player.y = bestSurfaceY - player.h;
      player.vy = 0;
      player.grounded = true;
      player.standingPlatform = landedPlat;

      if (landedPlat) {
        if (landedPlat.type === 'island') {
          checkpoint = {
            x: clamp(player.x, landedPlat.x + 26, landedPlat.x + landedPlat.w - 54),
            y: landedPlat.y - player.h - 2,
          };
        } else if (landedPlat.type === 'fragile' && landedPlat.state === 'solid') {
          landedPlat.state = 'crumbling';
          landedPlat.stateTimer = FRAGILE_DURATION;
          sfx.playCrack();
        }
      }
    } else {
      player.grounded = false;
      player.standingPlatform = null;
    }

    if (player.standingPlatform !== prevStandingPlat) {
      updateHUD();
    }

    // 3. Collect Aether Shards
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    for (const s of shards) {
      if (s.collected) continue;
      if (dist(px, py, s.x, s.y) < 34) {
        s.collected = true;
        energy += s.value;
        sfx.playShard();
        spawnParticles(s.x, s.y, 16, '#7df9ff', { speed: 150, life: 0.6, gravity: -20, size: 4 });
        showToast(`+${s.value} Aether Shard!`, 1.4);
        updateHUD();
      }
    }

    for (const collectible of energyCollectibles) {
      if (collectible.collected) continue;
      const cy = collectible.y + Math.sin(time * 2.8 + collectible.phase) * 8;
      if (dist(px, py, collectible.x, cy) < 30) {
        collectible.collected = true;
        energy = Math.min(maxEnergy, energy + collectible.value);
        sfx.playShard();
        spawnParticles(collectible.x, cy, 12, '#e9d5ff', {
          speed: 140,
          life: 0.55,
          gravity: -25,
          size: 4,
        });
        showToast(`+${collectible.value} Energy mote`, 1.4);
        updateHUD();
      }
    }

    // 4. Shadow Rift hazard knockback
    if (player.invulnTimer <= 0) {
      for (const r of rifts) {
        if (dist(px, py, r.x, r.y) < r.r * 0.78) {
          const ang = Math.atan2(py - r.y, px - r.x);
          player.vx = Math.cos(ang) * 320;
          player.vy = -340;
          player.invulnTimer = 0.6;
          screenShake = Math.max(screenShake, 7);
          sfx.playDeny();
          spawnParticles(px, py, 16, '#ff6ec7', { speed: 180, life: 0.5, gravity: 40, size: 4 });
          showToast('Repelled by Shadow Rift!', 1.3);
          break;
        }
      }
    }

    // Moving obstacles knock the player back and briefly grant invulnerability.
    if (player.invulnTimer <= 0) {
      for (const obstacle of movingObstacles) {
        if (obstacle.hitCooldown > 0) continue;
        const obstacleBounds = {
          x: obstacle.x,
          y: obstacle.y,
          w: obstacle.w,
          h: obstacle.h,
        };
        if (boxesOverlap(getPlayerBounds(), obstacleBounds)) {
          const cx = obstacle.x + obstacle.w / 2;
          const cy = obstacle.y + obstacle.h / 2;
          const ang = Math.atan2(py - cy, px - cx);
          player.vx = Math.cos(ang) * 285;
          player.vy = -330;
          player.invulnTimer = 0.72;
          obstacle.hitCooldown = 0.72;
          screenShake = Math.max(screenShake, 8);
          sfx.playDeny();
          spawnParticles(px, py, 14, '#ff9bd5', { speed: 175, life: 0.48, gravity: 55, size: 4 });
          showToast('Moving obstacle! Time your crossing', 1.4);
          break;
        }
      }
    }

    // 5. Final Guardian bridge-puzzle encounter
    if (guardianActive && levelDef.guardian && guardianHitCooldown <= 0) {
      const guardian = levelDef.guardian;
      if (dist(px, py, guardian.x, guardian.y - 40) < guardian.radius) {
        const bridgeCount = bridges.length;
        if (bridgeCount >= 3 && energy >= 8) {
          guardianHitCooldown = 1.2;
          guardianHealth -= 1;
          player.invulnTimer = 0.8;
          player.vx = -player.facing * 220;
          player.vy = -280;
          screenShake = Math.max(screenShake, 12);
          sfx.playVictory();
          spawnParticles(guardian.x, guardian.y - 72, 28, '#d8a3ff', {
            speed: 210,
            life: 0.9,
            gravity: 20,
            size: 5,
          });
          showToast(
            guardianHealth > 0
              ? `Guardian seal broken! ${guardianHealth} seal${guardianHealth === 1 ? '' : 's'} remain`
              : 'Guardian defeated — the Final Portal is open!',
            2.4
          );
          if (guardianHealth <= 0) {
            guardianActive = false;
            portalUnlocked = true;
          }
        } else {
          guardianHitCooldown = 1.0;
          showToast(bridgeCount < 3
            ? 'Guardian Seal: place at least 3 magical bridges'
            : 'Guardian Seal: keep at least 8 Aether remaining',
          1.8);
          player.vx = -player.facing * 180;
          player.vy = -220;
          player.invulnTimer = 0.7;
        }
      }
    }

    // 5. Cloak trail
    cloakTrail.unshift({ x: player.x + player.w / 2 - player.facing * 4, y: player.y + 18 });
    if (cloakTrail.length > 10) cloakTrail.pop();

    // 6. Destination / Goal Beacon Check
    const destination = levelDef.destination || levelDef.goal;
    if (mode === 'playing' && dist(px, py, destination.x, destination.y - 34) < 52) {
      if (portalUnlocked) {
        handleLevelComplete();
      } else if (levelDef.guardian) {
        showToast('The Final Portal is sealed — break all Guardian seals', 1.4);
        player.vx = -player.facing * 180;
        player.vy = -220;
        player.invulnTimer = 0.6;
      }
    }

    // 7. Fall into Cloud Sea -> gentle respawn keeping bridges!
    if (player.y > levelDef.worldH + 90) {
      sfx.playRespawn();
      player.x = checkpoint.x;
      player.y = checkpoint.y;
      player.vx = 0;
      player.vy = 0;
      player.grounded = false;
      player.standingPlatform = null;
      cloakTrail = [];
      for (const p of platforms) {
        if (p.type === 'fragile') {
          p.state = 'solid';
          p.stateTimer = 0;
          p.shakeOffset = 0;
        }
      }
      spawnParticles(player.x + player.w / 2, player.y + player.h / 2, 16, biome.accent, {
        speed: 110,
        life: 0.6,
        gravity: -25,
        size: 3.5,
      });
      showToast('Returned to Island — Press R to reset Aether', 1.9);
    }
  }

  function handleLevelComplete() {
    if (mode !== 'playing') return;
    sfx.playVictory();
    spawnParticles(levelDef.goal.x, levelDef.goal.y - 45, 42, '#ffd479', {
      speed: 220,
      life: 1.15,
      gravity: 60,
      size: 5,
    });
    spawnParticles(levelDef.goal.x, levelDef.goal.y - 45, 34, '#7df4ff', {
      speed: 190,
      life: 1.0,
      gravity: -20,
      size: 4.5,
    });

    const eLeft = Math.max(0, Math.round(energy));
    const gotShards = shards.filter((s) => s.collected).length;
    const [t1, t2, t3] = levelDef.starThresholds;
    const earned = eLeft >= t3 ? 3 : eLeft >= t2 ? 2 : eLeft >= t1 ? 1 : 1;

    progress.stars[levelIndex] = Math.max(progress.stars[levelIndex] || 0, earned);
    progress.bestEnergy[levelIndex] = Math.max(progress.bestEnergy[levelIndex] || 0, eLeft);
    progress.shardsFound[levelIndex] = Math.max(progress.shardsFound[levelIndex] || 0, gotShards);
    saveProgress(progress);
    refreshTitleStars();

    if (levelIndex === LEVELS.length - 1) {
      const totalE = progress.bestEnergy.reduce((a, b) => a + b, 0);
      const totalSh = progress.shardsFound.reduce((a, b) => a + b, 0);
      const maxSh = LEVELS.reduce((a, l) => a + l.shards.length, 0);
      const totalSt = progress.stars.reduce((a, b) => a + b, 0);

      document.getElementById('victoryStars').textContent = starStr(earned);
      document.getElementById('victoryStory').textContent =
        `With one final span of radiant Aether, ${CHARACTERS[selectedChar].name} the ${CHARACTERS[selectedChar].title} ` +
        `defeats the Dark Guardian and enters the Final Portal. The Heart Crystal blazes back to life, mending the ` +
        `Great Causeway across all three Sanctums as golden dawn sweeps away the shadows forever.`;
      document.getElementById('victoryEnergy').textContent = totalE;
      document.getElementById('victoryShards').textContent = `${totalSh}/${maxSh}`;
      document.getElementById('victoryTotalStars').textContent = `${totalSt}/9`;
      setMode('victory');
    } else {
      document.getElementById('completeLabel').textContent = `LEVEL ${levelIndex + 1} COMPLETE`;
      document.getElementById('completeTitle').textContent = `${levelDef.name} Restored`;
      document.getElementById('completeStars').textContent = starStr(earned);
      document.getElementById('completeStory').textContent = levelDef.completionStory;
      document.getElementById('statEnergyLeft').textContent = eLeft;
      document.getElementById('statBridges').textContent = bridges.length;
      document.getElementById('statShards').textContent = `${gotShards}/${shards.length}`;
      setMode('complete');
    }
  }

  function updateCamera(_dt) {
    // Single-screen environment: all objects remain centered and visible
    cam.zoom = 1;
    cam.x = 0;
    cam.y = 0;
  }

  function updateAmbient(dt) {
    for (const c of clouds) {
      c.x += c.speed * (c.layer === 0 ? 0.55 : 1) * dt;
      if (c.x - c.w > levelDef.worldW + 300) c.x = -c.w - 180;
    }
    for (const m of motes) {
      m.x += m.vx * dt + Math.sin(time + m.phase) * 8 * dt;
      m.y += m.vy * dt;
      if (m.y < 40) {
        m.y = levelDef.worldH - 40;
        m.x = Math.random() * levelDef.worldW;
      }
    }
    // Floating glowing sky lanterns
    for (const l of lanterns) {
      l.y -= l.speed * dt;
      l.x += Math.sin(time * 0.9 + l.phase) * 14 * dt;
      if (l.y < 20) {
        l.y = levelDef.worldH - 25;
        l.x = Math.random() * levelDef.worldW;
      }
    }
    // Occasional shooting stars across the sky
    if (mode === 'home' || mode === 'title' || mode === 'instructions' || mode === 'exit' || levelDef.biome === 'aurora') {
      shootingTimer -= dt;
      if (shootingTimer <= 0) {
        shootingTimer = 2.6 + Math.random() * 3.8;
        shootingStars.push({
          x: view.w * (0.25 + Math.random() * 0.65),
          y: view.h * (0.04 + Math.random() * 0.28),
          vx: -(260 + Math.random() * 140),
          vy: 110 + Math.random() * 80,
          life: 0.95,
          maxLife: 0.95,
        });
      }
    }
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const ss = shootingStars[i];
      ss.life -= dt;
      ss.x += ss.vx * dt;
      ss.y += ss.vy * dt;
      if (ss.life <= 0) shootingStars.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = magicRings.length - 1; i >= 0; i--) {
      const r = magicRings[i];
      r.life -= dt;
      if (r.life <= 0) {
        magicRings.splice(i, 1);
        continue;
      }
      r.r = lerp(6, r.maxR, 1 - r.life / r.maxLife);
    }
  }

  // ----------------------------- Rendering ----------------------------------
  function drawSkyAndBackdrop() {
    const cw = view.canvasW || view.w;
    const ch = view.canvasH || view.h;

    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, biome.skyTop);
    grad.addColorStop(0.55, biome.skyMid);
    grad.addColorStop(1, biome.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Stars
    if (biome.starsAlpha > 0) {
      for (const s of starsBg) {
        const tw = 0.5 + 0.5 * Math.sin(time * 2.2 + s.twinkle);
        ctx.fillStyle = `rgba(255, 255, 245, ${biome.starsAlpha * (0.35 + 0.65 * tw)})`;
        ctx.beginPath();
        ctx.arc(s.x * cw, s.y * ch, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Celestial disc (sun / moon)
    const celX = cw * 0.78;
    const celY = levelDef.biome === 'dawn' ? ch * 0.28 : ch * 0.22;
    const celGlow = ctx.createRadialGradient(celX, celY, 18, celX, celY, 175);
    if (levelDef.biome === 'dawn') {
      celGlow.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
      celGlow.addColorStop(0.32, 'rgba(255, 214, 130, 0.42)');
      celGlow.addColorStop(1, 'rgba(255, 195, 120, 0)');
    } else if (levelDef.biome === 'mist') {
      celGlow.addColorStop(0, 'rgba(215, 255, 245, 0.85)');
      celGlow.addColorStop(0.3, 'rgba(110, 230, 210, 0.28)');
      celGlow.addColorStop(1, 'rgba(90, 200, 190, 0)');
    } else {
      celGlow.addColorStop(0, 'rgba(235, 240, 255, 0.95)');
      celGlow.addColorStop(0.28, 'rgba(165, 145, 255, 0.35)');
      celGlow.addColorStop(1, 'rgba(120, 100, 255, 0)');
    }
    ctx.fillStyle = celGlow;
    ctx.beginPath();
    ctx.arc(celX, celY, 175, 0, Math.PI * 2);
    ctx.fill();

    // Aurora ribbons for Level 3
    if (levelDef.biome === 'aurora') {
      ctx.save();
      for (let band = 0; band < 2; band++) {
        ctx.beginPath();
        const baseY = ch * 0.16 + band * 75;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= cw; x += 60) {
          const wave = Math.sin(x * 0.005 + time * 0.5 + band * 2.1) * 34;
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineTo(cw, baseY + 140);
        ctx.lineTo(0, baseY + 140);
        ctx.closePath();
        const ag = ctx.createLinearGradient(0, baseY - 30, 0, baseY + 140);
        if (band === 0) {
          ag.addColorStop(0, 'rgba(85, 255, 215, 0)');
          ag.addColorStop(0.45, 'rgba(85, 255, 215, 0.16)');
          ag.addColorStop(1, 'rgba(140, 110, 255, 0)');
        } else {
          ag.addColorStop(0, 'rgba(255, 130, 220, 0)');
          ag.addColorStop(0.45, 'rgba(255, 130, 220, 0.13)');
          ag.addColorStop(1, 'rgba(100, 210, 255, 0)');
        }
        ctx.fillStyle = ag;
        ctx.fill();
      }
      ctx.restore();
    }

    // Distant silhouette floating islands drifting subtly in parallax
    drawParallaxIslands(0.1, biome.farIsland, 0, [
      { x: cw * 0.12, y: ch * 0.36, w: 140, h: 112 },
      { x: cw * 0.43, y: ch * 0.28, w: 205, h: 155 },
      { x: cw * 0.78, y: ch * 0.38, w: 160, h: 125 },
    ]);
    drawParallaxIslands(0.18, biome.midIsland, 0, [
      { x: cw * 0.24, y: ch * 0.56, w: 105, h: 82 },
      { x: cw * 0.64, y: ch * 0.52, w: 135, h: 105 },
    ]);

    // Soft far cloud sea along bottom (marks the dangerous abyss below the islands)
    const cloudGrad = ctx.createLinearGradient(0, ch - 150, 0, ch);
    cloudGrad.addColorStop(0, 'rgba(255,255,255,0)');
    cloudGrad.addColorStop(0.75, biome.cloudShade);
    cloudGrad.addColorStop(1, biome.cloudLight);
    ctx.fillStyle = cloudGrad;
    ctx.fillRect(0, ch - 150, cw, 150);
  }

  function drawParallaxIslands(factor, color, _offset, list) {
    ctx.save();
    ctx.fillStyle = color;
    for (const isl of list) {
      const bob = Math.sin(time * 0.45 + isl.x) * 6;
      const sx = ((isl.x - cam.x * factor) % (view.w + 360) + (view.w + 360)) % (view.w + 360) - 180;
      const sy = isl.y + bob;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + isl.w, sy);
      ctx.lineTo(sx + isl.w * 0.78, sy + isl.h * 0.55);
      ctx.lineTo(sx + isl.w * 0.5, sy + isl.h);
      ctx.lineTo(sx + isl.w * 0.22, sy + isl.h * 0.5);
      ctx.closePath();
      ctx.fill();
      // Spire hint on larger background islands
      if (isl.w > 180) {
        ctx.fillRect(sx + isl.w * 0.44, sy - 42, 16, 42);
        ctx.beginPath();
        ctx.moveTo(sx + isl.w * 0.44 - 5, sy - 42);
        ctx.lineTo(sx + isl.w * 0.44 + 8, sy - 68);
        ctx.lineTo(sx + isl.w * 0.44 + 21, sy - 42);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawWorldClouds() {
    for (const c of clouds) {
      ctx.save();
      ctx.globalAlpha = c.layer === 0 ? 0.38 : 0.62;
      ctx.fillStyle = biome.cloudLight;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w * 0.5, c.h * 0.45, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - c.w * 0.26, c.y + 6, c.w * 0.3, c.h * 0.38, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.w * 0.25, c.y + 5, c.w * 0.32, c.h * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawMagicalBarrier(barrier) {
    ctx.save();
    const centerX = barrier.x + barrier.w / 2;
    const centerY = barrier.y + barrier.h / 2;
    const glow = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, barrier.h * 0.42);
    glow.addColorStop(0, 'rgba(216, 158, 255, 0.72)');
    glow.addColorStop(0.55, 'rgba(133, 72, 220, 0.48)');
    glow.addColorStop(1, 'rgba(133, 72, 220, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(barrier.x - 18, barrier.y - 8, barrier.w + 36, barrier.h + 16);

    ctx.strokeStyle = '#dcafff';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#a65cff';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(centerX, barrier.y);
    ctx.bezierCurveTo(
      centerX - 12,
      barrier.y + barrier.h * 0.24,
      centerX + 12,
      barrier.y + barrier.h * 0.76,
      centerX,
      barrier.y + barrier.h
    );
    ctx.stroke();

    ctx.setLineDash([7, 8]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255, 220, 255, 0.72)';
    ctx.beginPath();
    ctx.moveTo(centerX - 7, barrier.y);
    ctx.bezierCurveTo(
      centerX + 10,
      barrier.y + barrier.h * 0.28,
      centerX - 10,
      barrier.y + barrier.h * 0.72,
      centerX - 7,
      barrier.y + barrier.h
    );
    ctx.stroke();
    ctx.restore();
  }

  function drawMovingObstacle(obstacle) {
    ctx.save();
    ctx.translate(obstacle.x + obstacle.w / 2, obstacle.y + obstacle.h / 2);

    const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, obstacle.w * 0.9);
    glow.addColorStop(0, 'rgba(255, 180, 220, 0.9)');
    glow.addColorStop(0.45, 'rgba(255, 92, 160, 0.48)');
    glow.addColorStop(1, 'rgba(255, 92, 160, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, obstacle.w * 0.9, 0, Math.PI * 2);
    ctx.fill();

    if (obstacle.kind === 'saw') {
      ctx.rotate(time * 2.8);
      ctx.fillStyle = '#7e315e';
      ctx.strokeStyle = '#ff9bd5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const teeth = 12;
      for (let i = 0; i < teeth * 2; i++) {
        const angle = (i * Math.PI) / teeth;
        const radius = i % 2 === 0 ? obstacle.w * 0.48 : obstacle.w * 0.28;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd3eb';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const pulse = 1 + 0.12 * Math.sin(time * 5 + obstacle.phase);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#5d2c78';
      ctx.strokeStyle = '#d998ff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, obstacle.w * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fff0ff';
      ctx.beginPath();
      ctx.arc(-4, -5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPlatform(p) {
    if (p.type === 'rotating') {
      ctx.save();
      ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
      ctx.rotate(p.angle || 0);
      ctx.fillStyle = '#4c3468';
      ctx.strokeStyle = '#d0a3ff';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#a65cff';
      ctx.shadowBlur = 12;
      roundRect(-p.w / 2, -p.h / 2, p.w, p.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffe8ff';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (p.type === 'boost') {
      const pulse = p.pulse + 0.5 + 0.5 * Math.sin(time * 5);
      ctx.save();
      const glow = ctx.createRadialGradient(p.x + p.w / 2, p.y, 4, p.x + p.w / 2, p.y - 12, 46);
      glow.addColorStop(0, `rgba(215, 130, 255, ${0.55 + p.pulse * 0.35})`);
      glow.addColorStop(1, 'rgba(170, 90, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x + p.w / 2, p.y - 8, 46, 0, Math.PI * 2);
      ctx.fill();

      // Base rune plate
      ctx.fillStyle = '#3b2459';
      ctx.strokeStyle = '#df9eff';
      ctx.lineWidth = 2;
      roundRect(p.x, p.y, p.w, p.h, 6);
      ctx.fill();
      ctx.stroke();

      // Floating chevron arrows
      for (let i = 0; i < 2; i++) {
        const yOff = ((time * 36 + i * 16) % 32);
        const alpha = 1 - yOff / 32;
        ctx.strokeStyle = `rgba(235, 190, 255, ${alpha * (0.65 + pulse * 0.2)})`;
        ctx.lineWidth = 2.5;
        const cx = p.x + p.w / 2;
        const cy = p.y - 6 - yOff;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy + 6);
        ctx.lineTo(cx, cy - 2);
        ctx.lineTo(cx + 10, cy + 6);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (p.type === 'fragile') {
      if (p.state === 'broken') {
        // Ghost outline while regenerating
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 200, 120, 0.28)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        roundRect(p.x, p.y, p.w, p.h, 7);
        ctx.stroke();
        ctx.restore();
        return;
      }

      const ox = p.shakeOffset;
      ctx.save();
      ctx.translate(ox, 0);
      const isCrumbling = p.state === 'crumbling';
      const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      g.addColorStop(0, isCrumbling ? '#ffbe6e' : '#e0a96a');
      g.addColorStop(1, isCrumbling ? '#9e532b' : '#73533b');
      ctx.fillStyle = g;
      ctx.strokeStyle = isCrumbling ? '#fff1b8' : '#ffd28e';
      ctx.lineWidth = 2;
      roundRect(p.x, p.y, p.w, p.h, 7);
      ctx.fill();
      ctx.stroke();

      // Cracks
      ctx.strokeStyle = isCrumbling ? '#3b180b' : 'rgba(65, 36, 20, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + p.w * 0.28, p.y);
      ctx.lineTo(p.x + p.w * 0.34, p.y + p.h * 0.55);
      ctx.lineTo(p.x + p.w * 0.26, p.y + p.h);
      ctx.moveTo(p.x + p.w * 0.68, p.y);
      ctx.lineTo(p.x + p.w * 0.62, p.y + p.h * 0.6);
      ctx.lineTo(p.x + p.w * 0.72, p.y + p.h);
      ctx.stroke();

      if (isCrumbling) {
        // Countdown strip
        const ratio = clamp(p.stateTimer / FRAGILE_DURATION, 0, 1);
        ctx.fillStyle = '#fff5c2';
        ctx.fillRect(p.x + 6, p.y + 3, (p.w - 12) * ratio, 3);
      }
      ctx.restore();
      return;
    }

    if (p.type === 'drift') {
      // Subtle guide rail track
      ctx.save();
      ctx.strokeStyle = 'rgba(130, 240, 255, 0.22)';
      ctx.setLineDash([5, 7]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (p.axis === 'x') {
        ctx.moveTo(p.baseX - p.amp + p.w / 2, p.baseY + p.h / 2);
        ctx.lineTo(p.baseX + p.amp + p.w / 2, p.baseY + p.h / 2);
      } else {
        ctx.moveTo(p.baseX + p.w / 2, p.baseY - p.amp + p.h / 2);
        ctx.lineTo(p.baseX + p.w / 2, p.baseY + p.amp + p.h / 2);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Levitation glow underneath
      const glow = ctx.createRadialGradient(
        p.x + p.w / 2, p.y + p.h + 8, 4,
        p.x + p.w / 2, p.y + p.h + 8, p.w * 0.65
      );
      glow.addColorStop(0, 'rgba(99, 255, 224, 0.42)');
      glow.addColorStop(1, 'rgba(99, 255, 224, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x + p.w / 2, p.y + p.h + 8, p.w * 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Slab body
      const sg = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      sg.addColorStop(0, biome.stoneTop);
      sg.addColorStop(1, biome.stoneDeep);
      ctx.fillStyle = sg;
      ctx.strokeStyle = biome.accent;
      ctx.lineWidth = 2;
      roundRect(p.x, p.y, p.w, p.h, 8);
      ctx.fill();
      ctx.stroke();

      // Glowing rune bar
      ctx.fillStyle = biome.runeGlow;
      ctx.fillRect(p.x + 14, p.y + p.h / 2 - 2, p.w - 28, 4);
      ctx.restore();
      return;
    }

    if (p.type === 'stone') {
      ctx.save();
      // Tapered floating rock underside
      const sg = ctx.createLinearGradient(p.x, p.y, p.x, p.y + 44);
      sg.addColorStop(0, biome.stoneTop);
      sg.addColorStop(0.5, biome.stoneMid);
      sg.addColorStop(1, biome.stoneDeep);
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + 6);
      ctx.lineTo(p.x + p.w, p.y + 6);
      ctx.lineTo(p.x + p.w * 0.78, p.y + 38);
      ctx.lineTo(p.x + p.w * 0.5, p.y + 52);
      ctx.lineTo(p.x + p.w * 0.2, p.y + 36);
      ctx.closePath();
      ctx.fill();

      // Mossy cap
      ctx.fillStyle = biome.grassTop;
      roundRect(p.x - 2, p.y, p.w + 4, 11, 5);
      ctx.fill();

      // Small glowing rune diamond
      ctx.fillStyle = biome.runeGlow;
      ctx.beginPath();
      const rx = p.x + p.w / 2;
      const ry = p.y + 24;
      ctx.moveTo(rx, ry - 6);
      ctx.lineTo(rx + 5, ry);
      ctx.lineTo(rx, ry + 6);
      ctx.lineTo(rx - 5, ry);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    // Full Floating Island
    ctx.save();
    // Optional waterfall behind cliff edge
    if (p.waterfall) {
      const wx = p.x + p.w * 0.78;
      const wg = ctx.createLinearGradient(wx, p.y + 20, wx, p.y + p.h + 150);
      wg.addColorStop(0, biome.waterfall);
      wg.addColorStop(0.75, 'rgba(180, 240, 255, 0.22)');
      wg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = wg;
      ctx.fillRect(wx, p.y + 16, 18, p.h + 150);
      // Shimmer streaks
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 4; i++) {
        const sy = p.y + 20 + ((time * 95 + i * 65) % (p.h + 110));
        ctx.fillRect(wx + 3 + (i % 2) * 8, sy, 3, 24);
      }
    }

    // Underside cliff polygon
    const cg = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    cg.addColorStop(0, biome.stoneTop);
    cg.addColorStop(0.32, biome.stoneMid);
    cg.addColorStop(1, biome.stoneDeep);
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 14);
    ctx.lineTo(p.x + p.w, p.y + 14);
    ctx.lineTo(p.x + p.w * 0.9, p.y + p.h * 0.48);
    ctx.lineTo(p.x + p.w * 0.7, p.y + p.h * 0.8);
    ctx.lineTo(p.x + p.w * 0.5, p.y + p.h);
    ctx.lineTo(p.x + p.w * 0.28, p.y + p.h * 0.76);
    ctx.lineTo(p.x + p.w * 0.1, p.y + p.h * 0.45);
    ctx.closePath();
    ctx.fill();

    // Cliff highlight facets
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(p.x + 8, p.y + 14);
    ctx.lineTo(p.x + p.w * 0.52, p.y + 14);
    ctx.lineTo(p.x + p.w * 0.38, p.y + p.h * 0.65);
    ctx.lineTo(p.x + p.w * 0.12, p.y + p.h * 0.42);
    ctx.closePath();
    ctx.fill();

    // Grass / moss overhang
    ctx.fillStyle = biome.grassSide;
    roundRect(p.x - 4, p.y + 2, p.w + 8, 18, 8);
    ctx.fill();
    ctx.fillStyle = biome.grassTop;
    roundRect(p.x - 4, p.y, p.w + 8, 12, 6);
    ctx.fill();

    // Hanging vines
    ctx.strokeStyle = biome.grassSide;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const vx = p.x + 22 + i * ((p.w - 44) / 3);
      const vl = 24 + ((i * 17) % 28);
      const sway = Math.sin(time * 1.8 + i + p.x * 0.01) * 4;
      ctx.beginPath();
      ctx.moveTo(vx, p.y + 14);
      ctx.quadraticCurveTo(vx + sway, p.y + 14 + vl * 0.55, vx + sway * 1.5, p.y + 14 + vl);
      ctx.stroke();
    }

    // Carved glowing rune strip
    if (p.rune) {
      ctx.fillStyle = `rgba(130, 243, 255, ${0.4 + 0.25 * Math.sin(time * 2 + p.x * 0.01)})`;
      ctx.beginPath();
      const rx = p.x + p.w * 0.5;
      const ry = p.y + 52;
      ctx.moveTo(rx, ry - 10);
      ctx.lineTo(rx + 8, ry);
      ctx.lineTo(rx, ry + 10);
      ctx.lineTo(rx - 8, ry);
      ctx.closePath();
      ctx.fill();
    }

    // Decorative Archway
    if (p.arch) {
      ctx.strokeStyle = biome.stoneTop;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(p.x + 88, p.y, 44, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = biome.runeGlow;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(p.x + 88, p.y, 44, Math.PI + 0.3, -0.3);
      ctx.stroke();
    }

    // Decorative fantasy trees
    if (p.trees) {
      for (let t = 0; t < p.trees; t++) {
        const tx = p.x + 36 + t * (p.w - 86);
        if (Math.abs(tx - levelDef.goal.x) < 42) continue;
        ctx.fillStyle = '#4e3932';
        ctx.fillRect(tx - 4, p.y - 34, 8, 34);
        ctx.fillStyle = biome.grassSide;
        ctx.beginPath();
        ctx.arc(tx, p.y - 42, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = biome.grassTop;
        ctx.beginPath();
        ctx.arc(tx - 5, p.y - 47, 13, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Decorative glowing crystal cluster
    if (p.crystal) {
      const cx = p.x + p.w * 0.24;
      ctx.fillStyle = biome.accent;
      ctx.beginPath();
      ctx.moveTo(cx, p.y);
      ctx.lineTo(cx + 6, p.y - 24);
      ctx.lineTo(cx + 12, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffffaa';
      ctx.beginPath();
      ctx.moveTo(cx + 9, p.y);
      ctx.lineTo(cx + 14, p.y - 16);
      ctx.lineTo(cx + 19, p.y);
      ctx.closePath();
      ctx.fill();
    }

    // Waystone pillar marker
    if (p.waystone) {
      const wx = p.x + p.w / 2;
      ctx.fillStyle = biome.stoneTop;
      roundRect(wx - 8, p.y - 42, 16, 42, 4);
      ctx.fill();
      ctx.fillStyle = biome.accent;
      ctx.beginPath();
      ctx.arc(wx, p.y - 48, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distinct Starting Platform Rune & Label
    if (p.isStart) {
      const sx = p.x + p.w * 0.48;
      ctx.fillStyle = 'rgba(91, 233, 255, 0.25)';
      ctx.beginPath();
      ctx.ellipse(sx, p.y + 1, 28, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle floating START pill
      const ly = p.y - 68 + Math.sin(time * 2.4) * 3;
      ctx.font = '700 10px Inter, sans-serif';
      const tw = 56;
      ctx.fillStyle = 'rgba(10, 22, 42, 0.72)';
      ctx.strokeStyle = 'rgba(91, 233, 255, 0.55)';
      ctx.lineWidth = 1.2;
      roundRect(sx - tw / 2, ly - 10, tw, 19, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#aef7ff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('START', sx, ly - 0.5);
    }

    ctx.restore();
  }

  function drawGoalBeacon() {
    const gx = levelDef.goal.x;
    const gy = levelDef.goal.y;
    const pulse = 0.7 + 0.3 * Math.sin(time * 3.1);

    ctx.save();
    // Vertical sky beam
    const beam = ctx.createLinearGradient(gx, gy - 310, gx, gy);
    beam.addColorStop(0, 'rgba(255, 224, 140, 0)');
    beam.addColorStop(0.55, `rgba(140, 244, 255, ${0.14 * pulse})`);
    beam.addColorStop(1, `rgba(255, 224, 140, ${0.32 * pulse})`);
    ctx.fillStyle = beam;
    ctx.fillRect(gx - 28, gy - 310, 56, 310);

    // Pedestal altar
    ctx.fillStyle = biome.stoneTop;
    roundRect(gx - 26, gy - 18, 52, 18, 4);
    ctx.fill();
    roundRect(gx - 15, gy - 42, 30, 26, 4);
    ctx.fill();

    // Floating prism crystal
    const cy = gy - 72 + Math.sin(time * 2.5) * 7;
    const cg = ctx.createRadialGradient(gx, cy, 4, gx, cy, 52);
    cg.addColorStop(0, 'rgba(255, 248, 190, 0.95)');
    cg.addColorStop(0.45, 'rgba(91, 233, 255, 0.45)');
    cg.addColorStop(1, 'rgba(91, 233, 255, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(gx, cy, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff5be';
    ctx.strokeStyle = '#6df3ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(gx, cy - 22);
    ctx.lineTo(gx + 14, cy);
    ctx.lineTo(gx, cy + 22);
    ctx.lineTo(gx - 14, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (levelDef.guardian) {
      const guardianY = gy - 118 + Math.sin(time * 2.2) * 6;
      ctx.save();
      ctx.translate(gx - 38, guardianY);
      ctx.scale(guardianActive ? 1 : 0.72, guardianActive ? 1 : 0.72);

      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
      aura.addColorStop(0, guardianActive ? 'rgba(216, 158, 255, 0.82)' : 'rgba(91, 233, 255, 0.35)');
      aura.addColorStop(1, 'rgba(125, 72, 180, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = guardianActive ? '#40285f' : '#314c69';
      ctx.strokeStyle = guardianActive ? '#e4b2ff' : '#8ff7ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(18, -8);
      ctx.lineTo(14, 24);
      ctx.lineTo(-14, 24);
      ctx.lineTo(-18, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (guardianActive) {
        ctx.fillStyle = 'rgba(18, 10, 38, 0.82)';
        roundRect(gx - 62, gy - 196, 48, 18, 999);
        ctx.fill();
        ctx.fillStyle = '#f3d8ff';
        ctx.font = '700 9px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`GUARDIAN ${guardianHealth}/3`, gx - 38, gy - 184);
      }
    }

    if (portalUnlocked) {
      ctx.save();
      ctx.strokeStyle = '#9dfcff';
      ctx.lineWidth = 5;
      ctx.shadowColor = '#77efff';
      ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.ellipse(gx + 42, gy - 60, 24, 42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(75, 220, 255, 0.22)';
      ctx.beginPath();
      ctx.ellipse(gx + 42, gy - 60, 19, 37, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Distinct Destination GOAL / HEART CRYSTAL pill
    const label = levelDef.destination
      ? (portalUnlocked ? 'FINAL PORTAL' : 'GUARDIAN PORTAL')
      : levelIndex === LEVELS.length - 1 ? 'CRYSTAL' : 'GOAL';
    const ly = cy - 36;
    const tw = label.length * 7.6 + 20;
    ctx.font = '700 10px Inter, sans-serif';
    ctx.fillStyle = 'rgba(18, 22, 42, 0.78)';
    ctx.strokeStyle = 'rgba(255, 212, 121, 0.75)';
    ctx.lineWidth = 1.2;
    roundRect(gx - tw / 2, ly - 10, tw, 19, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, gx, ly - 0.5);

    // Orbiting spark
    const ox = gx + Math.cos(time * 3.2) * 26;
    const oy = cy + Math.sin(time * 3.2) * 11;
    ctx.fillStyle = '#ffd479';
    ctx.beginPath();
    ctx.arc(ox, oy, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawShards() {
    for (const s of shards) {
      if (s.collected) continue;
      const y = s.y + Math.sin(time * 3 + s.phase) * 7;
      ctx.save();
      const glow = ctx.createRadialGradient(s.x, y, 2, s.x, y, 28);
      glow.addColorStop(0, 'rgba(130, 250, 255, 0.85)');
      glow.addColorStop(1, 'rgba(91, 233, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(s.x, y, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#c8fbff';
      ctx.strokeStyle = '#ffd479';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(s.x, y - 13);
      ctx.lineTo(s.x + 9, y);
      ctx.lineTo(s.x, y + 13);
      ctx.lineTo(s.x - 9, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawEnergyCollectibles() {
    for (const collectible of energyCollectibles) {
      if (collectible.collected) continue;
      const y = collectible.y + Math.sin(time * 2.8 + collectible.phase) * 8;
      ctx.save();
      const glow = ctx.createRadialGradient(collectible.x, y, 2, collectible.x, y, 30);
      glow.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
      glow.addColorStop(0.35, 'rgba(202, 154, 255, 0.58)');
      glow.addColorStop(1, 'rgba(202, 154, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(collectible.x, y, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(collectible.x, y);
      ctx.rotate(time * 1.8 + collectible.phase);
      ctx.fillStyle = '#f3dfff';
      ctx.strokeStyle = '#b987ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawRifts() {
    for (const r of rifts) {
      ctx.save();
      const pulse = 1 + 0.06 * Math.sin(time * 4 + r.phase);
      const rg = ctx.createRadialGradient(r.x, r.y, r.r * 0.15, r.x, r.y, r.r * 1.25 * pulse);
      rg.addColorStop(0, 'rgba(12, 4, 24, 0.96)');
      rg.addColorStop(0.58, 'rgba(115, 22, 130, 0.72)');
      rg.addColorStop(0.84, 'rgba(255, 90, 175, 0.35)');
      rg.addColorStop(1, 'rgba(255, 90, 175, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r * 1.25 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Rotating arcane cracks around void
      ctx.strokeStyle = 'rgba(255, 130, 210, 0.75)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = time * 1.1 + r.phase + (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r * 0.88, a, a + 0.52);
        ctx.stroke();
      }

      // Dashed outer boundary hinting no-bridge zone
      ctx.strokeStyle = 'rgba(255, 110, 160, 0.4)';
      ctx.setLineDash([5, 6]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBridge(b, preview = false) {
    ctx.save();

    if (preview) {
      const color = !pointer.valid
        ? '#ff5f85'
        : energy - pointer.cost < maxEnergy * 0.22
          ? '#ffd479'
          : '#5be9ff';

      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.88;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Endpoints
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(b.x1, b.y1, 7, 0, Math.PI * 2);
      ctx.arc(b.x2, b.y2, 7, 0, Math.PI * 2);
      ctx.fill();

      // Cost pill floating above midpoint
      const mx = (b.x1 + b.x2) / 2;
      const my = (b.y1 + b.y2) / 2 - 26;
      const label = pointer.valid
        ? `✦ ${pointer.cost} Aether`
        : `${pointer.reason} (${pointer.cost})`;

      ctx.font = '700 13px Inter, sans-serif';
      const tw = ctx.measureText(label).width + 20;
      ctx.fillStyle = 'rgba(10, 18, 36, 0.88)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      roundRect(mx - tw / 2, my - 13, tw, 26, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, mx, my);
      ctx.restore();
      return;
    }

    // Solid woven Magic Bridge with luminous materialization comet
    const animAge = preview ? 1 : clamp((time - b.createdAt) / 0.34, 0, 1);
    const ex = lerp(b.x1, b.x2, animAge);
    const ey = lerp(b.y1, b.y2, animAge);

    // Outer luminous aura
    ctx.strokeStyle = 'rgba(91, 233, 255, 0.36)';
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1 + 2);
    ctx.lineTo(ex, ey + 2);
    ctx.stroke();

    // Inner rune energy ribbon
    const bg = ctx.createLinearGradient(b.x1, b.y1, b.x2, b.y2);
    bg.addColorStop(0, '#ffd479');
    bg.addColorStop(0.5, '#8ff7ff');
    bg.addColorStop(1, '#ffd479');
    ctx.strokeStyle = bg;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1 + 1);
    ctx.lineTo(ex, ey + 1);
    ctx.stroke();

    // Bright top walkable edge
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1 - 2);
    ctx.lineTo(ex, ey - 2);
    ctx.stroke();

    // Bridge stability indicator
    const stability = b.stability ?? 1;
    const barWidth = Math.max(12, b.length * 0.42);
    const barX = (b.x1 + b.x2) / 2 - barWidth / 2;
    const barY = (b.y1 + b.y2) / 2 - 22;
    ctx.fillStyle = 'rgba(8, 18, 38, 0.78)';
    roundRect(barX, barY, barWidth, 5, 999);
    ctx.fill();
    ctx.fillStyle = stability > 0.35 ? '#78efff' : '#ff7198';
    roundRect(barX, barY, barWidth * stability, 5, 999);
    ctx.fill();

    // Delicate hanging light arches underneath
    const segments = Math.max(2, Math.floor(b.length / 42));
    ctx.strokeStyle = 'rgba(180, 248, 255, 0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < segments; i++) {
      const t1 = i / segments;
      const t2 = (i + 1) / segments;
      if (t2 > animAge) break;
      const ax = lerp(b.x1, b.x2, t1);
      const ay = lerp(b.y1, b.y2, t1) + 6;
      const bx = lerp(b.x1, b.x2, t2);
      const by = lerp(b.y1, b.y2, t2) + 6;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 12, bx, by);
      ctx.stroke();
    }

    // Leading starlight comet while bridge is weaving into place
    if (animAge < 1) {
      const cg = ctx.createRadialGradient(ex, ey, 2, ex, ey, 26);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.45, '#8ff8ff');
      cg.addColorStop(1, 'rgba(91, 233, 255, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(ex, ey, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Travelling subtle energy glint along solid bridge
    const pulseT = ((time * 0.45 + b.id * 0.37) % 1);
    if (animAge >= 1) {
      const gx = lerp(b.x1, b.x2, pulseT);
      const gy = lerp(b.y1, b.y2, pulseT) - 1;
      ctx.fillStyle = 'rgba(255, 252, 215, 0.85)';
      ctx.beginPath();
      ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // End anchor crystals
    ctx.fillStyle = '#fff3be';
    ctx.beginPath();
    ctx.arc(b.x1, b.y1, 5.5, 0, Math.PI * 2);
    ctx.arc(ex, ey, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Unique animated sprite renderer shared by gameplay AND selection screen
  function drawHeroSprite(c, charId, opts) {
    const t = opts.time ?? time;
    const vx = opts.vx ?? 0;
    const vy = opts.vy ?? 0;
    const grounded = opts.grounded ?? true;
    const animTime = opts.animTime ?? 0;
    const casting = opts.casting ?? false;
    const running = grounded && Math.abs(vx) > 20;
    const stride = running ? Math.sin(animTime) * 5.2 : 0;
    const speedRatio = clamp(Math.abs(vx) / MOVE_SPEED, 0, 1);

    c.save();

    if (charId === 'witch') {
      // ---- WITCH (Lyra — Moonbloom Witch) ----
      const hover = !grounded ? -1.5 : running ? Math.sin(animTime * 2) * 1.6 : Math.sin(t * 3.4) * 2.2;
      const airTilt = !grounded ? clamp(vy * 0.0004, -0.18, 0.2) : speedRatio * 0.06;
      c.translate(0, hover);
      c.rotate(airTilt);

      // Boots
      c.strokeStyle = '#29153f';
      c.lineWidth = 4.6;
      c.lineCap = 'round';
      if (!grounded) {
        c.beginPath();
        c.moveTo(-4, 30);
        c.lineTo(-7, 39);
        c.moveTo(4, 30);
        c.lineTo(9, 37);
        c.stroke();
      } else {
        c.beginPath();
        c.moveTo(-4, 30);
        c.lineTo(-4 - stride, 42);
        c.moveTo(4, 30);
        c.lineTo(4 + stride, 42);
        c.stroke();
      }
      // Subtle boot buckles
      c.fillStyle = '#ff9cd4';
      c.beginPath();
      c.arc(grounded ? 4 + stride : 9, grounded ? 41 : 36, 1.8, 0, Math.PI * 2);
      c.fill();

      // Billowing violet-plum witch skirt & robe
      const skirtFlare = (!grounded ? 6 : running ? 4 : 1.5) + Math.sin(t * 4.5) * 1.2;
      const robeGrad = c.createLinearGradient(0, 12, 0, 36);
      robeGrad.addColorStop(0, '#9a4ede');
      robeGrad.addColorStop(0.55, '#622a9e');
      robeGrad.addColorStop(1, '#2c124e');
      c.fillStyle = robeGrad;
      c.beginPath();
      c.moveTo(-8, 13);
      c.lineTo(8, 13);
      c.quadraticCurveTo(11, 24, 13 + skirtFlare * 0.6, 35);
      c.quadraticCurveTo(0, 38, -14 - skirtFlare, 35);
      c.quadraticCurveTo(-11, 24, -8, 13);
      c.closePath();
      c.fill();

      // Rose-gold hem trim
      c.strokeStyle = '#ff9cd4';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(-13 - skirtFlare, 34);
      c.quadraticCurveTo(0, 37.5, 12 + skirtFlare * 0.6, 34);
      c.stroke();

      // Sash belt & golden star clasp
      c.fillStyle = '#ffd479';
      c.fillRect(-7, 21, 14, 2.8);
      c.beginPath();
      c.arc(2, 22.4, 2.4, 0, Math.PI * 2);
      c.fill();

      // Flowing auburn-violet hair peeking beneath hat
      const hairLag = (running ? 4 : 1.5) + Math.sin(t * 4) * 1.4;
      c.fillStyle = '#5a235e';
      c.beginPath();
      c.moveTo(-4, 7);
      c.quadraticCurveTo(-14 - hairLag, 14, -12 - hairLag * 1.2, 24);
      c.quadraticCurveTo(-6, 20, -2, 14);
      c.closePath();
      c.fill();

      // Face
      c.fillStyle = '#ffe5cf';
      c.beginPath();
      c.arc(1.5, 10, 7.6, 0, Math.PI * 2);
      c.fill();

      // Expressive rosy cheek & bright eye
      c.fillStyle = 'rgba(255, 135, 180, 0.45)';
      c.beginPath();
      c.arc(3.5, 12.2, 2.1, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#241042';
      c.beginPath();
      c.arc(4.8, 9.4, 1.8, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(5.4, 8.8, 0.65, 0, Math.PI * 2);
      c.fill();

      // Classic Wide-Brimmed Pointed Witch Hat with curved trailing tip
      const hatLag = (running ? 4.5 : 0) + Math.sin(t * 3.8) * 1.8;
      // Hat brim
      c.fillStyle = '#2f1452';
      c.strokeStyle = '#d98cff';
      c.lineWidth = 1.4;
      c.beginPath();
      c.ellipse(0, 5.2, 15.5, 3.8, -0.08, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Hat cone curving gracefully back
      c.fillStyle = '#4c1e80';
      c.beginPath();
      c.moveTo(-9, 4.8);
      c.quadraticCurveTo(-6, -12, -14 - hatLag, -17);
      c.quadraticCurveTo(-2, -11, 8.5, 4.2);
      c.closePath();
      c.fill();
      c.stroke();

      // Hat ribbon band + golden crescent emblem
      c.fillStyle = '#ff8ed0';
      c.fillRect(-7.5, 1.5, 15, 2.8);
      c.fillStyle = '#ffd479';
      c.beginPath();
      c.arc(3.5, -2.5, 3.2, 0.3, Math.PI * 1.7);
      c.fill();
      c.fillStyle = '#4c1e80';
      c.beginPath();
      c.arc(4.6, -2.8, 2.6, 0, Math.PI * 2);
      c.fill();

      // Starlit Broom-Wand
      c.save();
      c.translate(9, 21);
      c.rotate(casting ? -0.68 + Math.sin(t * 14) * 0.08 : 0.16 + Math.sin(t * 3.4) * 0.06);
      c.strokeStyle = '#7e4e34';
      c.lineWidth = 2.8;
      c.beginPath();
      c.moveTo(-1, 16);
      c.lineTo(1, -17);
      c.stroke();

      // Enchanted broom-tassel tail near bottom
      c.fillStyle = '#ffd479';
      c.beginPath();
      c.moveTo(-1, 14);
      c.lineTo(-5, 22);
      c.lineTo(3, 21.5);
      c.closePath();
      c.fill();
      c.strokeStyle = '#ff9cd4';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(-3, 14);
      c.lineTo(1, 14);
      c.stroke();

      // Pulsing rose-violet crystal orb tip
      const orbR = casting ? 21 : 12;
      const tipGlow = c.createRadialGradient(1, -19, 1, 1, -19, orbR);
      tipGlow.addColorStop(0, '#ffffff');
      tipGlow.addColorStop(0.38, '#f0a6ff');
      tipGlow.addColorStop(1, 'rgba(218, 128, 255, 0)');
      c.fillStyle = tipGlow;
      c.beginPath();
      c.arc(1, -19, orbR, 0, Math.PI * 2);
      c.fill();

      // Casting spinning rune ring
      if (casting) {
        c.strokeStyle = 'rgba(255, 195, 240, 0.9)';
        c.lineWidth = 1.6;
        c.setLineDash([4, 4]);
        c.beginPath();
        c.arc(1, -19, 11 + Math.sin(t * 10) * 2, t * 5, t * 5 + Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
      }

      c.fillStyle = '#fff0ff';
      c.beginPath();
      c.arc(1, -19, 4.1, 0, Math.PI * 2);
      c.fill();
      c.restore();

      // Subtle orbiting magic star motes around witch
      for (let i = 0; i < 2; i++) {
        const ang = t * 2.6 + i * Math.PI;
        const sx = Math.cos(ang) * 18;
        const sy = 10 + Math.sin(ang * 1.3) * 12;
        c.fillStyle = i === 0 ? '#ffd479' : '#f2a8ff';
        c.beginPath();
        c.arc(sx, sy, 1.9, 0, Math.PI * 2);
        c.fill();
      }
    } else {
      // ---- WIZARD (Aldric — Starweave Wizard) ----
      const breath = !grounded ? -1 : running ? Math.sin(animTime * 2) * 1.4 : Math.sin(t * 2.2) * 1.3;
      const airTilt = !grounded ? clamp(vy * 0.00035, -0.14, 0.16) : speedRatio * 0.05;
      c.translate(0, breath);
      c.rotate(airTilt);

      // Sturdy leather boots
      c.strokeStyle = '#2c2235';
      c.lineWidth = 5;
      c.lineCap = 'round';
      if (!grounded) {
        c.beginPath();
        c.moveTo(-5, 31);
        c.lineTo(-8, 40);
        c.moveTo(4, 31);
        c.lineTo(8, 38);
        c.stroke();
      } else {
        c.beginPath();
        c.moveTo(-4.5, 31);
        c.lineTo(-4.5 - stride, 42);
        c.moveTo(4.5, 31);
        c.lineTo(4.5 + stride, 42);
        c.stroke();
      }

      // Flowing royal sapphire wizard mantle & cloak
      const capeFlare = (!grounded ? 7 : running ? 5.5 : 1.5) + Math.sin(t * 3.1) * 1.1;
      const capeGrad = c.createLinearGradient(0, 12, 0, 36);
      capeGrad.addColorStop(0, '#3688de');
      capeGrad.addColorStop(0.6, '#1c4d9c');
      capeGrad.addColorStop(1, '#0f234f');
      c.fillStyle = capeGrad;
      c.beginPath();
      c.moveTo(-10, 13);
      c.lineTo(10, 13);
      c.lineTo(12 + capeFlare * 0.35, 35);
      c.lineTo(-14 - capeFlare, 35);
      c.closePath();
      c.fill();

      // Golden border trim & embroidered stars
      c.strokeStyle = '#ffd479';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-13 - capeFlare, 34);
      c.lineTo(11 + capeFlare * 0.35, 34);
      c.moveTo(-9, 14);
      c.quadraticCurveTo(0, 20, 9, 14);
      c.stroke();

      c.fillStyle = '#ffd479';
      c.beginPath();
      c.arc(-3, 27, 1.6, 0, Math.PI * 2);
      c.arc(5, 30, 1.4, 0, Math.PI * 2);
      c.fill();

      // Shoulder clasp
      c.fillStyle = '#ffe596';
      c.beginPath();
      c.arc(6, 15, 2.6, 0, Math.PI * 2);
      c.fill();

      // Face
      c.fillStyle = '#f8d8be';
      c.beginPath();
      c.arc(1.5, 9.5, 7.6, 0, Math.PI * 2);
      c.fill();

      // Flowing silver-white wizard beard
      const beardLag = (running ? 3.5 : 0) + Math.sin(t * 2.8) * 1.1;
      c.fillStyle = '#eef4ff';
      c.beginPath();
      c.moveTo(-3.5, 11.5);
      c.lineTo(8.5, 11.5);
      c.quadraticCurveTo(6.5, 23, 1.5 - beardLag * 0.5, 28);
      c.quadraticCurveTo(-4 - beardLag * 0.3, 22, -3.5, 11.5);
      c.closePath();
      c.fill();

      // Determined eye + bushy white brow
      c.fillStyle = '#122142';
      c.beginPath();
      c.arc(4.8, 9.2, 1.7, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(2.4, 6.8);
      c.lineTo(7.2, 7.2);
      c.stroke();

      // Tall Starry Peaked Wizard Hat
      const hatGrad = c.createLinearGradient(0, -19, 0, 5);
      hatGrad.addColorStop(0, '#12316b');
      hatGrad.addColorStop(1, '#2f7fd4');
      c.fillStyle = hatGrad;
      c.strokeStyle = '#ffd479';
      c.lineWidth = 1.5;
      // Brim
      c.beginPath();
      c.ellipse(0.5, 4.8, 13.5, 3.2, -0.05, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Tall peak
      c.beginPath();
      c.moveTo(-8.5, 4.5);
      c.lineTo(-2.5, -19.5);
      c.lineTo(8.5, 4.2);
      c.closePath();
      c.fill();
      c.stroke();
      // Golden stars on hat
      c.fillStyle = '#ffd479';
      c.beginPath();
      c.arc(-1, -4, 1.9, 0, Math.PI * 2);
      c.arc(2.5, -10.5, 1.4, 0, Math.PI * 2);
      c.fill();

      // Arcane Oak Staff
      c.save();
      c.translate(10.5, 22);
      c.rotate(casting ? -0.46 : 0.1 + Math.sin(t * 2.2) * 0.03);
      c.strokeStyle = '#c99b62';
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(0, 18);
      c.lineTo(0, -18);
      c.stroke();

      // Golden cradle prongs
      c.strokeStyle = '#ffd479';
      c.lineWidth = 2.1;
      c.beginPath();
      c.arc(0, -21, 6.2, Math.PI * 0.15, Math.PI * 0.85, true);
      c.stroke();

      // Radiant cyan-gold crystal sphere
      const orbR = casting ? 22 : 13;
      const tipGlow = c.createRadialGradient(0, -22, 1, 0, -22, orbR);
      tipGlow.addColorStop(0, '#ffffff');
      tipGlow.addColorStop(0.4, '#6cf4ff');
      tipGlow.addColorStop(0.75, 'rgba(255, 212, 121, 0.35)');
      tipGlow.addColorStop(1, 'rgba(91, 233, 255, 0)');
      c.fillStyle = tipGlow;
      c.beginPath();
      c.arc(0, -22, orbR, 0, Math.PI * 2);
      c.fill();

      if (casting) {
        c.strokeStyle = 'rgba(255, 218, 128, 0.92)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(0, -22, 12 + Math.cos(t * 8) * 1.5, 0, Math.PI * 2);
        c.stroke();
      }

      c.fillStyle = '#c4fcff';
      c.beginPath();
      c.arc(0, -22, 4.3, 0, Math.PI * 2);
      c.fill();
      c.restore();

      // Subtle orbiting golden rune motes around wizard
      for (let i = 0; i < 2; i++) {
        const ang = -t * 1.9 + i * Math.PI;
        const sx = Math.cos(ang) * 17;
        const sy = 14 + Math.sin(ang) * 9;
        c.fillStyle = i === 0 ? '#7df4ff' : '#ffd479';
        c.beginPath();
        c.arc(sx, sy, 1.8, 0, Math.PI * 2);
        c.fill();
      }
    }

    c.restore();
  }

  function renderCharacterPreviews() {
    if (mode !== 'title') return;
    for (const id of ['witch', 'wizard']) {
      const cv = document.getElementById(`preview-${id}`);
      if (!cv) continue;
      const pctx = cv.getContext('2d');
      const w = cv.width;
      const h = cv.height;
      pctx.clearRect(0, 0, w, h);

      const isActive = selectedChar === id || hoveredChar === id;
      const hero = CHARACTERS[id];

      // Soft pedestal halo behind hero
      const glow = pctx.createRadialGradient(w / 2, h * 0.54, 8, w / 2, h * 0.54, 58);
      glow.addColorStop(0, isActive ? hero.accentGlow : 'rgba(130, 175, 255, 0.22)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      pctx.fillStyle = glow;
      pctx.beginPath();
      pctx.arc(w / 2, h * 0.54, 58, 0, Math.PI * 2);
      pctx.fill();

      // Floating rune circle beneath feet
      pctx.save();
      pctx.strokeStyle = isActive ? hero.accent : 'rgba(200, 225, 255, 0.25)';
      pctx.lineWidth = 1.6;
      pctx.beginPath();
      pctx.ellipse(w / 2, h - 18, 32, 8, 0, 0, Math.PI * 2);
      pctx.stroke();
      pctx.restore();

      // Animate preview gently: idle/run/cast cycles showcase unique animations!
      const cycle = (time + (id === 'wizard' ? 2.2 : 0)) % 6;
      const demoRun = cycle > 2.8 && cycle < 4.5;
      const demoCast = isActive && (cycle >= 4.5 || hoveredChar === id);

      pctx.save();
      pctx.translate(w / 2 - 2, h * 0.24);
      pctx.scale(2.0, 2.0);
      drawHeroSprite(pctx, id, {
        time,
        vx: demoRun ? MOVE_SPEED * 0.85 : 0,
        vy: 0,
        grounded: true,
        animTime: time * 9,
        casting: demoCast,
      });
      pctx.restore();
    }
  }

  function drawPlayer() {
    const hero = CHARACTERS[selectedChar] || CHARACTERS.witch;
    const cx = player.x + player.w / 2;

    ctx.save();
    // Flowing character-colored cloak trail
    if (cloakTrail.length > 1) {
      ctx.strokeStyle = hero.trail;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      cloakTrail.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y + i * 0.5);
      });
      ctx.stroke();
    }

    // Ground contact shadow
    if (player.grounded) {
      ctx.fillStyle = 'rgba(8, 16, 30, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx, player.y + player.h + 1, 13, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Blink during rift knockback invulnerability
    if (player.invulnTimer > 0 && Math.floor(time * 16) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    ctx.translate(cx, player.y + player.h);
    ctx.scale(player.facing * player.scaleX, player.scaleY);
    ctx.translate(0, -player.h);

    drawHeroSprite(ctx, selectedChar, {
      time,
      vx: player.vx,
      vy: player.vy,
      grounded: player.grounded,
      animTime: player.animTime,
      casting: (pointer.dragging || player.autoCastTimer > 0) && mode === 'playing',
    });

    ctx.restore();

    // Subtle wand/staff channeling beam while weaving bridges
    // Subtle smart auto-bridge hint when near a gap (press B / E or click Cast)
    if (mode === 'playing' && !pointer.dragging) {
      const auto = findAutoBridgeTarget();
      if (auto && !auto.blocked) {
        const hintColor = auto.affordable ? 'rgba(130, 245, 255, 0.58)' : 'rgba(255, 110, 140, 0.58)';
        ctx.save();
        ctx.strokeStyle = hintColor;
        ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 9]);
        ctx.beginPath();
        ctx.moveTo(auto.x1, auto.y1);
        ctx.lineTo(auto.x2, auto.y2);
        ctx.stroke();
        ctx.setLineDash([]);

        const mx = (auto.x1 + auto.x2) / 2;
        const my = (auto.y1 + auto.y2) / 2 - 20;
        const label = `B · ✦ ${auto.cost}`;
        ctx.font = '700 11px Inter, sans-serif';
        const tw = ctx.measureText(label).width + 16;
        ctx.fillStyle = 'rgba(10, 18, 36, 0.72)';
        ctx.strokeStyle = hintColor;
        ctx.lineWidth = 1.2;
        roundRect(mx - tw / 2, my - 10, tw, 20, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = auto.affordable ? '#aef8ff' : '#ff9db3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, mx, my);
        ctx.restore();
      }
    }

    if (pointer.dragging && mode === 'playing') {
      ctx.save();
      ctx.strokeStyle = hero.beam;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(cx + player.facing * 14, player.y + 8);
      ctx.lineTo((pointer.startX + pointer.endX) / 2, (pointer.startY + pointer.endY) / 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawMotesAndParticles() {
    for (const m of motes) {
      const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time * 2 + m.phase));
      ctx.fillStyle = `rgba(210, 252, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const r of magicRings) {
      const a = clamp(r.life / r.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.6 * a + 0.6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function roundRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawDangerAbyss() {
    // Subtle shimmering danger mist wisps across gaps along bottom edge
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const wx = 180 + i * 195 + Math.sin(time * 0.9 + i * 1.4) * 24;
      const wy = WORLD_H - 18 + Math.cos(time * 1.2 + i) * 6;
      const g = ctx.createRadialGradient(wx, wy, 4, wx, wy, 68);
      g.addColorStop(0, levelDef.biome === 'aurora' ? 'rgba(255, 95, 175, 0.22)' : 'rgba(255, 165, 120, 0.16)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(wx, wy, 82, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function render() {
    const cw = view.canvasW || view.w;
    const ch = view.canvasH || view.h;

    ctx.save();
    // Full-viewport fantasy sky backdrop (edge-to-edge on any screen size)
    drawSkyAndBackdrop();

    // Shooting stars across the upper sky
    for (const ss of shootingStars) {
      const a = clamp(ss.life / ss.maxLife, 0, 1);
      ctx.save();
      const sg = ctx.createLinearGradient(ss.x, ss.y, ss.x - ss.vx * 0.22, ss.y - ss.vy * 0.22);
      sg.addColorStop(0, `rgba(255, 252, 224, ${a})`);
      sg.addColorStop(0.35, `rgba(130, 240, 255, ${a * 0.65})`);
      sg.addColorStop(1, 'rgba(130, 240, 255, 0)');
      ctx.strokeStyle = sg;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ss.x, ss.y);
      ctx.lineTo(ss.x - ss.vx * 0.22, ss.y - ss.vy * 0.22);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 255, 240, ${a})`;
      ctx.beginPath();
      ctx.arc(ss.x, ss.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Subtle rotating arcane compass rings behind the Home Screen title
    if (mode === 'home') {
      ctx.save();
      ctx.translate(cw / 2, ch * 0.44);
      ctx.strokeStyle = 'rgba(255, 232, 165, 0.14)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 205, 0, Math.PI * 2);
      ctx.stroke();

      ctx.rotate(time * 0.18);
      ctx.strokeStyle = 'rgba(120, 240, 255, 0.18)';
      ctx.setLineDash([12, 18]);
      ctx.beginPath();
      ctx.arc(0, 0, 172, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 214, 125, 0.4)' : 'rgba(120, 242, 255, 0.4)';
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 205, Math.sin(ang) * 205, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Single-screen world transform: fits ENTIRE 1280x720 level cleanly inside canvas
    const shakeX = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 1.4 : 0;
    const shakeY = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 1.4 : 0;
    ctx.save();
    ctx.translate(view.offsetX + shakeX, view.offsetY + shakeY);
    ctx.scale(view.fitScale, view.fitScale);

    drawWorldClouds();
    drawDangerAbyss();

    for (const p of platforms) drawPlatform(p);
    for (const obstacle of movingObstacles) drawMovingObstacle(obstacle);
    for (const barrier of magicalBarriers) drawMagicalBarrier(barrier);
    drawGoalBeacon();
    drawRifts();
    drawShards();
    drawEnergyCollectibles();

    for (const b of bridges) drawBridge(b, false);

    // Scenic self-weaving Magic Bridge shimmer on the Home / Menu screens
    if (mode === 'home' || mode === 'instructions' || mode === 'exit' || mode === 'title') {
      const shimmerBridge = {
        x1: 215,
        y1: 500,
        x2: 414,
        y2: 472,
        length: 201,
        createdAt: -10,
      };
      const shimmerBridge2 = {
        x1: 722,
        y1: 468,
        x2: 918,
        y2: 416,
        length: 203,
        createdAt: -10,
      };
      drawBridge(shimmerBridge, false);
      drawBridge(shimmerBridge2, false);

      // Rising glowing sky lanterns across the archipelago
      for (const l of lanterns) {
        const glowR = l.size * 3.8;
        const lg = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, glowR);
        lg.addColorStop(0, l.warm ? 'rgba(255, 224, 140, 0.8)' : 'rgba(130, 246, 255, 0.78)');
        lg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(l.x, l.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = l.warm ? '#fff3c4' : '#dffcff';
        roundRect(l.x - l.size * 0.5, l.y - l.size * 0.65, l.size, l.size * 1.3, 3);
        ctx.fill();
      }
    }

    // Subtle smart auto-bridge hint when near a gap (press B / E or click Cast)
    if (mode === 'playing' && !pointer.dragging) {
      const auto = findAutoBridgeTarget();
      if (auto && !auto.blocked) {
        const hintColor = auto.affordable ? 'rgba(130, 245, 255, 0.58)' : 'rgba(255, 110, 140, 0.58)';
        ctx.save();
        ctx.strokeStyle = hintColor;
        ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 9]);
        ctx.beginPath();
        ctx.moveTo(auto.x1, auto.y1);
        ctx.lineTo(auto.x2, auto.y2);
        ctx.stroke();
        ctx.setLineDash([]);

        const mx = (auto.x1 + auto.x2) / 2;
        const my = (auto.y1 + auto.y2) / 2 - 20;
        const label = `B · ✦ ${auto.cost}`;
        ctx.font = '700 11px Inter, sans-serif';
        const tw = ctx.measureText(label).width + 16;
        ctx.fillStyle = 'rgba(10, 18, 36, 0.72)';
        ctx.strokeStyle = hintColor;
        ctx.lineWidth = 1.2;
        roundRect(mx - tw / 2, my - 10, tw, 20, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = auto.affordable ? '#aef8ff' : '#ff9db3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, mx, my);
        ctx.restore();
      }
    }

    if (pointer.dragging && mode === 'playing') {
      drawBridge(
        {
          x1: pointer.startX,
          y1: pointer.startY,
          x2: pointer.endX,
          y2: pointer.endY,
        },
        true
      );
    }

    drawPlayer();
    drawMotesAndParticles();

    // Subtle snap cursor halo when hovering near an anchor while playing
    if (mode === 'playing' && !pointer.dragging) {
      const snap = snapPoint(pointer.worldX, pointer.worldY);
      if (snap.snapped) {
        ctx.strokeStyle = 'rgba(130, 248, 255, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(snap.x, snap.y, 10 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
    ctx.restore();
  }

  // ----------------------------- Main Loop ----------------------------------
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    time += dt;

    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 22);
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.add('hidden');
    }

    if (mode === 'playing' && countdownActive && countdownRemaining > 0) {
      countdownRemaining = Math.max(0, countdownRemaining - dt);
      const countdownSecond = Math.ceil(countdownRemaining);
      if (countdownSecond !== countdownLastSecond) {
        countdownLastSecond = countdownSecond;
        updateHUD();
      }
      if (countdownRemaining <= 0) {
        countdownActive = false;
        sfx.playDeny();
        screenShake = Math.max(screenShake, 10);
        showToast('Time expired — the stage resets!', 2.2);
        loadLevel(levelIndex, false);
      }
    }

    if (mode === 'playing') {
      energy = Math.min(maxEnergy, energy + AETHER_REGEN_PER_SECOND * dt);

      for (let i = bridges.length - 1; i >= 0; i--) {
        const bridge = bridges[i];
        const age = time - bridge.createdAt;
        bridge.stability = clamp(1 - age / BRIDGE_DURATION, 0, 1);
        if (age >= BRIDGE_DURATION) {
          bridges.splice(i, 1);
          spawnBridgeSparkles(bridge, '#ff9db8');
          showToast('Magic Bridge stability expired', 1.2);
          updateHUD();
        }
      }
    }

    if (mode === 'playing') {
      updatePlatforms(dt);
      updateMovingObstacles(dt);
      updateMagicalBarriers(dt);
    }
    if (mode === 'playing') {
      updatePlayer(dt);
    }
    updateCamera(dt);
    updateAmbient(dt);
    render();
    renderCharacterPreviews();

    requestAnimationFrame(loop);
  }

  // ----------------------------- Input Events -------------------------------
  window.addEventListener('resize', resizeCanvas);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'playing') {
      setMode('paused');
    }
  });

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }

    if (mode === 'home') {
      if (code === 'Enter' || code === 'Space') {
        sfx.unlock();
        sfx.playWeaveBridge();
        setMode('title');
      }
      return;
    }

    if (mode === 'instructions' || mode === 'exit') {
      if (code === 'Escape' || code === 'Enter') setMode('home');
      return;
    }

    if (mode === 'title') {
      if (code === 'Escape') {
        setMode('home');
        return;
      }
      if (code === 'ArrowLeft' || code === 'KeyA') selectCharacter('witch');
      if (code === 'ArrowRight' || code === 'KeyD') selectCharacter('wizard');
      if (code === 'Enter') {
        sfx.unlock();
        loadLevel(0, true);
      }
      return;
    }

    if (mode === 'story' && (code === 'Space' || code === 'Enter')) {
      setMode('playing');
      showToast(`${levelDef.name} — ${maxEnergy} Aether`, 1.9);
      return;
    }

    if (mode === 'paused') {
      if (code === 'Escape' || code === 'Enter') {
        setMode('playing');
        showToast('Adventure resumed', 1.1);
      }
      return;
    }

    if (mode !== 'playing') return;

    if (code === 'Escape') {
      setMode('paused');
      return;
    }

    if (code === 'KeyA' || code === 'ArrowLeft') keys.left = true;
    if (code === 'KeyD' || code === 'ArrowRight') keys.right = true;
    if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') {
      keys.jump = true;
      player.jumpBufferTimer = JUMP_BUFFER;
    }
    if (code === 'KeyB' || code === 'KeyE') castAutoBridge();
    if (code === 'KeyZ') undoLastBridge();
    if (code === 'KeyC') clearAllBridges();
    if (code === 'KeyR') {
      loadLevel(levelIndex, false);
      sfx.playRespawn();
    }
    if (code === 'Tab') {
      overviewMode = !overviewMode;
      btnOverview.classList.toggle('active', overviewMode);
    }
    if (code === 'KeyM') toggleMute();
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'KeyA' || code === 'ArrowLeft') keys.left = false;
    if (code === 'KeyD' || code === 'ArrowRight') keys.right = false;
    if (code === 'KeyW' || code === 'ArrowUp' || code === 'Space') {
      keys.jump = false;
      // Variable jump height: release jump early for crisp short hops
      if (mode === 'playing' && player.vy < -180 && player.boostCooldown <= 0) {
        player.vy *= 0.56;
      }
    }
  });

  window.addEventListener('blur', () => {
    keys.left = false;
    keys.right = false;
    keys.jump = false;
  });

  canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (mode !== 'playing') return;
    if (pointer.dragging) {
      pointer.dragging = false;
      updateHUD();
      showToast('Bridge cancelled', 1.0);
    } else {
      undoLastBridge();
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || mode !== 'playing') return;
    sfx.unlock();
    const w = screenToWorld(e.clientX, e.clientY);
    const snap = snapPoint(w.x, w.y);
    pointer.dragging = true;
    pointer.startX = snap.x;
    pointer.startY = snap.y;
    pointer.endX = snap.x;
    pointer.endY = snap.y;
    pointer.snappedStart = snap.snapped;
    evaluateBridgePreview();
    updateHUD();
  });

  window.addEventListener('pointermove', (e) => {
    pointer.screenX = e.clientX;
    pointer.screenY = e.clientY;
    const w = screenToWorld(e.clientX, e.clientY);
    pointer.worldX = w.x;
    pointer.worldY = w.y;

    // Subtle smart auto-bridge hint when near a gap (press B / E or click Cast)
    if (mode === 'playing' && !pointer.dragging) {
      const auto = findAutoBridgeTarget();
      if (auto && !auto.blocked) {
        const hintColor = auto.affordable ? 'rgba(130, 245, 255, 0.58)' : 'rgba(255, 110, 140, 0.58)';
        ctx.save();
        ctx.strokeStyle = hintColor;
        ctx.lineWidth = 3.5;
        ctx.setLineDash([8, 9]);
        ctx.beginPath();
        ctx.moveTo(auto.x1, auto.y1);
        ctx.lineTo(auto.x2, auto.y2);
        ctx.stroke();
        ctx.setLineDash([]);

        const mx = (auto.x1 + auto.x2) / 2;
        const my = (auto.y1 + auto.y2) / 2 - 20;
        const label = `B · ✦ ${auto.cost}`;
        ctx.font = '700 11px Inter, sans-serif';
        const tw = ctx.measureText(label).width + 16;
        ctx.fillStyle = 'rgba(10, 18, 36, 0.72)';
        ctx.strokeStyle = hintColor;
        ctx.lineWidth = 1.2;
        roundRect(mx - tw / 2, my - 10, tw, 20, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = auto.affordable ? '#aef8ff' : '#ff9db3';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, mx, my);
        ctx.restore();
      }
    }

    if (pointer.dragging && mode === 'playing') {
      const snap = snapPoint(w.x, w.y);
      pointer.endX = snap.x;
      pointer.endY = snap.y;
      pointer.snappedEnd = snap.snapped;
      evaluateBridgePreview();
      updateHUD();
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (e.button !== 0 || !pointer.dragging) return;
    const w = screenToWorld(e.clientX, e.clientY);
    const snap = snapPoint(w.x, w.y);
    pointer.endX = snap.x;
    pointer.endY = snap.y;
    pointer.dragging = false;
    commitBridge();
  });

  // ----------------------------- UI Button Wiring ---------------------------
  function toggleMute() {
    sfx.muted = !sfx.muted;
    muteIcon.textContent = sfx.muted ? '✕' : '♪';
    btnMute.classList.toggle('active', sfx.muted);
  }

  function selectCharacter(charId, playSound = true) {
    if (charId !== 'witch' && charId !== 'wizard') return;
    selectedChar = charId;
    saveSelectedChar(charId);
    document.querySelectorAll('.char-card').forEach((card) => {
      const isSelected = card.dataset.char === selectedChar;
      card.classList.toggle('selected', isSelected);
      card.setAttribute('aria-pressed', String(isSelected));
      const badge = card.querySelector('.char-check');
      if (badge) badge.textContent = isSelected ? '✓ SELECTED' : 'SELECT';
    });
    updateHUD();
    if (playSound) {
      sfx.unlock();
      if (charId === 'witch') {
        sfx.tone(659.25, 0.22, 'sine', 0.06, 0);
        sfx.tone(880, 0.28, 'triangle', 0.05, 0.06);
      } else {
        sfx.tone(440, 0.22, 'triangle', 0.06, 0);
        sfx.tone(659.25, 0.3, 'sine', 0.055, 0.06);
      }
    }
  }

  document.querySelectorAll('.char-card').forEach((card) => {
    card.addEventListener('click', () => selectCharacter(card.dataset.char, true));
    card.addEventListener('pointerenter', () => {
      hoveredChar = card.dataset.char;
    });
    card.addEventListener('pointerleave', () => {
      hoveredChar = null;
    });
  });

  btnStartGame.addEventListener('click', () => {
    sfx.unlock();
    sfx.playWeaveBridge();
    refreshTitleStars();
    setMode('title');
  });

  btnInstructions.addEventListener('click', () => {
    sfx.unlock();
    sfx.tone(587.33, 0.2, 'sine', 0.055, 0);
    setMode('instructions');
  });

  btnCloseInstructions.addEventListener('click', () => {
    sfx.unlock();
    sfx.tone(440, 0.16, 'sine', 0.045, 0);
    setMode('home');
  });

  btnExit.addEventListener('click', () => {
    sfx.unlock();
    sfx.tone(392, 0.28, 'sine', 0.05, 0, 261.6);
    // Attempt browser tab close; always present graceful farewell screen if blocked
    try {
      window.close();
    } catch {}
    setMode('exit');
  });

  btnReturnFromExit.addEventListener('click', () => {
    sfx.unlock();
    sfx.tone(523.25, 0.22, 'sine', 0.05, 0);
    setMode('home');
  });

  btnBackHome.addEventListener('click', () => {
    sfx.unlock();
    sfx.tone(440, 0.16, 'sine', 0.045, 0);
    setMode('home');
  });

  btnPlay.addEventListener('click', () => {
    sfx.unlock();
    loadLevel(0, true);
  });

  document.querySelectorAll('.lvl-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.unlock();
      loadLevel(Number(btn.dataset.level), true);
    });
  });

  btnStoryStart.addEventListener('click', () => {
    sfx.unlock();
    setMode('playing');
    showToast(`${levelDef.name} — ${maxEnergy} Aether`, 1.9);
  });

  btnOverview.addEventListener('click', () => {
    overviewMode = !overviewMode;
    btnOverview.classList.toggle('active', overviewMode);
  });

  btnCast.addEventListener('click', castAutoBridge);
  btnUndo.addEventListener('click', undoLastBridge);
  btnClear.addEventListener('click', clearAllBridges);
  btnRestart.addEventListener('click', () => {
    loadLevel(levelIndex, false);
    sfx.playRespawn();
  });
  btnPause.addEventListener('click', () => setMode('paused'));
  btnResume.addEventListener('click', () => {
    setMode('playing');
    showToast('Adventure resumed', 1.1);
  });
  btnPauseRestart.addEventListener('click', () => {
    loadLevel(levelIndex, false);
    sfx.playRespawn();
  });
  btnMute.addEventListener('click', toggleMute);

  btnReplayLevel.addEventListener('click', () => loadLevel(levelIndex, false));
  btnNextLevel.addEventListener('click', () => loadLevel(levelIndex + 1, true));
  btnReturnTitle.addEventListener('click', () => {
    refreshTitleStars();
    loadLevel(0, false);
    setMode('home');
  });

  // ----------------------------- Init ---------------------------------------
  resizeCanvas();
  selectCharacter(selectedChar, false);
  refreshTitleStars();
  loadLevel(0, false);
  setMode('home');
  requestAnimationFrame(loop);
})();
