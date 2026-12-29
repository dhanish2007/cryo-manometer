import { CONFIG } from '../config.js';

/**
 * Renders the 2D cartoon-industrial cryogenic storage vault environment:
 * industrial bulkhead backdrop, icy perimeter walls, frozen pipes,
 * pressure tanks with animated gauges, interactive frost valves, and two output chutes.
 */
export class VaultRenderer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.centerX = width / 2;
    this.centerY = height / 2;

    // Interactive frost valves
    this.valves = [
      { id: 0, key: '1', label: 'V-1', x: 255, y: 84, radius: 20, phase: 0.0 },
      { id: 1, key: '2', label: 'V-2', x: width - 255, y: 84, radius: 20, phase: 2.1 },
      { id: 2, key: '3', label: 'V-3', x: 86, y: 318, radius: 18, phase: 1.2 },
      { id: 3, key: '4', label: 'V-4', x: width - 86, y: 318, radius: 18, phase: 3.4 },
    ].map((v, i) => {
      const initialOpenness = i === 0 ? 1 : i === 1 ? 0.5 : i === 2 ? 0.5 : 0;
      return {
        ...v,
        openness: initialOpenness, // 0 = closed, 0.5 = partial, 1 = open
        open: initialOpenness >= 0.85,
        state: this._getValveState(initialOpenness),
        angle: initialOpenness * Math.PI * 1.5,
        targetAngle: initialOpenness * Math.PI * 1.5,
        selected: i === 0,
        hovered: false,
        flash: 0,
      };
    });

    // Transient vapor burst rings for tactile valve feedback
    this.bursts = [];
  }

  _getValveState(openness) {
    if (openness >= 0.85) return 'OPEN';
    if (openness > 0.15) return 'PARTIAL';
    return 'CLOSED';
  }

  get selectedValveIndex() {
    return this.valves.findIndex((v) => v.selected);
  }

  selectValve(index) {
    if (index < 0 || index >= this.valves.length) return;
    this.valves.forEach((v, i) => {
      v.selected = i === index;
    });
    const v = this.valves[index];
    v.flash = Math.max(v.flash, 0.45);
  }

  cycleValve(delta) {
    const current = Math.max(0, this.selectedValveIndex);
    const next = (current + delta + this.valves.length) % this.valves.length;
    this.selectValve(next);
  }

  rotateValve(index, deltaAngle) {
    const v = this.valves[index];
    if (!v) return;
    v.targetAngle += deltaAngle;
    v.openness = Math.max(0, Math.min(1, v.openness + deltaAngle / (Math.PI * 1.5)));
    v.state = this._getValveState(v.openness);
    v.open = v.state === 'OPEN';
    v.flash = Math.max(v.flash, 0.65);
    const burstColor =
      v.state === 'OPEN'
        ? 'rgba(78, 240, 255, 0.55)'
        : v.state === 'PARTIAL'
        ? 'rgba(242, 184, 48, 0.5)'
        : 'rgba(224, 83, 68, 0.45)';
    this._spawnBurst(v.x, v.y, v.radius + 6, burstColor);
  }

  toggleValve(index) {
    const v = this.valves[index];
    if (!v) return;
    // Cycle cleanly: CLOSED (0) -> PARTIAL (0.5) -> OPEN (1) -> CLOSED (0)
    const nextOpen =
      v.state === 'CLOSED' ? 0.5 : v.state === 'PARTIAL' ? 1 : 0;
    const delta = nextOpen - v.openness;
    v.openness = nextOpen;
    v.state = this._getValveState(nextOpen);
    v.open = v.state === 'OPEN';
    v.targetAngle += delta * Math.PI * 1.5;
    v.flash = 1.0;
    const burstColor =
      v.state === 'OPEN'
        ? 'rgba(78, 240, 255, 0.85)'
        : v.state === 'PARTIAL'
        ? 'rgba(242, 184, 48, 0.85)'
        : 'rgba(224, 83, 68, 0.8)';
    this._spawnBurst(v.x, v.y, v.radius + 10, burstColor);
  }

  setHovered(index) {
    this.valves.forEach((v, i) => {
      v.hovered = i === index;
    });
  }

  hitTestValve(x, y) {
    for (let i = 0; i < this.valves.length; i++) {
      const v = this.valves[i];
      const dx = x - v.x;
      const dy = y - v.y;
      if (dx * dx + dy * dy <= (v.radius + 14) * (v.radius + 14)) {
        return i;
      }
    }
    return -1;
  }

  _spawnBurst(x, y, startRadius, color) {
    this.bursts.push({
      x,
      y,
      radius: startRadius,
      maxRadius: startRadius + 34,
      alpha: 0.9,
      color,
    });
  }

  update(dt) {
    const lerp = Math.min(1, dt * 12);
    for (const v of this.valves) {
      v.angle += (v.targetAngle - v.angle) * lerp;
      if (v.flash > 0) {
        v.flash = Math.max(0, v.flash - dt * 2.5);
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.radius += dt * 110;
      b.alpha -= dt * 2.4;
      if (b.alpha <= 0 || b.radius >= b.maxRadius) {
        this.bursts.splice(i, 1);
      }
    }
  }

  render(ctx, elapsed, showControls = false) {
    this._drawIndustrialBackground(ctx);
    this._drawFloorPlate(ctx);
    this._drawFrozenPipes(ctx);
    this._drawManifoldConnections(ctx, elapsed);
    this._drawPressureTanks(ctx, elapsed);
    this._drawIcyWalls(ctx);
    this._drawOutputChutes(ctx, elapsed);
    this._drawBurstRings(ctx);
    this._drawFrostValves(ctx, elapsed, showControls);
  }

  _drawManifoldConnections(ctx, elapsed) {
    const { COLORS } = CONFIG;
    const cx = this.centerX;
    const cy = this.centerY + 12;
    const routes = [
      // V-1 (top-left) -> left manometer port
      { valve: this.valves[0], points: [[255, 84], [255, 224], [cx - 64, 224], [cx - 64, cy - 125]] },
      // V-2 (top-right) -> right manometer port
      { valve: this.valves[1], points: [[this.width - 255, 84], [this.width - 255, 224], [cx + 64, 224], [cx + 64, cy - 125]] },
      // V-3 (side-left) -> left tank & left manometer lower branch
      { valve: this.valves[2], points: [[86, 318], [86, 372], [cx - 140, 372], [cx - 140, cy - 40], [cx - 64, cy - 40]] },
      // V-4 (side-right) -> right tank & right manometer lower branch
      { valve: this.valves[3], points: [[this.width - 86, 318], [this.width - 86, 372], [cx + 140, 372], [cx + 140, cy - 40], [cx + 64, cy - 40]] },
    ];

    for (const route of routes) {
      const { valve, points } = route;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Outer dark pipe outline
      ctx.beginPath();
      points.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 14;
      ctx.stroke();

      // Inner steel pipe body
      ctx.strokeStyle = COLORS.steelMid;
      ctx.lineWidth = 9;
      ctx.stroke();

      // Animated cryo flow dashes when valve is open or partially open
      if (valve.openness > 0.05) {
        const isOpen = valve.state === 'OPEN';
        ctx.strokeStyle = isOpen ? COLORS.tankGlow : COLORS.hazardYellow;
        ctx.globalAlpha = 0.35 + valve.openness * 0.6;
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 16]);
        ctx.lineDashOffset = -elapsed * (28 + valve.openness * 90);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }

  _drawIndustrialBackground(ctx) {
    const { COLORS } = CONFIG;
    const w = this.width;
    const h = this.height;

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

    ctx.fillStyle = 'rgba(8, 18, 28, 0.35)';
    for (let x = 140; x < w - 140; x += 160) {
      ctx.fillRect(x, 60, 22, h - 120);
      ctx.fillStyle = 'rgba(95, 145, 180, 0.06)';
      ctx.fillRect(x + 2, 60, 5, h - 120);
      ctx.fillStyle = 'rgba(8, 18, 28, 0.35)';
    }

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

    this._drawHazardStrip(ctx, padX, h - padBottom - 12, w - padX * 2, 12);
    ctx.restore();
  }

  _drawFrozenPipes(ctx) {
    const w = this.width;
    const h = this.height;

    this._drawPipeH(ctx, 40, 44, w - 80, 26);
    this._drawPipeV(ctx, 32, 70, h - 180, 24);
    this._drawPipeV(ctx, w - 56, 70, h - 180, 24);
    this._drawPipeFlange(ctx, 210, 40, 12, 34);
    this._drawPipeFlange(ctx, w - 222, 40, 12, 34);
    this._drawPipeFlange(ctx, this.centerX - 6, 40, 12, 34);
    this._drawPipeFlange(ctx, 28, 220, 32, 12);
    this._drawPipeFlange(ctx, w - 60, 220, 32, 12);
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

    ctx.fillStyle = COLORS.steelHighlight;
    ctx.fillRect(x + 6, y + 3, width - 12, height * 0.28);
    ctx.fillStyle = COLORS.steelDark;
    ctx.fillRect(x + 6, y + height * 0.68, width - 12, height * 0.24);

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

    ctx.fillStyle = COLORS.steelHighlight;
    ctx.fillRect(x + 3, y + 6, width * 0.28, height - 12);
    ctx.fillStyle = COLORS.steelDark;
    ctx.fillRect(x + width * 0.68, y + 6, width * 0.24, height - 12);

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
    const leftLevel = (this.valves[0].openness + this.valves[2].openness) * 0.5;
    const rightLevel = (this.valves[1].openness + this.valves[3].openness) * 0.5;
    this._drawTank(ctx, 74, 152, 54, 146, elapsed, 0, leftLevel);
    this._drawTank(ctx, this.width - 128, 152, 54, 146, elapsed, 1.8, rightLevel);
  }

  _drawTank(ctx, x, y, w, h, elapsed, phase, pressureFactor = 0.6) {
    const { COLORS } = CONFIG;
    ctx.save();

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

    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(216, 246, 255, 0.25)';
    ctx.fillRect(x, y + h - 34, w, 34);
    ctx.restore();

    ctx.fillStyle = COLORS.steelDark;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2;
    ctx.fillRect(x - 2, y + 36, w + 4, 10);
    ctx.strokeRect(x - 2, y + 36, w + 4, 10);
    ctx.fillRect(x - 2, y + h - 46, w + 4, 10);
    ctx.strokeRect(x - 2, y + h - 46, w + 4, 10);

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

    const baseLevel = 0.22 + pressureFactor * 0.62;
    const level = Math.max(0.12, Math.min(0.95, baseLevel + Math.sin(elapsed * 1.4 + phase) * 0.06));
    const fillH = (winH - 6) * level;
    ctx.fillStyle = COLORS.tankGlow;
    this._roundRect(ctx, winX + 3, winY + winH - 3 - fillH, winW - 6, fillH, 3);
    ctx.fill();

    const gx = x + w / 2;
    const gy = y + 19;
    ctx.beginPath();
    ctx.arc(gx, gy, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#e7f5fc';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = COLORS.outline;
    ctx.stroke();

    const angle = -Math.PI * 0.85 + level * Math.PI * 1.2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(angle) * 7.5, gy + Math.sin(angle) * 7.5);
    ctx.strokeStyle = COLORS.valveRed;
    ctx.lineWidth = 2;
    ctx.stroke();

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

      ctx.beginPath();
      ctx.moveTo(ix - iw * 0.2, iy + 2);
      ctx.lineTo(ix + iw * 0.1, iy + 2);
      ctx.lineTo(ix, iy + ih * 0.72);
      ctx.closePath();
      ctx.fillStyle = COLORS.iceLight;
      ctx.fill();
    }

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
    this._drawChute(ctx, 118, this.height - 210, 86, 128, 'OUT-A', 'left', elapsed);
    this._drawChute(ctx, this.width - 204, this.height - 210, 86, 128, 'OUT-B', 'right', elapsed);
  }

  _drawChute(ctx, x, y, w, h, label, side, elapsed) {
    const { COLORS } = CONFIG;
    ctx.save();

    ctx.fillStyle = COLORS.steelMid;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 3.5;
    this._roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    const pad = 10;
    ctx.fillStyle = '#07111a';
    this._roundRect(ctx, x + pad, y + 26, w - pad * 2, h - 38, 6);
    ctx.fill();
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 2;
    ctx.stroke();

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

    ctx.fillStyle = COLORS.iceLight;
    ctx.globalAlpha = 0.65;
    this._roundRect(ctx, x + 6, y + h - 8, w - 12, 5, 2.5);
    ctx.fill();

    ctx.restore();
  }

  _drawBurstRings(ctx) {
    for (const b of this.bursts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.alpha);
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawFrostValves(ctx, elapsed, showControls) {
    const { COLORS } = CONFIG;

    for (const v of this.valves) {
      const { x, y, radius, phase, open, openness, selected, hovered, flash } = v;
      ctx.save();

      // Gentle vapor puff when valve is open
      if (openness > 0.05) {
        const puff = (Math.sin(elapsed * 2.5 + phase) + 1) * 0.5;
        ctx.beginPath();
        ctx.arc(x, y, radius + 4 + puff * 10 * openness, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(190, 242, 255, ${((0.06 + (1 - puff) * 0.14) * openness).toFixed(3)})`;
        ctx.fill();
      }

      // Hover halo
      if (showControls && hovered && !selected) {
        ctx.beginPath();
        ctx.arc(x, y, radius + 9, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(216, 246, 255, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // Selection ring & pulsing outline
      if (showControls && selected) {
        const ringPulse = Math.sin(elapsed * 5) * 2;
        ctx.beginPath();
        ctx.arc(x, y, radius + 11 + ringPulse, 0, Math.PI * 2);
        ctx.strokeStyle = COLORS.tankGlow;
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Openness progress arc
      const stateColor =
        v.state === 'OPEN'
          ? COLORS.tankGlow
          : v.state === 'PARTIAL'
          ? COLORS.hazardYellow
          : COLORS.valveRed;
      const highlightColor =
        v.state === 'OPEN'
          ? '#9be8ff'
          : v.state === 'PARTIAL'
          ? '#ffe082'
          : COLORS.valveRedLight;

      if (showControls) {
        ctx.beginPath();
        ctx.arc(x, y, radius + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * openness);
        ctx.strokeStyle = stateColor;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // Flash glow on interaction
      if (flash > 0) {
        ctx.beginPath();
        ctx.arc(x, y, radius + 6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(216, 246, 255, ${(flash * 0.4).toFixed(3)})`;
        ctx.fill();
      }

      // Rotating valve wheel
      ctx.translate(x, y);
      ctx.rotate(v.angle);

      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 7;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
        ctx.stroke();
      }

      ctx.strokeStyle = stateColor;
      ctx.lineWidth = 3.5;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.lineWidth = 7.5;
      ctx.strokeStyle = COLORS.outline;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = stateColor;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius, Math.PI * 1.1, Math.PI * 1.75);
      ctx.lineWidth = 2;
      ctx.strokeStyle = highlightColor;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.iceLight;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = COLORS.outline;
      ctx.stroke();

      ctx.restore();

      // Key & Open/Partial/Closed badge during gameplay
      if (showControls) {
        ctx.save();
        const badgeY = y + radius + 18;
        ctx.fillStyle = selected ? '#0d2e44' : 'rgba(9, 20, 32, 0.85)';
        ctx.strokeStyle = selected ? COLORS.tankGlow : 'rgba(123, 224, 255, 0.35)';
        ctx.lineWidth = 1.5;
        this._roundRect(ctx, x - 38, badgeY - 9, 76, 18, 5);
        ctx.fill();
        ctx.stroke();

        ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = stateColor;
        const pct = Math.round(openness * 100);
        const labelText =
          v.state === 'OPEN'
            ? `[${v.key}] OPEN`
            : v.state === 'PARTIAL'
            ? `[${v.key}] ${pct}%`
            : `[${v.key}] SHUT`;
        ctx.fillText(labelText, x, badgeY);
        ctx.restore();
      }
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
