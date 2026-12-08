(function (global) {
  'use strict';

  const MB = (global.MagicBridge = global.MagicBridge || {});
  const C = MB.CONSTANTS;

  const STATE = {
    START: 'START',
    PLAYING: 'PLAYING',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY'
  };

  class MagicBridgeGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.setupCanvasResolution();

      this.sound = new MB.SoundEngine();
      this.renderer = new MB.FantasyRenderer();
      this.particles = new MB.ParticleSystem();

      this.state = STATE.START;
      this.globalTime = 0;
      this.lastFrameTime = 0;

      // Progression & scoring
      this.selectedCharacter = 'wizard';
      this.currentLevelIdx = 0;
      this.committedScore = 0;
      this.levelGemScore = 0;
      this.totalBridgesCast = 0;
      this.totalGemsCollected = 0;
      this.levelGemsCollected = 0;
      this.levelBridgesCast = 0;

      // Active level objects
      this.level = null;
      this.player = null;
      this.platforms = [];
      this.bridges = [];
      this.gems = [];
      this.hazards = [];
      this.portal = null;
      this.energy = 100;
      this.maxEnergy = 100;
      this.timeLeft = 90;

      // Input state
      this.keys = {
        left: false,
        right: false
      };

      this.cacheDOM();
      this.bindEvents();
      this.loadLevel(0, false);
      this.syncHUD();
      this.showOverlay(STATE.START);

      requestAnimationFrame((ts) => this.loop(ts));
    }

    setupCanvasResolution() {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.canvas.width = C.WORLD_WIDTH * dpr;
      this.canvas.height = C.WORLD_HEIGHT * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    cacheDOM() {
      this.dom = {
        levelNum: document.getElementById('hud-level-num'),
        levelName: document.getElementById('hud-level-name'),
        energyBox: document.getElementById('hud-energy-box'),
        energyText: document.getElementById('hud-energy-text'),
        energyFill: document.getElementById('hud-energy-fill'),
        energyTrack: document.querySelector('.energy-track'),
        energySegments: document.querySelector('.energy-segments'),
        timerBox: document.getElementById('hud-timer-box'),
        timerVal: document.getElementById('hud-timer-val'),
        coinsBox: document.getElementById('hud-coins-box'),
        coinsVal: document.getElementById('hud-coins-val'),
        scoreVal: document.getElementById('hud-score-val'),
        tip: document.getElementById('hud-tip'),
        muteIcon: document.getElementById('mute-icon'),
        charCards: Array.from(document.querySelectorAll('.char-card')),

        overlays: {
          [STATE.START]: document.getElementById('overlay-start'),
          [STATE.LEVEL_COMPLETE]: document.getElementById('overlay-level-complete'),
          [STATE.GAME_OVER]: document.getElementById('overlay-game-over'),
          [STATE.VICTORY]: document.getElementById('overlay-victory')
        },

        lcTitle: document.getElementById('lc-title'),
        lcSubtitle: document.getElementById('lc-subtitle'),
        lcClearBonus: document.getElementById('lc-clear-bonus'),
        lcManaBonus: document.getElementById('lc-mana-bonus'),
        lcTimeBonus: document.getElementById('lc-time-bonus'),
        lcTotalScore: document.getElementById('lc-total-score'),

        goReason: document.getElementById('go-reason'),
        goLevel: document.getElementById('go-level'),
        goScore: document.getElementById('go-score'),

        vicScore: document.getElementById('vic-score'),
        vicBridges: document.getElementById('vic-bridges'),
        vicGems: document.getElementById('vic-gems'),
        vicRank: document.getElementById('vic-rank')
      };
    }

    bindEvents() {
      global.addEventListener('keydown', (e) => this.handleKeyDown(e));
      global.addEventListener('keyup', (e) => this.handleKeyUp(e));
      global.addEventListener('blur', () => {
        this.keys.left = false;
        this.keys.right = false;
      });
      global.addEventListener('resize', () => this.setupCanvasResolution());

      document.getElementById('btn-start-game').addEventListener('click', () => {
        this.startNewGame();
      });
      document.getElementById('btn-restart').addEventListener('click', (e) => {
        e.currentTarget.blur();
        if (this.state === STATE.START) {
          this.startNewGame();
        } else {
          this.restartCurrentLevel();
        }
      });
      document.getElementById('btn-mute').addEventListener('click', (e) => {
        e.currentTarget.blur();
        this.toggleMute();
      });
      document.getElementById('btn-next-level').addEventListener('click', () => {
        this.advanceLevel();
      });
      document.getElementById('btn-replay-level').addEventListener('click', () => {
        this.restartCurrentLevel();
      });
      document.getElementById('btn-retry-level').addEventListener('click', () => {
        this.restartCurrentLevel();
      });
      document.getElementById('btn-go-menu').addEventListener('click', () => {
        this.goToMainMenu();
      });
      document.getElementById('btn-play-again').addEventListener('click', () => {
        this.startNewGame();
      });
      document.getElementById('btn-vic-menu').addEventListener('click', () => {
        this.goToMainMenu();
      });

      for (const card of this.dom.charCards) {
        card.addEventListener('click', () => {
          this.selectCharacter(card.dataset.char);
        });
      }
    }

    selectCharacter(charId) {
      const normalized = charId === 'witch' ? 'witch' : 'wizard';
      this.selectedCharacter = normalized;
      for (const card of this.dom.charCards) {
        const isSelected = card.dataset.char === normalized;
        card.classList.toggle('active', isSelected);
        card.setAttribute('aria-pressed', String(isSelected));
      }
      if (this.player) {
        this.player.character = normalized;
      }
    }

    handleKeyDown(e) {
      const code = e.code;
      const preventKeys = ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
      if (preventKeys.includes(code)) {
        e.preventDefault();
      }

      if (code === 'KeyM' && !e.repeat) {
        this.toggleMute();
        return;
      }

      if (code === 'KeyR' && !e.repeat) {
        if (this.state === STATE.PLAYING || this.state === STATE.GAME_OVER) {
          this.restartCurrentLevel();
        }
        return;
      }

      if (this.state !== STATE.PLAYING) {
        if (code === 'Enter' && !e.repeat) {
          if (this.state === STATE.START || this.state === STATE.VICTORY) {
            this.startNewGame();
          } else if (this.state === STATE.LEVEL_COMPLETE) {
            this.advanceLevel();
          } else if (this.state === STATE.GAME_OVER) {
            this.restartCurrentLevel();
          }
        }
        return;
      }

      if (code === 'ArrowLeft' || code === 'KeyA') {
        this.keys.left = true;
      }
      if (code === 'ArrowRight' || code === 'KeyD') {
        this.keys.right = true;
      }
      if ((code === 'Space' || code === 'ArrowUp' || code === 'KeyW') && !e.repeat) {
        this.player.jumpBufferTimer = C.JUMP_BUFFER;
      }
      if (code === 'KeyE' && !e.repeat) {
        this.castMagicBridge();
      }
    }

    handleKeyUp(e) {
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') {
        this.keys.left = false;
      }
      if (code === 'ArrowRight' || code === 'KeyD') {
        this.keys.right = false;
      }
    }

    toggleMute() {
      const muted = this.sound.toggleMute();
      this.dom.muteIcon.textContent = muted ? '🔇' : '🔊';
    }

    startNewGame() {
      this.sound.init();
      this.currentLevelIdx = 0;
      this.committedScore = 0;
      this.scoreBeforeLevel = 0;
      this.totalBridgesCast = 0;
      this.totalGemsCollected = 0;
      this.loadLevel(0, true);
    }

    goToMainMenu() {
      this.state = STATE.START;
      this.committedScore = 0;
      this.scoreBeforeLevel = 0;
      this.totalBridgesCast = 0;
      this.totalGemsCollected = 0;
      this.loadLevel(0, false);
      this.showOverlay(STATE.START);
    }

    restartCurrentLevel() {
      this.sound.init();
      this.committedScore = this.scoreBeforeLevel;
      this.totalBridgesCast = this.bridgesBeforeLevel;
      this.totalGemsCollected = this.gemsBeforeLevel;
      this.loadLevel(this.currentLevelIdx, true);
    }

    advanceLevel() {
      if (this.currentLevelIdx + 1 < MB.LEVELS.length) {
        this.currentLevelIdx += 1;
        this.loadLevel(this.currentLevelIdx, true);
      } else {
        this.showVictory();
      }
    }

    loadLevel(idx, enterPlaying) {
      const lvl = MB.LEVELS[idx];
      this.level = lvl;
      this.maxEnergy = lvl.maxEnergy;
      this.energy = lvl.maxEnergy;
      this.timeLeft = lvl.timeLimit;
      this.levelGemScore = 0;
      this.levelGemsCollected = 0;
      this.levelBridgesCast = 0;
      this.scoreBeforeLevel = this.committedScore;
      this.bridgesBeforeLevel = this.totalBridgesCast;
      this.gemsBeforeLevel = this.totalGemsCollected;

      this.platforms = lvl.platforms.map((p) => new MB.Platform(p));
      this.hazards = lvl.hazards.map((h) => new MB.VoidHazard(h));
      this.gems = lvl.gems.map((g) => new MB.CollectibleGem(g.x, g.y));
      this.portal = new MB.Portal(lvl.portal);
      this.bridges = [];
      this.particles = new MB.ParticleSystem();
      this.player = new MB.WizardPlayer(lvl.spawn.x, lvl.spawn.y, this.selectedCharacter);
      this.keys.left = false;
      this.keys.right = false;
      if (this.dom.energyBox) {
        this.dom.energyBox.classList.remove('flash-error');
      }

      if (enterPlaying) {
        this.state = STATE.PLAYING;
        this.showOverlay(null);
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
      }
      this.syncHUD();
    }

    showOverlay(activeState) {
      Object.entries(this.dom.overlays).forEach(([key, el]) => {
        if (!el) return;
        el.classList.toggle('active', key === activeState);
      });
    }

    castMagicBridge() {
      if (this.player.castCooldown > 0) return;

      if (this.energy < C.BRIDGE_COST) {
        this.sound.playNoEnergy();
        this.player.castCooldown = 0.22;
        this.particles.addFloatingText(
          this.player.x + this.player.w / 2,
          this.player.y - 16,
          'Not enough energy!',
          '#fb7185'
        );
        this.dom.energyBox.classList.remove('flash-error');
        void this.dom.energyBox.offsetWidth;
        this.dom.energyBox.classList.add('flash-error');
        return;
      }

      const placement = MB.computeBridgePlacement(this.player);
      const bridge = new MB.MagicBridge(
        placement.x,
        placement.y,
        placement.w,
        placement.h,
        placement.facing
      );
      this.bridges.push(bridge);
      this.energy -= C.BRIDGE_COST;
      this.levelBridgesCast += 1;
      this.totalBridgesCast += 1;

      this.player.castCooldown = C.CAST_COOLDOWN;
      this.player.castAnimTimer = 0.25;
      this.sound.playCastBridge();

      // Shimmer particles across the summoned bridge
      for (let i = 0; i < 4; i++) {
        const px = bridge.x + ((i + 0.5) / 4) * bridge.w;
        this.particles.burst(px, bridge.y + bridge.h / 2, i % 2 === 0 ? '#38bdf8' : '#c084fc', 5, 85);
      }
      this.particles.addFloatingText(
        bridge.x + bridge.w / 2,
        bridge.y - 10,
        `-${C.BRIDGE_COST} Energy`,
        '#7dd3fc'
      );
      this.syncHUD();
    }

    loop(timestamp) {
      if (!this.lastFrameTime) {
        this.lastFrameTime = timestamp;
      }
      const rawDt = (timestamp - this.lastFrameTime) / 1000;
      this.lastFrameTime = timestamp;
      const dt = Math.min(rawDt, 0.033);
      this.globalTime += dt;

      if (this.state === STATE.PLAYING) {
        this.updatePlaying(dt);
      } else {
        // Keep ambient visual effects alive on overlays
        for (const p of this.platforms) {
          p.update(dt);
        }
        this.particles.update(dt);
      }

      this.render();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    updatePlaying(dt) {
      // Countdown timer
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.triggerGameOver('Spell Timer Expired!');
        return;
      }

      // Update world platforms & bridges
      for (const p of this.platforms) {
        p.update(dt);
      }
      for (const b of this.bridges) {
        b.update(dt);
      }

      this.updatePlayerPhysics(dt);
      if (this.state !== STATE.PLAYING) return;

      this.checkGems();
      this.checkHazards();
      this.checkPortal();

      this.particles.update(dt);
      this.syncHUD();
    }

    updatePlayerPhysics(dt) {
      const p = this.player;
      p.animTime += dt;
      if (p.castCooldown > 0) p.castCooldown = Math.max(0, p.castCooldown - dt);
      if (p.castAnimTimer > 0) p.castAnimTimer = Math.max(0, p.castAnimTimer - dt);
      if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

      // Carry player along moving ground platform
      if (p.onGround && p.groundPlatform) {
        const gp = p.groundPlatform;
        if (gp.type === 'phase' && !gp.isSolid) {
          p.onGround = false;
          p.groundPlatform = null;
        } else {
          p.x += gp.dx || 0;
          p.y += gp.dy || 0;
        }
      }

      // Horizontal input
      let moveDir = 0;
      if (this.keys.left) moveDir -= 1;
      if (this.keys.right) moveDir += 1;

      if (moveDir !== 0) {
        p.facing = moveDir;
        p.vx = moveDir * C.MOVE_SPEED;
        if (p.onGround) {
          p.walkCycle += dt;
        }
      } else {
        p.vx *= Math.pow(0.001, dt);
        if (Math.abs(p.vx) < 8) p.vx = 0;
      }

      // Coyote time & buffered jump
      if (p.onGround) {
        p.coyoteTimer = C.COYOTE_TIME;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
        p.vy = C.JUMP_VELOCITY;
        p.onGround = false;
        p.groundPlatform = null;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        this.sound.playJump();
        this.particles.burst(p.x + p.w / 2, p.y + p.h, '#a5b4fc', 7, 70);
      }

      // Apply gravity
      p.vy = Math.min(760, p.vy + C.GRAVITY * dt);

      // 1. Horizontal movement & solid terrain collision
      p.x += p.vx * dt;
      p.x = Math.max(0, Math.min(C.WORLD_WIDTH - p.w, p.x));

      for (const plat of this.platforms) {
        if (plat.type === 'phase' && !plat.isSolid) continue;
        if (this.rectsOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
          // Ignore slight top overlap when walking smoothly onto a flush ledge
          if (p.y + p.h <= plat.y + 6) continue;
          if (p.vx > 0) {
            p.x = plat.x - p.w;
            p.vx = 0;
          } else if (p.vx < 0) {
            p.x = plat.x + plat.w;
            p.vx = 0;
          }
        }
      }

      // 2. Vertical movement & platform/bridge landing
      const prevBottom = p.y + p.h;
      const prevTop = p.y;
      p.y += p.vy * dt;
      p.onGround = false;
      p.groundPlatform = null;

      // Solid terrain platforms
      for (const plat of this.platforms) {
        if (plat.type === 'phase' && !plat.isSolid) continue;
        if (!this.rectsOverlap(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) continue;

        const landingAllowance = plat.y + 12 + Math.max(0, plat.dy || 0);
        if (p.vy >= 0 && prevBottom <= landingAllowance) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.onGround = true;
          p.groundPlatform = plat;
        } else if (p.vy < 0 && prevTop >= plat.y + plat.h - 12) {
          p.y = plat.y + plat.h;
          p.vy = 0;
        }
      }

      // Solid walkable Magic Bridges (top-surface solid collision for smooth traversal)
      if (p.vy >= 0) {
        for (const bridge of this.bridges) {
          const horizOverlap = p.x + p.w > bridge.x && p.x < bridge.x + bridge.w;
          if (horizOverlap && prevBottom <= bridge.y + 12 && p.y + p.h >= bridge.y) {
            p.y = bridge.y - p.h;
            p.vy = 0;
            p.onGround = true;
            p.groundPlatform = bridge;
          }
        }
      }

      // Abyss check
      if (p.y > C.WORLD_HEIGHT + 28) {
        this.triggerGameOver('You fell into the Astral Abyss.');
      }
    }

    checkGems() {
      const cx = this.player.x + this.player.w / 2;
      const cy = this.player.y + this.player.h / 2;
      for (const gem of this.gems) {
        if (gem.collected) continue;
        const dx = cx - gem.x;
        const dy = cy - gem.y;
        if (dx * dx + dy * dy < 24 * 24) {
          gem.collected = true;
          this.levelGemScore += 50;
          this.levelGemsCollected += 1;
          this.totalGemsCollected += 1;
          this.sound.playGem();
          this.particles.sparkleBurst(
            gem.x,
            gem.y,
            ['#a855f7', '#c084fc', '#fbbf24', '#fef08a'],
            18,
            130
          );
          this.particles.addFloatingText(gem.x, gem.y - 12, '+50', '#fde047');
          if (this.dom.coinsBox) {
            this.dom.coinsBox.classList.remove('coin-pop');
            void this.dom.coinsBox.offsetWidth;
            this.dom.coinsBox.classList.add('coin-pop');
          }
        }
      }
    }

    checkHazards() {
      const p = this.player;
      for (const h of this.hazards) {
        // Slightly forgiving 3px inset on hazard hitbox
        if (
          this.rectsOverlap(
            p.x + 3,
            p.y + 3,
            p.w - 6,
            p.h - 4,
            h.x + 2,
            h.y + 3,
            h.w - 4,
            h.h - 3
          )
        ) {
          this.particles.burst(p.x + p.w / 2, p.y + p.h / 2, '#fb7185', 22, 150);
          this.triggerGameOver('Struck by corrupted Void Thorns!');
          return;
        }
      }
    }

    checkPortal() {
      const p = this.player;
      const port = this.portal;
      if (
        this.rectsOverlap(
          p.x,
          p.y,
          p.w,
          p.h,
          port.x + 6,
          port.y + 6,
          port.w - 12,
          port.h - 6
        )
      ) {
        this.completeLevel();
      }
    }

    completeLevel() {
      const clearBonus = 500 + this.level.id * 150;
      const manaBonus = this.energy * 6;
      const timeBonus = Math.ceil(this.timeLeft) * 10;

      this.committedScore =
        this.scoreBeforeLevel + this.levelGemScore + clearBonus + manaBonus + timeBonus;

      this.particles.burst(
        this.portal.x + this.portal.w / 2,
        this.portal.y + this.portal.h / 2,
        '#38bdf8',
        28,
        175
      );

      if (this.currentLevelIdx === MB.LEVELS.length - 1) {
        this.showVictory();
        return;
      }

      this.state = STATE.LEVEL_COMPLETE;
      this.sound.playLevelComplete();
      this.syncHUD();

      this.dom.lcTitle.textContent = `Level ${this.level.id} Complete!`;
      this.dom.lcSubtitle.textContent = `${this.level.name} cleared (${this.level.difficulty}).`;
      this.dom.lcClearBonus.textContent = `+${clearBonus}`;
      this.dom.lcManaBonus.textContent = `+${manaBonus}`;
      this.dom.lcTimeBonus.textContent = `+${timeBonus}`;
      this.dom.lcTotalScore.textContent = String(this.committedScore);
      this.showOverlay(STATE.LEVEL_COMPLETE);
    }

    showVictory() {
      this.state = STATE.VICTORY;
      this.sound.playVictory();
      this.syncHUD();

      let rank = 'Apprentice';
      if (this.committedScore >= 5200) {
        rank = this.selectedCharacter === 'witch' ? 'Grand Enchantress' : 'Grand Archmage';
      } else if (this.committedScore >= 4200) rank = 'Astral Master';
      else if (this.committedScore >= 3200) rank = 'Arcane Weaver';

      this.dom.vicScore.textContent = String(this.committedScore);
      this.dom.vicBridges.textContent = String(this.totalBridgesCast);
      this.dom.vicGems.textContent = String(this.totalGemsCollected);
      this.dom.vicRank.textContent = rank;
      this.showOverlay(STATE.VICTORY);
    }

    triggerGameOver(reason) {
      if (this.state !== STATE.PLAYING) return;
      this.state = STATE.GAME_OVER;
      this.sound.playGameOver();

      this.dom.goReason.textContent = reason;
      this.dom.goLevel.textContent = `${this.level.id} / ${MB.LEVELS.length}`;
      this.dom.goScore.textContent = String(this.scoreBeforeLevel);
      this.showOverlay(STATE.GAME_OVER);
      this.syncHUD();
    }

    syncHUD() {
      const lvl = this.level;
      this.dom.levelNum.textContent = `${lvl.id} / ${MB.LEVELS.length}`;
      this.dom.levelName.textContent = lvl.name;

      const maxBridges = Math.max(1, Math.floor(this.maxEnergy / C.BRIDGE_COST));
      if (this.dom.energySegments && this.dom.energySegments.childElementCount !== maxBridges) {
        this.dom.energySegments.style.gridTemplateColumns = `repeat(${maxBridges}, 1fr)`;
        this.dom.energySegments.innerHTML = '<span></span>'.repeat(maxBridges);
      }

      const bridgesLeft = Math.floor(this.energy / C.BRIDGE_COST);
      const pct = Math.max(0, Math.min(100, (this.energy / this.maxEnergy) * 100));
      this.dom.energyFill.style.width = `${pct}%`;
      this.dom.energyTrack.setAttribute('aria-valuenow', String(this.energy));
      this.dom.energyText.textContent = `${this.energy} / ${this.maxEnergy} (${bridgesLeft} ${
        bridgesLeft === 1 ? 'Bridge' : 'Bridges'
      })`;
      this.dom.energyBox.classList.toggle('low-energy', this.energy < C.BRIDGE_COST);

      // Format MM:SS
      const totalSecs = Math.ceil(this.timeLeft);
      const mins = Math.floor(totalSecs / 60);
      const secs = totalSecs % 60;
      this.dom.timerVal.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(
        2,
        '0'
      )}`;
      this.dom.timerBox.classList.toggle('timer-warn', totalSecs <= 20 && totalSecs > 10);
      this.dom.timerBox.classList.toggle('timer-critical', totalSecs <= 10);

      const displayScore =
        this.state === STATE.LEVEL_COMPLETE || this.state === STATE.VICTORY
          ? this.committedScore
          : this.scoreBeforeLevel + this.levelGemScore;
      if (this.dom.coinsVal) {
        this.dom.coinsVal.textContent = `${this.levelGemsCollected} / ${this.gems.length}`;
      }
      this.dom.scoreVal.textContent = String(displayScore);
      this.dom.tip.textContent = lvl.tip;
    }

    rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
      return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
    }

    render() {
      const ctx = this.ctx;
      this.renderer.drawBackground(ctx, this.globalTime, this.level.id);

      // Platforms
      for (const plat of this.platforms) {
        plat.draw(ctx, this.globalTime);
      }

      // Bridge preview while playing
      if (this.state === STATE.PLAYING) {
        const preview = MB.computeBridgePlacement(this.player);
        const canAfford = this.energy >= C.BRIDGE_COST;
        this.renderer.drawBridgePreview(ctx, preview, canAfford, this.globalTime);
      }

      // Conjured Magic Bridges
      for (const bridge of this.bridges) {
        bridge.draw(ctx);
      }

      // Hazards & Gems & Portal
      for (const hazard of this.hazards) {
        hazard.draw(ctx, this.globalTime);
      }
      for (const gem of this.gems) {
        gem.draw(ctx, this.globalTime);
      }
      this.portal.draw(ctx, this.globalTime);

      // Player
      this.player.draw(ctx);

      // Hints & Particles & Abyss mist
      this.renderer.drawHints(ctx, this.level.hints);
      this.particles.draw(ctx);
      this.renderer.drawAbyssMist(ctx, this.globalTime);
    }
  }

  global.addEventListener('DOMContentLoaded', () => {
    MB.game = new MagicBridgeGame();
  });
})(window);
