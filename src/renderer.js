(function (global) {
  'use strict';

  const MB = (global.MagicBridge = global.MagicBridge || {});
  const C = MB.CONSTANTS;

  class FantasyRenderer {
    constructor() {
      this.stars = Array.from({ length: 85 }, (_, i) => ({
        x: ((i * 137.5) % C.WORLD_WIDTH),
        y: ((i * 73.1) % (C.WORLD_HEIGHT * 0.72)),
        r: 0.7 + (i % 3) * 0.65,
        phase: i * 0.9,
        speed: 1.5 + (i % 4) * 0.7
      }));
    }

    drawBackground(ctx, time, levelId) {
      // Deep twilight purple-blue sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, C.WORLD_HEIGHT);
      if (levelId === 4) {
        skyGrad.addColorStop(0, '#13072b');
        skyGrad.addColorStop(0.55, '#1e114a');
        skyGrad.addColorStop(1, '#090721');
      } else {
        skyGrad.addColorStop(0, '#0b0724');
        skyGrad.addColorStop(0.55, '#191348');
        skyGrad.addColorStop(1, '#0e173d');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, C.WORLD_WIDTH, C.WORLD_HEIGHT);

      // Nebula clouds
      this._drawNebula(ctx, 210, 125, 220, 'rgba(139, 92, 246, 0.14)');
      this._drawNebula(ctx, 730, 150, 260, 'rgba(56, 189, 248, 0.12)');
      this._drawNebula(ctx, 480, 340, 290, 'rgba(99, 102, 241, 0.1)');

      // Crescent / glowing astral moon
      ctx.save();
      const moonX = 795;
      const moonY = 92;
      ctx.shadowColor = '#c4b5fd';
      ctx.shadowBlur = 32;
      ctx.fillStyle = '#ede9fe';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Subtle moon craters
      ctx.fillStyle = 'rgba(139, 92, 246, 0.18)';
      ctx.beginPath();
      ctx.arc(moonX - 9, moonY - 7, 6, 0, Math.PI * 2);
      ctx.arc(moonX + 10, moonY + 8, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Twinkling stars
      for (const s of this.stars) {
        const alpha = 0.3 + 0.65 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
        ctx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant mystical spires / mountain silhouettes
      this._drawSilhouettes(ctx);
    }

    _drawNebula(ctx, x, y, r, color) {
      const grad = ctx.createRadialGradient(x, y, 8, x, y, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawSilhouettes(ctx) {
      ctx.save();
      ctx.fillStyle = 'rgba(13, 10, 38, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, C.WORLD_HEIGHT);
      ctx.lineTo(0, 415);
      ctx.lineTo(80, 370);
      ctx.lineTo(135, 405);
      ctx.lineTo(185, 315); // distant spire 1
      ctx.lineTo(225, 395);
      ctx.lineTo(350, 425);
      ctx.lineTo(445, 340);
      ctx.lineTo(485, 275); // distant citadel
      ctx.lineTo(525, 345);
      ctx.lineTo(660, 415);
      ctx.lineTo(745, 348);
      ctx.lineTo(840, 390);
      ctx.lineTo(960, 355);
      ctx.lineTo(C.WORLD_WIDTH, C.WORLD_HEIGHT);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawAbyssMist(ctx, time) {
      const mistGrad = ctx.createLinearGradient(0, C.WORLD_HEIGHT - 55, 0, C.WORLD_HEIGHT);
      mistGrad.addColorStop(0, 'rgba(19, 13, 50, 0)');
      mistGrad.addColorStop(0.55, 'rgba(76, 29, 149, 0.28)');
      mistGrad.addColorStop(1, 'rgba(168, 85, 247, 0.42)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, C.WORLD_HEIGHT - 55, C.WORLD_WIDTH, 55);

      // Rolling mist wisps
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const wx = ((i * 200 + time * 18) % (C.WORLD_WIDTH + 180)) - 90;
        const wy = C.WORLD_HEIGHT - 12 + Math.sin(time * 1.4 + i) * 5;
        ctx.fillStyle = 'rgba(139, 92, 246, 0.14)';
        ctx.beginPath();
        ctx.ellipse(wx, wy, 110, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawBridgePreview(ctx, preview, canAfford, time) {
      const pulse = 0.45 + 0.35 * Math.sin(time * 7);
      ctx.save();
      ctx.strokeStyle = canAfford
        ? `rgba(56, 189, 248, ${pulse.toFixed(2)})`
        : `rgba(251, 113, 133, ${(pulse * 0.8).toFixed(2)})`;
      ctx.fillStyle = canAfford
        ? 'rgba(56, 189, 248, 0.10)'
        : 'rgba(251, 113, 133, 0.08)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.roundRect(preview.x, preview.y, preview.w, preview.h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawHints(ctx, hints) {
      if (!hints || hints.length === 0) return;
      ctx.save();
      ctx.font = '600 12.5px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const h of hints) {
        const metrics = ctx.measureText(h.text);
        const padX = 12;
        const boxW = metrics.width + padX * 2;
        const boxH = 26;
        const bx = Math.max(8, Math.min(C.WORLD_WIDTH - boxW - 8, h.x - boxW / 2));
        const by = h.y - boxH / 2;

        ctx.fillStyle = 'rgba(15, 11, 42, 0.78)';
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 9);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#e0f2fe';
        ctx.fillText(h.text, bx + boxW / 2, by + boxH / 2 + 0.5);
      }
      ctx.restore();
    }
  }

  MB.FantasyRenderer = FantasyRenderer;
})(window);
