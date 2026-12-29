import { CONFIG } from '../config.js';
import { VaultRenderer } from './VaultRenderer.js';
import { Manometer } from './Manometer.js';

/**
 * Frost-Pressure Arena environment controller.
 * Combines the cryogenic storage vault renderer, interactive U-tube manometer,
 * pulsing pressure ring, and drifting frost particles.
 */
export class Arena {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.centerX = width / 2;
    this.centerY = height / 2;
    this.elapsed = 0;
    this.pressureRadius = Math.min(width, height) * 0.3;

    this.vault = new VaultRenderer(width, height);
    this.manometer = new Manometer(this.centerX, this.centerY + 12);

    this.particles = Array.from({ length: CONFIG.ARENA.particleCount }, () =>
      this._createParticle()
    );
  }

  _createParticle() {
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      radius: 1 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 18,
      vy: 10 + Math.random() * 24,
      alpha: 0.2 + Math.random() * 0.5,
    };
  }

  update(dt) {
    this.elapsed += dt;
    this.vault.update(dt);
    this.manometer.update(dt, this.vault.valves);

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.y > this.height + 6) {
        p.y = -6;
        p.x = Math.random() * this.width;
      }
      if (p.x < -6) p.x = this.width + 6;
      if (p.x > this.width + 6) p.x = -6;
    }
  }

  render(ctx, showControls = false) {
    // 1. Cryogenic storage vault environment
    this.vault.render(ctx, this.elapsed, showControls);

    // 2. Pulsing frost-pressure arena ring behind manometer
    const pulse = Math.sin(this.elapsed * 1.8) * 5;
    const radius = this.pressureRadius + pulse;

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = this.manometer.equalized
      ? 'rgba(62, 240, 168, 0.28)'
      : CONFIG.COLORS.ringGlow;
    ctx.lineWidth = 12;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = this.manometer.equalized
      ? 'rgba(157, 255, 218, 0.6)'
      : CONFIG.COLORS.ringCore;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 3. Central U-tube manometer
    this.manometer.render(ctx);

    // 4. Ambient drifting frost particles
    for (const p of this.particles) {
      ctx.fillStyle = `rgba(190, 242, 255, ${p.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
