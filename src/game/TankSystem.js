import { CONFIG } from '../config.js';

/**
 * Manages multiple connected cryogenic storage tanks with live pressure
 * simulation, safe pressure ranges, and cartoon-industrial pressure meters.
 */
export class TankSystem {
  constructor(width, height) {
    this.width = width;
    this.height = height;

    this.dangerDuration = 5.0; // Seconds over max safe pressure before blowout
    this.tanks = [
      {
        id: 'T-1',
        x: 74,
        y: 122,
        w: 50,
        h: 126,
        pressure: 62,
        initialPressure: 62,
        safeMin: 35,
        safeMax: 75,
        supplyRate: 11,
        valveIndex: 0,
        pairIndex: 1,
        phase: 0.0,
        dangerTimer: 0,
        blown: false,
      },
      {
        id: 'T-2',
        x: 74,
        y: 368,
        w: 50,
        h: 126,
        pressure: 44,
        initialPressure: 44,
        safeMin: 30,
        safeMax: 70,
        supplyRate: 9,
        valveIndex: 2,
        pairIndex: 0,
        phase: 1.1,
        dangerTimer: 0,
        blown: false,
      },
      {
        id: 'T-3',
        x: width - 124,
        y: 122,
        w: 50,
        h: 126,
        pressure: 54,
        initialPressure: 54,
        safeMin: 35,
        safeMax: 75,
        supplyRate: 10.5,
        valveIndex: 1,
        pairIndex: 3,
        phase: 2.2,
        dangerTimer: 0,
        blown: false,
      },
      {
        id: 'T-4',
        x: width - 124,
        y: 368,
        w: 50,
        h: 126,
        pressure: 38,
        initialPressure: 38,
        safeMin: 30,
        safeMax: 70,
        supplyRate: 8.5,
        valveIndex: 3,
        pairIndex: 2,
        phase: 3.3,
        dangerTimer: 0,
        blown: false,
      },
    ];
  }

  reset() {
    for (const tank of this.tanks) {
      tank.pressure = tank.initialPressure;
      tank.dangerTimer = 0;
      tank.blown = false;
    }
  }

  get hasDanger() {
    return this.tanks.some((t) => t.dangerTimer > 0 && !t.blown);
  }

  get blownTank() {
    return this.tanks.find((t) => t.blown) || null;
  }

  getStatus(tank) {
    if (tank.pressure > tank.safeMax) return 'HIGH';
    if (tank.pressure < tank.safeMin) return 'LOW';
    return 'SAFE';
  }

  update(dt, valves) {
    if (!valves || valves.length < 4) return;

    for (const tank of this.tanks) {
      const valve = valves[tank.valveIndex];
      const pair = this.tanks[tank.pairIndex];

      // Incoming supply flow vs valve-controlled release
      const inflow = tank.supplyRate;
      const outflow = valve.openness * 22;

      // Subtle pressure equalization flow between linked pair on the same bank
      const pairFlow = (pair.pressure - tank.pressure) * 0.08;

      tank.pressure += (inflow - outflow + pairFlow) * dt;
      tank.pressure = Math.max(0, Math.min(100, tank.pressure));

      // Update danger warning countdown
      if (!tank.blown) {
        if (tank.pressure > tank.safeMax) {
          tank.dangerTimer += dt;
          if (tank.dangerTimer >= this.dangerDuration) {
            tank.blown = true;
          }
        } else if (tank.dangerTimer > 0) {
          tank.dangerTimer = Math.max(0, tank.dangerTimer - dt * 1.5);
        }
      }
    }
  }

  render(ctx, elapsed) {
    this._drawBankPipes(ctx);
    for (const tank of this.tanks) {
      this._drawTank(ctx, tank, elapsed);
    }
  }

  _drawBankPipes(ctx) {
    const { COLORS } = CONFIG;
    const pairs = [
      [this.tanks[0], this.tanks[1]],
      [this.tanks[2], this.tanks[3]],
    ];

    for (const [top, bot] of pairs) {
      const px = top.x + top.w / 2;
      ctx.save();
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(px, top.y + top.h - 4);
      ctx.lineTo(px, bot.y + 4);
      ctx.stroke();

      ctx.strokeStyle = COLORS.steelMid;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawTank(ctx, tank, elapsed) {
    const { COLORS } = CONFIG;
    const { x, y, w, h, id, pressure, safeMin, safeMax, phase } = tank;
    const status = this.getStatus(tank);

    const statusColor =
      status === 'HIGH'
        ? '#ff5a4a'
        : status === 'LOW'
        ? '#5ea4e6'
        : '#3ef0a8';

    ctx.save();

    // Subtle pulsing warning glow when tank leaves safe pressure range
    if (status === 'HIGH') {
      const pulse = (Math.sin(elapsed * 8 + phase) + 1) * 0.5;
      ctx.shadowColor = 'rgba(255, 90, 74, 0.8)';
      ctx.shadowBlur = 10 + pulse * 10;
    }

    // Tank capsule body
    this._roundRect(ctx, x, y, w, h, w / 2);
    const bodyGrad = ctx.createLinearGradient(x, y, x + w, y);
    bodyGrad.addColorStop(0, COLORS.steelDark);
    bodyGrad.addColorStop(0.28, COLORS.steelLight);
    bodyGrad.addColorStop(0.6, COLORS.steelMid);
    bodyGrad.addColorStop(1, COLORS.steelDark);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();

    // Frosted lower rim
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(216, 246, 255, 0.22)';
    ctx.fillRect(x, y + h - 26, w, 26);
    ctx.restore();

    // Steel reinforcement bands
    ctx.fillStyle = COLORS.steelDark;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2;
    ctx.fillRect(x - 2, y + 32, w + 4, 8);
    ctx.strokeRect(x - 2, y + 32, w + 4, 8);
    ctx.fillRect(x - 2, y + h - 38, w + 4, 8);
    ctx.strokeRect(x - 2, y + h - 38, w + 4, 8);

    // Pressure meter window
    const winW = 16;
    const winH = 42;
    const winX = x + (w - winW) / 2;
    const winY = y + 44;
    this._roundRect(ctx, winX, winY, winW, winH, 5);
    ctx.fillStyle = '#091824';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();

    // Safe pressure range bracket inside meter window
    const safeTopY = winY + (1 - safeMax / 100) * winH;
    const safeBotY = winY + (1 - safeMin / 100) * winH;
    ctx.fillStyle = 'rgba(62, 240, 168, 0.22)';
    ctx.fillRect(winX + 2, safeTopY, winW - 4, safeBotY - safeTopY);

    // Live fluid level fill
    const level = Math.max(0.04, Math.min(1, pressure / 100));
    const fillH = (winH - 4) * level;
    ctx.fillStyle = statusColor;
    this._roundRect(ctx, winX + 3, winY + winH - 2 - fillH, winW - 6, fillH, 2.5);
    ctx.fill();

    // Safe range tick marks on side of meter
    ctx.strokeStyle = '#3ef0a8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(winX - 4, safeTopY);
    ctx.lineTo(winX + 1, safeTopY);
    ctx.moveTo(winX - 4, safeBotY);
    ctx.lineTo(winX + 1, safeBotY);
    ctx.stroke();

    // Mini dial gauge on tank top
    const gx = x + w / 2;
    const gy = y + 17;
    ctx.beginPath();
    ctx.arc(gx, gy, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#e7f5fc';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();

    const angle = -Math.PI * 0.85 + level * Math.PI * 1.25;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(angle) * 7, gy + Math.sin(angle) * 7);
    ctx.strokeStyle = status === 'HIGH' ? '#ff3b30' : COLORS.valveRed;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Specular cartoon highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    this._roundRect(ctx, x + 8, y + 42, 5, 42, 2.5);
    ctx.fill();

    // Compact ID + PSI readout badge below tank
    const badgeY = y + h - 18;
    ctx.fillStyle = 'rgba(8, 18, 28, 0.88)';
    ctx.strokeStyle = statusColor;
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, x + 3, badgeY - 8, w - 6, 16, 4);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = statusColor;
    ctx.fillText(`${id}:${Math.round(pressure)}`, x + w / 2, badgeY + 0.5);

    // Warning countdown badge above tank when exceeding max safe pressure
    if (tank.dangerTimer > 0 && !tank.blown) {
      const remaining = Math.max(0, this.dangerDuration - tank.dangerTimer);
      const warnY = y - 14;
      const warnW = 58;
      const warnH = 18;
      ctx.fillStyle = '#5c1414';
      ctx.strokeStyle = '#ff5a4a';
      ctx.lineWidth = 2;
      this._roundRect(ctx, x + w / 2 - warnW / 2, warnY - warnH / 2, warnW, warnH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#ffe2de';
      ctx.fillText(`! ${remaining.toFixed(1)}s`, x + w / 2, warnY + 0.5);
    }

    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
}
