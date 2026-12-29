import { CONFIG } from '../config.js';

/**
 * Initial Frost-Pressure Arena environment.
 * Renders the cryo chamber backdrop, subtle grid, pulsing pressure ring,
 * and drifting frost particles. Ready to expand with gameplay entities.
 */
export class Arena {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.centerX = width / 2;
    this.centerY = height / 2;
    this.elapsed = 0;
    this.pressureRadius = Math.min(width, height) * 0.36;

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

  render(ctx) {
    // 1. Radial cryo chamber background
    const bg = ctx.createRadialGradient(
      this.centerX,
      this.centerY,
      this.width * 0.05,
      this.centerX,
      this.centerY,
      this.width * 0.65
    );
    bg.addColorStop(0, CONFIG.COLORS.backgroundInner);
    bg.addColorStop(1, CONFIG.COLORS.backgroundOuter);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Subtle arena grid
    const grid = CONFIG.ARENA.gridSize;
    ctx.strokeStyle = CONFIG.COLORS.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = grid; x < this.width; x += grid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = grid; y < this.height; y += grid) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();

    // 3. Pulsing frost-pressure arena ring
    const pulse = Math.sin(this.elapsed * 1.8) * 6;
    const radius = this.pressureRadius + pulse;

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = CONFIG.COLORS.ringGlow;
    ctx.lineWidth = 14;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = CONFIG.COLORS.ringCore;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 4. Center crosshair
    ctx.strokeStyle = CONFIG.COLORS.ringGlow;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(this.centerX - 16, this.centerY);
    ctx.lineTo(this.centerX + 16, this.centerY);
    ctx.moveTo(this.centerX, this.centerY - 16);
    ctx.lineTo(this.centerX, this.centerY + 16);
    ctx.stroke();

    // 5. Ambient drifting frost particles
    for (const p of this.particles) {
      ctx.fillStyle = `rgba(190, 242, 255, ${p.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
