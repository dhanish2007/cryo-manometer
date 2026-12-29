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
    this.blowoutActive = false;
    this.blowoutParticles = [];
    this.shakeTime = 0;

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

  triggerBlowout(tank) {
    if (this.blowoutActive) return;
    this.blowoutActive = true;
    this.shakeTime = 0.7;
    const cx = tank.x + tank.w / 2;
    const cy = tank.y + tank.h / 2;

    this.blowoutParticles = [];
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 260;
      this.blowoutParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 4 + Math.random() * 10,
        alpha: 1,
        color: i % 3 === 0 ? '#ff6b5a' : '#d8f6ff',
      });
    }
  }

  reset() {
    this.blowoutActive = false;
    this.blowoutParticles = [];
    this.shakeTime = 0;
    this.vault.tankSystem.reset();
  }

  update(dt) {
    this.elapsed += dt;
    this.vault.update(dt);
    this.manometer.update(dt, this.vault.valves);

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    for (let i = this.blowoutParticles.length - 1; i >= 0; i--) {
      const b = this.blowoutParticles[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= Math.exp(-2.2 * dt);
      b.vy *= Math.exp(-2.2 * dt);
      b.radius += dt * 18;
      b.alpha -= dt * 0.9;
      if (b.alpha <= 0) this.blowoutParticles.splice(i, 1);
    }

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
    ctx.save();
    if (this.shakeTime > 0) {
      const mag = this.shakeTime * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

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

    // 5. Blowout burst particles
    for (const b of this.blowoutParticles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.alpha);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Red danger vignette when any tank exceeds max safe pressure
    if (this.vault.tankSystem.hasDanger || this.blowoutActive) {
      const pulse = (Math.sin(this.elapsed * 9) + 1) * 0.5;
      const grad = ctx.createRadialGradient(
        this.centerX,
        this.centerY,
        this.width * 0.25,
        this.centerX,
        this.centerY,
        this.width * 0.62
      );
      grad.addColorStop(0, 'rgba(255, 60, 50, 0)');
      grad.addColorStop(1, `rgba(255, 50, 40, ${(0.12 + pulse * 0.22).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    ctx.restore();
  }
}
