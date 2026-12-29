import { CONFIG } from '../config.js';

/**
 * Renders the 2D cartoon-industrial cryogenic storage vault environment:
 * industrial bulkhead backdrop, icy perimeter walls, frozen pipes,
 * pressure tanks with animated gauges, frost valves, and two output chutes.
 */
export class VaultRenderer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.centerX = width / 2;
    this.centerY = height / 2;

    // Precompute valve positions for vapor effects & rendering
    this.valves = [
      { x: 255, y: 84, radius: 18, phase: 0.0 },
      { x: width - 255, y: 84, radius: 18, phase: 2.1 },
      { x: 86, y: 318, radius: 16, phase: 1.2 },
      { x: width - 86, y: 318, radius: 16, phase: 3.4 },
    ];
  }

  render(ctx, elapsed) {
    this._drawIndustrialBackground(ctx);
    this._drawFloorPlate(ctx);
    this._drawFrozenPipes(ctx);
    this._drawPressureTanks(ctx, elapsed);
    this._drawIcyWalls(ctx);
    this._drawOutputChutes(ctx, elapsed);
    this._drawFrostValves(ctx, elapsed);
  }

  _drawIndustrialBackground(ctx) {
    const { COLORS } = CONFIG;
    const w = this.width;
    const h = this.height;

    // Deep vault radial gradient
    const bg = ctx.createRadialGradient(
      this.centerX,
      this.centerY * 0.85,
      w * 0.08,
      this.centerX,
      this.centerY,
      w * 0.72
    );
    bg.addColorStop(0, COLORS.backgroundInner);
    bg.addColorStop(1, COLORS.backgroundOuter);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle vertical bulkhead ribs
    ctx.fillStyle = 'rgba(8, 18, 28, 0.35)';
    for (let x = 140; x < w - 140; x += 160) {
      ctx.fillRect(x, 60, 22, h - 120);
      ctx.fillStyle = 'rgba(95, 145, 180, 0.06)';
      ctx.fillRect(x + 2, 60, 5, h - 120);
      ctx.fillStyle = 'rgba(8, 18, 28, 0.35)';
    }

    // Horizontal recessed wall beam
    ctx.fillStyle = 'rgba(10, 22, 34, 0.45)';
    ctx.fillRect(72, 165, w - 144, 18);
    ctx.fillRect(72, h - 170, w - 144, 14);
  }

  _drawFloorPlate(ctx) {
    const { COLORS } = CONFIG;
    const w = this.width;
    const h = this.height;
    const padX = 110;
    const padTop = 104;
    const padBottom = 68;

    // Inner playable vault floor
    ctx.save();
    this._roundRect(ctx, padX, padTop, w - padX * 2, h - padTop - padBottom, 26);
    const floorGrad = ctx.createLinearGradient(0, padTop, 0, h - padBottom);
    floorGrad.addColorStop(0, '#122638');
    floorGrad.addColorStop(0.5, '#173147');
    floorGrad.addColorStop(1, '#102232');
    ctx.fillStyle = floorGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();

    // Clip grid inside floor plate
    ctx.clip();
    const grid = CONFIG.ARENA.gridSize;
    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let x = padX + grid; x < w - padX; x += grid) {
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, h - padBottom);
    }
    for (let y = padTop + grid; y < h - padBottom; y += grid) {
      ctx.moveTo(padX, y);
      ctx.lineTo(w - padX, y);
    }
    ctx.stroke();

    // Soft icy floor sheen
    const sheen = ctx.createRadialGradient(
      this.centerX,
      this.centerY - 30,
      20,
      this.centerX,
      this.centerY,
      460
    );
    sheen.addColorStop(0, 'rgba(130, 225, 255, 0.08)');
    sheen.addColorStop(1, 'rgba(130, 225, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(padX, padTop, w - padX * 2, h - padTop - padBottom);

    // Bottom hazard stripe trim
    this._drawHazardStrip(ctx, padX, h - padBottom - 12, w - padX * 2, 12);
    ctx.restore();
  }

  _drawFrozenPipes(ctx) {
    const w = this.width;
    const h = this.height;

    // Top main cryo pipe
    this._drawPipeH(ctx, 40, 44, w - 80, 26);
    // Side vertical cryo pipes
    this._drawPipeV(ctx, 32, 70, h - 180, 24);
    this._drawPipeV(ctx, w - 56, 70, h - 180, 24);
    // Upper corner elbow flanges
    this._drawPipeFlange(ctx, 210, 40, 12, 34);
    this._drawPipeFlange(ctx, w - 222, 40, 12, 34);
    this._drawPipeFlange(ctx, this.centerX - 6, 40, 12, 34);
    this._drawPipeFlange(ctx, 28, 220, 32, 12);
    this._drawPipeFlange(ctx, w - 60, 220, 32, 12);
    // Lower feeder pipes heading into chutes
    this._drawPipeH(ctx, 40, h - 98, 76, 18);
    this._drawPipeH(ctx, w - 116, h - 98, 76, 18);
  }

  _drawPipeH(ctx, x, y, width, height) {
    const { COLORS } = CONFIG;
    ctx.save();
    ctx.fillStyle = COLORS.steelMid;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 3;
    this._roundRect(ctx, x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();

    // Top cel highlight
    ctx.fillStyle = COLORS.steelHighlight;
    ctx.fillRect(x + 6, y + 3, width - 12, height * 0.28);
    // Bottom cel shadow
    ctx.fillStyle = COLORS.steelDark;
    ctx.fillRect(x + 6, y + height * 0.68, width - 12, height * 0.24);

    // Frost cap patches
    ctx.fillStyle = COLORS.iceLight;
    ctx.globalAlpha = 0.78;
    for (let px = x + 48; px < x + width - 60; px += 150) {
      this._roundRect(ctx, px, y - 2, 46, 7, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawPipeV(ctx, x, y, height, width) {
    const { COLORS } = CONFIG;
    ctx.save();
    ctx.fillStyle = COLORS.steelMid;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 3;
    this._roundRect(ctx, x, y, width, height, 6);
    ctx.fill();
    ctx.stroke();

    // Left highlight
    ctx.fillStyle = COLORS.steelHighlight;
    ctx.fillRect(x + 3, y + 6, width * 0.28, height - 12);
    // Right shadow
    ctx.fillStyle = COLORS.steelDark;
    ctx.fillRect(x + width * 0.68, y + 6, width * 0.24, height - 12);

    // Frost buildup strips
    ctx.fillStyle = COLORS.iceMid;
    ctx.globalAlpha = 0.65;
    for (let py = y + 60; py < y + height - 60; py += 140) {
      this._roundRect(ctx, x - 2, py, width + 4, 16, 5);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawPipeFlange(ctx, x, y, w, h) {
    const { COLORS } = CONFIG;
    ctx.fillStyle = COLORS.steelLight;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2.5;
    this._roundRect(ctx, x, y, w, h, 3);
    ctx.fill();
    ctx.stroke();
  }

  _drawPressureTanks(ctx, elapsed) {
    // Left and right industrial cryo pressure tanks
    this._drawTank(ctx, 74, 152, 54, 146, elapsed, 0);
    this._drawTank(ctx, this.width - 128, 152, 54, 146, elapsed, 1.8);
  }

  _drawTank(ctx, x, y, w, h, elapsed, phase) {
    const { COLORS } = CONFIG;
    ctx.save();

    // Tank body (capsule shape)
    this._roundRect(ctx, x, y, w, h, w / 2);
    const bodyGrad = ctx.createLinearGradient(x, y, x + w, y);
    bodyGrad.addColorStop(0, COLORS.steelDark);
    bodyGrad.addColorStop(0.28, COLORS.steelLight);
    bodyGrad.addColorStop(0.6, COLORS.steelMid);
    bodyGrad.addColorStop(1, COLORS.steelDark);
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();

    // Frosted lower rim
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(216, 246, 255, 0.25)';
    ctx.fillRect(x, y + h - 34, w, 34);
    ctx.restore();

    // Steel bands
    ctx.fillStyle = COLORS.steelDark;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2;
    ctx.fillRect(x - 2, y + 36, w + 4, 10);
    ctx.strokeRect(x - 2, y + 36, w + 4, 10);
    ctx.fillRect(x - 2, y + h - 46, w + 4, 10);
    ctx.strokeRect(x - 2, y + h - 46, w + 4, 10);

    // Glowing cryo pressure level window
    const winW = 16;
    const winH = 44;
    const winX = x + (w - winW) / 2;
    const winY = y + 54;
    this._roundRect(ctx, winX, winY, winW, winH, 5);
    ctx.fillStyle = '#091824';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();

    // Animated cryo fill inside window
    const level = 0.58 + Math.sin(elapsed * 1.4 + phase) * 0.14;
    const fillH = (winH - 6) * level;
    ctx.fillStyle = COLORS.tankGlow;
    this._roundRect(ctx, winX + 3, winY + winH - 3 - fillH, winW - 6, fillH, 3);
    ctx.fill();

    // Mini dial gauge on top of tank
    const gx = x + w / 2;
    const gy = y + 19;
    ctx.beginPath();
    ctx.arc(gx, gy, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#e7f5fc';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();

    // Animated gauge needle
    const angle = -Math.PI * 0.8 + Math.sin(elapsed * 2.1 + phase) * 0.45 + 0.65;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(angle) * 7.5, gy + Math.sin(angle) * 7.5);
    ctx.strokeStyle = COLORS.valveRed;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Specular cartoon highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    this._roundRect(ctx, x + 9, y + 48, 6, 52, 3);
    ctx.fill();

    ctx.restore();
  }

  _drawIcyWalls(ctx) {
    const { COLORS } = CONFIG;
    const w = this.width;
    const h = this.height;

    ctx.save();
    // Chunky cartoon ice clusters along the top lintel
    const topClusters = [
      { x: 118, y: 74, rx: 38, ry: 16 },
      { x: 350, y: 70, rx: 46, ry: 14 },
      { x: 640, y: 72, rx: 62, ry: 16 },
      { x: 920, y: 70, rx: 46, ry: 14 },
      { x: 1150, y: 74, rx: 38, ry: 16 },
    ];
    for (const c of topClusters) {
      this._drawIceCluster(ctx, c.x, c.y, c.rx, c.ry);
    }

    // Hanging icicles along the upper inner wall
    const icicles = [
      [150, 76, 10, 26],
      [172, 76, 8, 18],
      [390, 74, 12, 30],
      [412, 74, 9, 20],
      [590, 76, 11, 24],
      [620, 76, 14, 34],
      [655, 76, 10, 22],
      [870, 74, 12, 28],
      [892, 74, 8, 18],
      [1100, 76, 11, 26],
    ];
    for (const [ix, iy, iw, ih] of icicles) {
      ctx.beginPath();
      ctx.moveTo(ix - iw / 2, iy);
      ctx.lineTo(ix + iw / 2, iy);
      ctx.lineTo(ix, iy + ih);
      ctx.closePath();
      ctx.fillStyle = COLORS.iceMid;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.outline;
      ctx.stroke();

      // Inner ice highlight
      ctx.beginPath();
      ctx.moveTo(ix - iw * 0.2, iy + 2);
      ctx.lineTo(ix + iw * 0.1, iy + 2);
      ctx.lineTo(ix, iy + ih * 0.72);
      ctx.closePath();
      ctx.fillStyle = COLORS.iceLight;
      ctx.fill();
    }

    // Corner floor frost drifts
    this._drawIceCluster(ctx, 130, h - 78, 36, 14);
    this._drawIceCluster(ctx, w - 130, h - 78, 36, 14);
    ctx.restore();
  }

  _drawIceCluster(ctx, cx, cy, rx, ry) {
    const { COLORS } = CONFIG;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.iceMid;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.18, cy - ry * 0.22, rx * 0.62, ry * 0.42, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.iceLight;
    ctx.fill();
  }

  _drawOutputChutes(ctx, elapsed) {
    // Two lower wall output chutes: OUT-A (left) and OUT-B (right)
    this._drawChute(ctx, 118, this.height - 210, 86, 128, 'OUT-A', 'left', elapsed);
    this._drawChute(ctx, this.width - 204, this.height - 210, 86, 128, 'OUT-B', 'right', elapsed);
  }

  _drawChute(ctx, x, y, w, h, label, side, elapsed) {
    const { COLORS } = CONFIG;
    ctx.save();

    // Outer steel hood frame
    ctx.fillStyle = COLORS.steelMid;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 3.5;
    this._roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    // Dark chute interior bay
    const pad = 10;
    ctx.fillStyle = '#07111a';
    this._roundRect(ctx, x + pad, y + 26, w - pad * 2, h - 38, 6);
    ctx.fill();
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Animated glowing chevron flow arrows pointing outward
    const dir = side === 'left' ? -1 : 1;
    const pulse = (elapsed * 2.2) % 1;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + pad + 2, y + 28, w - pad * 2 - 4, h - 42);
    ctx.clip();
    ctx.strokeStyle = COLORS.tankGlow;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < 3; i++) {
      const t = (i + pulse) / 3;
      const alpha = Math.sin(t * Math.PI);
      const ax =
        side === 'left'
          ? x + w - pad - t * (w - pad * 2)
          : x + pad + t * (w - pad * 2);
      const ay = y + 26 + (h - 38) / 2;
      ctx.globalAlpha = 0.2 + alpha * 0.75;
      ctx.beginPath();
      ctx.moveTo(ax - dir * 8, ay - 14);
      ctx.lineTo(ax + dir * 6, ay);
      ctx.lineTo(ax - dir * 8, ay + 14);
      ctx.stroke();
    }
    ctx.restore();

    // Top label plate
    ctx.fillStyle = COLORS.hazardYellow;
    this._roundRect(ctx, x + 12, y + 6, w - 24, 15, 3);
    ctx.fill();
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = COLORS.hazardDark;
    ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + 14);

    // Subtle frosted rim on chute bottom
    ctx.fillStyle = COLORS.iceLight;
    ctx.globalAlpha = 0.65;
    this._roundRect(ctx, x + 6, y + h - 8, w - 12, 5, 2.5);
    ctx.fill();

    ctx.restore();
  }

  _drawFrostValves(ctx, elapsed) {
    const { COLORS } = CONFIG;

    for (const v of this.valves) {
      const { x, y, radius, phase } = v;
      ctx.save();

      // Gentle pulsing cryo vapor puff around valve
      const puff = (Math.sin(elapsed * 2.5 + phase) + 1) * 0.5;
      ctx.beginPath();
      ctx.arc(x, y, radius + 4 + puff * 9, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(190, 242, 255, ${(0.06 + (1 - puff) * 0.12).toFixed(3)})`;
      ctx.fill();

      // Slowly oscillating wheel rotation
      ctx.translate(x, y);
      ctx.rotate(Math.sin(elapsed * 0.9 + phase) * 0.25);

      // Spokes
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 7;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
        ctx.stroke();
      }
      ctx.strokeStyle = COLORS.valveRed;
      ctx.lineWidth = 3.5;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
        ctx.stroke();
      }

      // Outer wheel ring
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.lineWidth = 7.5;
      ctx.strokeStyle = COLORS.outline;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = COLORS.valveRed;
      ctx.stroke();

      // Wheel highlight arc
      ctx.beginPath();
      ctx.arc(0, 0, radius, Math.PI * 1.1, Math.PI * 1.75);
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLORS.valveRedLight;
      ctx.stroke();

      // Frosted center hub nut
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.iceLight;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = COLORS.outline;
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawHazardStrip(ctx, x, y, w, h) {
    const { COLORS } = CONFIG;
    ctx.save();
    ctx.fillStyle = COLORS.hazardDark;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = COLORS.hazardYellow;
    const stripeW = 18;
    for (let sx = x - h; sx < x + w + h; sx += stripeW * 2) {
      ctx.beginPath();
      ctx.moveTo(sx, y + h);
      ctx.lineTo(sx + stripeW, y + h);
      ctx.lineTo(sx + stripeW + h, y);
      ctx.lineTo(sx + h, y);
      ctx.closePath();
      ctx.fill();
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
