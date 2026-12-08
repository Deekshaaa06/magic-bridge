(function (global) {
  'use strict';

  if (
    global.CanvasRenderingContext2D &&
    !global.CanvasRenderingContext2D.prototype.roundRect
  ) {
    global.CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      const rad = typeof r === 'number' ? r : Array.isArray(r) ? r[0] : 0;
      const rr = Math.min(rad, w / 2, h / 2);
      this.moveTo(x + rr, y);
      this.lineTo(x + w - rr, y);
      this.quadraticCurveTo(x + w, y, x + w, y + rr);
      this.lineTo(x + w, y + h - rr);
      this.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      this.lineTo(x + rr, y + h);
      this.quadraticCurveTo(x, y + h, x, y + h - rr);
      this.lineTo(x, y + rr);
      this.quadraticCurveTo(x, y, x + rr, y);
      this.closePath();
      return this;
    };
  }

  const MB = (global.MagicBridge = global.MagicBridge || {});
  const C = MB.CONSTANTS;

  class Platform {
    constructor(cfg) {
      this.baseX = cfg.x;
      this.baseY = cfg.y;
      this.x = cfg.x;
      this.y = cfg.y;
      this.w = cfg.w;
      this.h = cfg.h;
      this.dx = 0;
      this.dy = 0;
      this.type = cfg.type || 'static';
      this.style = cfg.style || 'pillar';

      // Moving platform config
      this.moveType = cfg.moveType || 'horizontal';
      this.ampX = cfg.ampX || 0;
      this.ampY = cfg.ampY || 0;
      this.speed = cfg.speed || 1.2;
      this.elapsed = 0;

      // Phase platform config (changing stage geometry)
      this.period = cfg.period || 5.0;
      this.duty = cfg.duty || 0.65;
      this.phaseOffset = cfg.phaseOffset || 0;
      this.isSolid = true;
      this.isWarning = false;
      this.phaseAlpha = 1;
    }

    update(dt) {
      const prevX = this.x;
      const prevY = this.y;
      this.elapsed += dt;

      if (this.type === 'moving') {
        const wave = Math.sin(this.elapsed * this.speed);
        if (this.moveType === 'horizontal') {
          this.x = this.baseX + wave * this.ampX;
        } else if (this.moveType === 'vertical') {
          this.y = this.baseY + wave * this.ampY;
        }
      } else if (this.type === 'phase') {
        const cyclePos = ((this.elapsed / this.period) + this.phaseOffset) % 1;
        const solidEnd = this.duty;
        this.isSolid = cyclePos < solidEnd;
        const timeLeftSolid = (solidEnd - cyclePos) * this.period;
        this.isWarning = this.isSolid && timeLeftSolid < 1.05;

        if (this.isSolid) {
          this.phaseAlpha = this.isWarning
            ? 0.55 + 0.4 * Math.sin(this.elapsed * 22)
            : 1;
        } else {
          this.phaseAlpha = 0.22 + 0.06 * Math.sin(this.elapsed * 4);
        }
      }

      this.dx = this.x - prevX;
      this.dy = this.y - prevY;
    }

    draw(ctx, time) {
      ctx.save();
      if (this.type === 'phase') {
        ctx.globalAlpha = this.phaseAlpha;
      }

      const grad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + Math.min(this.h, 80));
      if (this.type === 'moving') {
        grad.addColorStop(0, '#3b2d7a');
        grad.addColorStop(1, '#1c1545');
      } else if (this.type === 'phase') {
        grad.addColorStop(0, this.isSolid ? '#312e81' : '#1e1b4b');
        grad.addColorStop(1, '#111033');
      } else {
        grad.addColorStop(0, '#2a1f5d');
        grad.addColorStop(0.35, '#19123f');
        grad.addColorStop(1, '#0c0824');
      }

      const radius = this.style === 'pillar' ? 6 : 8;
      this._roundRect(ctx, this.x, this.y, this.w, this.h, radius);
      ctx.fillStyle = grad;
      ctx.fill();

      // Top arcane rim highlight
      const rimColor =
        this.type === 'moving'
          ? '#38bdf8'
          : this.type === 'phase'
          ? this.isWarning
            ? '#fbbf24'
            : '#c084fc'
          : '#818cf8';

      ctx.fillStyle = rimColor;
      ctx.shadowColor = rimColor;
      ctx.shadowBlur = this.type === 'phase' && !this.isSolid ? 2 : 10;
      this._roundRect(ctx, this.x + 1, this.y, this.w - 2, 5, 3);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Stone / rune detailing
      ctx.strokeStyle =
        this.type === 'phase' && !this.isSolid
          ? 'rgba(192, 132, 252, 0.35)'
          : 'rgba(165, 180, 252, 0.25)';
      ctx.lineWidth = 1.2;
      if (this.type === 'phase' && !this.isSolid) {
        ctx.setLineDash([5, 5]);
      }
      this._roundRect(ctx, this.x, this.y, this.w, this.h, radius);
      ctx.stroke();
      ctx.setLineDash([]);

      // Moving arrow runes
      if (this.type === 'moving') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const glyph = this.moveType === 'horizontal' ? '◂ ◈ ▸' : '▴ ◈ ▾';
        ctx.fillText(glyph, this.x + this.w / 2, this.y + this.h / 2 + 2);
      }

      // Phase countdown ring/dots
      if (this.type === 'phase') {
        const pulse = 0.6 + 0.4 * Math.sin(time * 5);
        ctx.fillStyle = this.isSolid
          ? this.isWarning
            ? `rgba(251, 191, 36, ${pulse})`
            : 'rgba(192, 132, 252, 0.75)'
          : 'rgba(148, 163, 184, 0.4)';
        const dotCount = 3;
        const spacing = 12;
        const startX = this.x + this.w / 2 - ((dotCount - 1) * spacing) / 2;
        for (let i = 0; i < dotCount; i++) {
          ctx.beginPath();
          ctx.arc(startX + i * spacing, this.y + this.h / 2 + 2, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + w - rr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
      ctx.lineTo(x + w, y + h - rr);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      ctx.lineTo(x + rr, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.closePath();
    }
  }

  class MagicBridge {
    constructor(x, y, w, h, facing) {
      this.x = x;
      this.y = y;
      this.w = w;
      this.h = h;
      this.facing = facing;
      this.age = 0;
      this.spawnDuration = 0.22;
    }

    update(dt) {
      this.age += dt;
    }

    draw(ctx) {
      const progress = Math.min(1, this.age / this.spawnDuration);
      const ease = 1 - Math.pow(1 - progress, 3);
      const currentW = this.w * ease;
      const drawX = this.facing === 1 ? this.x : this.x + (this.w - currentW);
      const shimmer = 0.75 + 0.25 * Math.sin(this.age * 6);

      ctx.save();
      // Outer magical aura
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 16 * shimmer;

      const grad = ctx.createLinearGradient(drawX, this.y, drawX + currentW, this.y);
      grad.addColorStop(0, 'rgba(168, 85, 247, 0.92)');
      grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.96)');
      grad.addColorStop(1, 'rgba(192, 132, 252, 0.92)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(drawX, this.y, currentW, this.h, 7);
      ctx.fill();

      // Bright crystalline core line
      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(224, 242, 254, ${0.72 * shimmer})`;
      ctx.beginPath();
      ctx.roundRect(drawX + 3, this.y + 3, Math.max(0, currentW - 6), 3.5, 2);
      ctx.fill();

      // Glowing arcane rune diamonds along the bridge
      if (currentW > 24) {
        const count = 4;
        for (let i = 0; i < count; i++) {
          const rx = drawX + ((i + 0.5) / count) * currentW;
          const ry = this.y + this.h / 2 + 1;
          const pulse = 0.5 + 0.5 * Math.sin(this.age * 5 + i * 1.1);
          ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + 0.45 * pulse})`;
          ctx.beginPath();
          ctx.moveTo(rx, ry - 3);
          ctx.lineTo(rx + 3, ry);
          ctx.lineTo(rx, ry + 3);
          ctx.lineTo(rx - 3, ry);
          ctx.closePath();
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  /**
   * Computes deterministic, ledge-aligned placement for a Magic Bridge.
   */
  function computeBridgePlacement(player) {
    const bw = C.BRIDGE_WIDTH;
    const bh = C.BRIDGE_HEIGHT;
    let bx;
    let by;

    const gp = player.groundPlatform;
    if (player.onGround && gp) {
      by = gp.y;
      if (player.facing === 1) {
        const nearRightEdge = player.x + player.w >= gp.x + gp.w - 44;
        bx = nearRightEdge ? gp.x + gp.w - 6 : player.x + player.w * 0.65;
      } else {
        const nearLeftEdge = player.x <= gp.x + 44;
        bx = nearLeftEdge ? gp.x - bw + 6 : player.x + player.w * 0.35 - bw;
      }
    } else {
      by = player.y + player.h + 2;
      bx =
        player.facing === 1
          ? player.x + player.w * 0.35
          : player.x + player.w * 0.65 - bw;
    }

    bx = Math.max(4, Math.min(C.WORLD_WIDTH - bw - 4, bx));
    by = Math.max(60, Math.min(C.WORLD_HEIGHT - 22, by));

    return { x: bx, y: by, w: bw, h: bh, facing: player.facing };
  }

  class WizardPlayer {
    constructor(x, y, character = 'wizard') {
      this.x = x;
      this.y = y;
      this.w = C.PLAYER_WIDTH;
      this.h = C.PLAYER_HEIGHT;
      this.character = character === 'witch' ? 'witch' : 'wizard';
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.onGround = false;
      this.groundPlatform = null;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.castCooldown = 0;
      this.castAnimTimer = 0;
      this.animTime = 0;
      this.walkCycle = 0;
    }

    draw(ctx) {
      const cx = this.x + this.w / 2;
      const bottomY = this.y + this.h;
      const isMoving = Math.abs(this.vx) > 15 && this.onGround;
      const bob = this.onGround
        ? isMoving
          ? Math.abs(Math.sin(this.walkCycle * 11)) * -2.5
          : Math.sin(this.animTime * 3.5) * 1.3
        : 0;

      ctx.save();
      ctx.translate(cx, bottomY + bob);
      ctx.scale(this.facing, 1);

      // Soft magic ground shadow if on ground
      if (this.onGround) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(0, -bob, 14, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Animated boots
      const stride = isMoving ? Math.sin(this.walkCycle * 11) * 5 : this.onGround ? 0 : 3;
      ctx.fillStyle = this.character === 'witch' ? '#2e1065' : '#1e1b4b';
      ctx.beginPath();
      ctx.roundRect(-9 + stride, -7, 7, 7, 3);
      ctx.roundRect(2 - stride, -7, 7, 7, 3);
      ctx.fill();

      if (this.character === 'witch') {
        this._drawWitchBody(ctx, isMoving);
      } else {
        this._drawWizardBody(ctx);
      }

      ctx.restore();
    }

    _drawWizardBody(ctx) {
      // Flowing arcane cloak / robe
      const robeGrad = ctx.createLinearGradient(0, -30, 0, -4);
      robeGrad.addColorStop(0, '#5b21b6');
      robeGrad.addColorStop(1, '#312e81');
      ctx.fillStyle = robeGrad;
      ctx.beginPath();
      ctx.moveTo(-10, -26);
      ctx.lineTo(10, -26);
      ctx.lineTo(13, -5);
      ctx.lineTo(-13, -5);
      ctx.closePath();
      ctx.fill();

      // Gold/cyan robe trim
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.lineTo(12, -6);
      ctx.stroke();

      // Face / head under hood
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(1, -28, 7.5, 0, Math.PI * 2);
      ctx.fill();

      // Glowing eyes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2, -30, 2.2, 3.2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(2.3, -29.6, 1.5, 1.5);

      // Wizard hat brim & cone
      ctx.fillStyle = '#4c1d95';
      ctx.beginPath();
      ctx.ellipse(0, -33, 14, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      const hatGrad = ctx.createLinearGradient(-4, -50, 6, -33);
      hatGrad.addColorStop(0, '#7c3aed');
      hatGrad.addColorStop(1, '#3b0764');
      ctx.fillStyle = hatGrad;
      ctx.beginPath();
      ctx.moveTo(-9, -34);
      ctx.quadraticCurveTo(-2, -49, -6, -52);
      ctx.quadraticCurveTo(4, -47, 8, -34);
      ctx.closePath();
      ctx.fill();

      // Hat ribbon
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-7.5, -36, 15, 2.5);

      // Wizard staff held in front
      const castThrust = this.castAnimTimer > 0 ? Math.sin((this.castAnimTimer / 0.25) * Math.PI) * 6 : 0;
      ctx.save();
      ctx.translate(11 + castThrust, -18);
      ctx.rotate(this.castAnimTimer > 0 ? 0.35 : 0.14);

      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -14);
      ctx.stroke();

      // Staff orb
      const orbPulse = 1 + 0.22 * Math.sin(this.animTime * 8);
      const orbRadius = (this.castAnimTimer > 0 ? 6.5 : 4.2) * orbPulse;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = this.castAnimTimer > 0 ? 20 : 12;
      ctx.fillStyle = this.castAnimTimer > 0 ? '#e0f2fe' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, -16, orbRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawWitchBody(ctx, isMoving) {
      const sway = isMoving
        ? Math.sin(this.walkCycle * 11) * 2.2
        : !this.onGround
        ? -2.5
        : Math.sin(this.animTime * 3.5) * 0.8;

      // Flowing dark-plum hair behind shoulders
      ctx.fillStyle = '#3b0764';
      ctx.beginPath();
      ctx.moveTo(-6, -32);
      ctx.quadraticCurveTo(-13 - sway * 0.5, -23, -10 - sway, -14);
      ctx.quadraticCurveTo(-5, -15, -2, -23);
      ctx.closePath();
      ctx.fill();

      // Layered violet-plum witch cloak & flared dress
      const dressGrad = ctx.createLinearGradient(0, -29, 0, -4);
      dressGrad.addColorStop(0, '#9333ea');
      dressGrad.addColorStop(0.55, '#6b21a8');
      dressGrad.addColorStop(1, '#3b0764');
      ctx.fillStyle = dressGrad;
      ctx.beginPath();
      ctx.moveTo(-8, -25);
      ctx.lineTo(7, -25);
      ctx.quadraticCurveTo(11, -15, 14 - sway * 0.4, -5);
      ctx.lineTo(-14 - sway * 0.6, -5);
      ctx.quadraticCurveTo(-11, -15, -8, -25);
      ctx.closePath();
      ctx.fill();

      // Rose-gold & violet enchanted hem trim
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-13 - sway * 0.55, -6);
      ctx.lineTo(13 - sway * 0.35, -6);
      ctx.stroke();

      // Golden waist sash
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-7.5, -20, 15, 2.2);

      // Face / head
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(1, -28, 7.2, 0, Math.PI * 2);
      ctx.fill();

      // Rosy cheek & glowing amethyst eye
      ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
      ctx.beginPath();
      ctx.arc(2.5, -25.6, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(2.2, -30, 2.2, 3.1);
      ctx.fillStyle = '#e879f9';
      ctx.fillRect(2.5, -29.6, 1.5, 1.5);

      // Side hair lock
      ctx.fillStyle = '#4c1d95';
      ctx.beginPath();
      ctx.ellipse(-4.5, -27, 2.4, 5, 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Wide-brimmed curved Witch hat
      ctx.fillStyle = '#4c1d95';
      ctx.beginPath();
      ctx.ellipse(0, -33, 15.5, 3.9, 0, 0, Math.PI * 2);
      ctx.fill();

      const hatGrad = ctx.createLinearGradient(-5, -52, 7, -33);
      hatGrad.addColorStop(0, '#a855f7');
      hatGrad.addColorStop(1, '#4c1d95');
      ctx.fillStyle = hatGrad;
      ctx.beginPath();
      ctx.moveTo(-9.5, -34);
      ctx.quadraticCurveTo(-5, -47, -10, -52);
      ctx.quadraticCurveTo(2, -48, 8.5, -34);
      ctx.closePath();
      ctx.fill();

      // Magenta hat band & golden star buckle
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(-8, -36, 16, 2.5);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(0.5, -36.6, 3.6, 3.6);

      // Witch crystal wand-staff held in front
      const castThrust = this.castAnimTimer > 0 ? Math.sin((this.castAnimTimer / 0.25) * Math.PI) * 6 : 0;
      ctx.save();
      ctx.translate(11 + castThrust, -18);
      ctx.rotate(this.castAnimTimer > 0 ? 0.36 : 0.14);

      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -14);
      ctx.stroke();

      // Violet + golden crystal orb
      const orbPulse = 1 + 0.22 * Math.sin(this.animTime * 8);
      const orbRadius = (this.castAnimTimer > 0 ? 6.5 : 4.2) * orbPulse;
      ctx.shadowColor = '#c084fc';
      ctx.shadowBlur = this.castAnimTimer > 0 ? 22 : 13;
      ctx.fillStyle = this.castAnimTimer > 0 ? '#fae8ff' : '#c084fc';
      ctx.beginPath();
      ctx.arc(0, -16, orbRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, -16, orbRadius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  class Portal {
    constructor(cfg) {
      this.x = cfg.x;
      this.y = cfg.y;
      this.w = cfg.w;
      this.h = cfg.h;
    }

    draw(ctx, time) {
      const cx = this.x + this.w / 2;
      const cy = this.y + this.h / 2;

      ctx.save();
      // Stone arch frame
      ctx.fillStyle = '#312e81';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(this.x - 4, this.y - 4, this.w + 8, this.h + 4, [24, 24, 4, 4]);
      ctx.fill();
      ctx.stroke();

      // Swirling astral vortex inside
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 22;
      const vortexGrad = ctx.createRadialGradient(
        cx,
        cy,
        4,
        cx,
        cy,
        this.h * 0.52
      );
      vortexGrad.addColorStop(0, '#f0f9ff');
      vortexGrad.addColorStop(0.38, '#38bdf8');
      vortexGrad.addColorStop(0.75, '#7c3aed');
      vortexGrad.addColorStop(1, '#1e1b4b');

      ctx.fillStyle = vortexGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, this.w * 0.38, this.h * 0.43, 0, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting rune sparkles
      ctx.shadowBlur = 0;
      for (let i = 0; i < 4; i++) {
        const angle = time * 2.6 + (i * Math.PI) / 2;
        const rx = cx + Math.cos(angle) * (this.w * 0.28);
        const ry = cy + Math.sin(angle) * (this.h * 0.34);
        ctx.fillStyle = i % 2 === 0 ? '#bae6fd' : '#f5d0fe';
        ctx.beginPath();
        ctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Label above portal
      ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PORTAL', cx, this.y - 10);
      ctx.restore();
    }
  }

  class CollectibleGem {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.r = 11;
      this.collected = false;
    }

    draw(ctx, time) {
      if (this.collected) return;
      const bob = Math.sin(time * 4 + this.x * 0.05) * 4;
      const cy = this.y + bob;
      const spin = Math.max(0.32, Math.abs(Math.cos(time * 3.1 + this.x * 0.04)));
      const rx = 10.5 * spin;
      const ry = 10.5;
      const glowPulse = 0.78 + 0.22 * Math.sin(time * 5 + this.x);

      ctx.save();

      // Orbiting purple & golden arcane sparkles
      for (let i = 0; i < 3; i++) {
        const ang = time * 2.8 + i * ((Math.PI * 2) / 3) + this.x * 0.03;
        const sx = this.x + Math.cos(ang) * 14;
        const sy = cy + Math.sin(ang) * 10;
        ctx.fillStyle = i === 1 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(192, 132, 252, 0.85)';
        ctx.beginPath();
        ctx.arc(sx, sy, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer purple-gold enchanted aura
      ctx.shadowColor = Math.sin(time * 4 + this.x) > 0 ? '#c084fc' : '#fbbf24';
      ctx.shadowBlur = 16 * glowPulse;

      // Golden coin rim
      const rimGrad = ctx.createLinearGradient(this.x - rx, cy - ry, this.x + rx, cy + ry);
      rimGrad.addColorStop(0, '#fef08a');
      rimGrad.addColorStop(0.5, '#fbbf24');
      rimGrad.addColorStop(1, '#d97706');

      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.ellipse(this.x, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Inner purple-violet coin face
      ctx.shadowBlur = 0;
      const faceGrad = ctx.createRadialGradient(this.x - rx * 0.25, cy - 3, 1, this.x, cy, ry * 0.85);
      faceGrad.addColorStop(0, '#e879f9');
      faceGrad.addColorStop(0.45, '#9333ea');
      faceGrad.addColorStop(1, '#4c1d95');

      ctx.fillStyle = faceGrad;
      ctx.beginPath();
      ctx.ellipse(this.x, cy, rx * 0.74, ry * 0.74, 0, 0, Math.PI * 2);
      ctx.fill();

      // Golden 4-point arcane star emblem on coin face
      if (spin > 0.42) {
        const starW = 4.2 * spin;
        const starH = 4.8;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(this.x, cy - starH);
        ctx.lineTo(this.x + starW * 0.35, cy - starH * 0.3);
        ctx.lineTo(this.x + starW, cy);
        ctx.lineTo(this.x + starW * 0.35, cy + starH * 0.3);
        ctx.lineTo(this.x, cy + starH);
        ctx.lineTo(this.x - starW * 0.35, cy + starH * 0.3);
        ctx.lineTo(this.x - starW, cy);
        ctx.lineTo(this.x - starW * 0.35, cy - starH * 0.3);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }
  }

  class VoidHazard {
    constructor(cfg) {
      this.x = cfg.x;
      this.y = cfg.y;
      this.w = cfg.w;
      this.h = cfg.h;
    }

    draw(ctx, time) {
      const pulse = 0.7 + 0.3 * Math.sin(time * 7);
      ctx.save();
      ctx.shadowColor = '#fb7185';
      ctx.shadowBlur = 12 * pulse;
      ctx.fillStyle = '#e11d48';

      const spikes = Math.max(2, Math.floor(this.w / 7));
      const sw = this.w / spikes;
      for (let i = 0; i < spikes; i++) {
        const sx = this.x + i * sw;
        ctx.beginPath();
        ctx.moveTo(sx, this.y + this.h);
        ctx.lineTo(sx + sw / 2, this.y);
        ctx.lineTo(sx + sw, this.y + this.h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  class ParticleSystem {
    constructor() {
      this.particles = [];
      this.texts = [];
    }

    burst(x, y, color, count = 16, speed = 130) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = (0.35 + Math.random() * 0.65) * speed;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 25,
          life: 0.4 + Math.random() * 0.45,
          maxLife: 0.85,
          size: 2 + Math.random() * 3.5,
          color,
          shape: 'dot'
        });
      }
    }

    sparkleBurst(x, y, colors, count = 18, speed = 135) {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.35;
        const mag = (0.4 + Math.random() * 0.65) * speed;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 30,
          life: 0.5 + Math.random() * 0.45,
          maxLife: 0.95,
          size: 3 + Math.random() * 3.5,
          color: colors[i % colors.length],
          shape: i % 2 === 0 ? 'star' : 'dot'
        });
      }
    }

    addFloatingText(x, y, text, color = '#7dd3fc') {
      this.texts.push({
        x,
        y,
        text,
        color,
        life: 1.15,
        maxLife: 1.15
      });
    }

    update(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 180 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      for (let i = this.texts.length - 1; i >= 0; i--) {
        const t = this.texts[i];
        t.y -= 28 * dt;
        t.life -= dt;
        if (t.life <= 0) {
          this.texts.splice(i, 1);
        }
      }
    }

    draw(ctx) {
      ctx.save();
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        if (p.shape === 'star') {
          const r = p.size * alpha + 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - r);
          ctx.lineTo(p.x + r * 0.32, p.y - r * 0.32);
          ctx.lineTo(p.x + r, p.y);
          ctx.lineTo(p.x + r * 0.32, p.y + r * 0.32);
          ctx.lineTo(p.x, p.y + r);
          ctx.lineTo(p.x - r * 0.32, p.y + r * 0.32);
          ctx.lineTo(p.x - r, p.y);
          ctx.lineTo(p.x - r * 0.32, p.y - r * 0.32);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.shadowBlur = 0;

      ctx.font = 'bold 13px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      for (const t of this.texts) {
        const alpha = Math.min(1, t.life / 0.45);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = '#09061a';
        ctx.fillText(t.text, t.x + 1, t.y + 1);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.restore();
    }
  }

  MB.Platform = Platform;
  MB.MagicBridge = MagicBridge;
  MB.WizardPlayer = WizardPlayer;
  MB.Portal = Portal;
  MB.CollectibleGem = CollectibleGem;
  MB.MagicCoin = CollectibleGem;
  MB.VoidHazard = VoidHazard;
  MB.ParticleSystem = ParticleSystem;
  MB.computeBridgePlacement = computeBridgePlacement;
})(window);
