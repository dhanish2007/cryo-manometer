import { CONFIG } from '../config.js';

/**
 * Interactive 2D cartoon-industrial U-tube manometer.
 * Displays two visible cryogenic fluid columns whose heights respond
 * to the pressure differential between the left and right frost valves.
 * The player must adjust the valves to align both columns (ΔP = 0).
 */
export class Manometer {
  constructor(centerX, centerY) {
    this.centerX = centerX;
    this.centerY = centerY;

    // Physical dimensions in logical canvas coordinates
    this.tubeWidth = 42;
    this.columnSpacing = 128; // Distance between left & right column centers
    this.tubeTop = centerY - 125;
    this.tubeBottom = centerY + 62;
    this.midLevelY = (this.tubeTop + this.tubeBottom) * 0.5 + 14;
    this.maxOffset = 72;

    // Pressure & fluid physics state
    this.pLeft = 50;
    this.pRight = 50;
    this.targetDiff = 0; // Normalized target height offset (-1..1)
    this.fluidDiff = 0;  // Current fluid offset (-1..1)
    this.fluidVel = 0;   // Velocity for spring-damped sloshing

    this.equalizeTolerance = 0.06; // Normalized ΔP tolerance
    this.equalized = false;
    this.equalizedTimer = 0;
    this.elapsed = 0;
  }

  /**
   * Update pressure values from the four frost valves and simulate fluid motion.
   * Left side: valves[0] (V-1) & valves[2] (V-3)
   * Right side: valves[1] (V-2) & valves[3] (V-4)
   */
  update(dt, valves) {
    this.elapsed += dt;

    if (valves && valves.length >= 4) {
      // Base chamber pressure + valve-controlled inflow/venting
      const leftOpen = valves[0].openness * 0.6 + valves[2].openness * 0.4;
      const rightOpen = valves[1].openness * 0.6 + valves[3].openness * 0.4;
      this.pLeft = 20 + leftOpen * 80;
      this.pRight = 20 + rightOpen * 80;
    }

    const deltaP = this.pLeft - this.pRight;
    this.targetDiff = Math.max(-1, Math.min(1, deltaP / 50));

    // Spring-damper physics for realistic fluid column sloshing
    const stiffness = 18;
    const damping = 5.2;
    const force = (this.targetDiff - this.fluidDiff) * stiffness;
    this.fluidVel += force * dt;
    this.fluidVel *= Math.exp(-damping * dt);
    this.fluidDiff += this.fluidVel * dt;

    // Clamp to tube bounds
    if (this.fluidDiff > 1) {
      this.fluidDiff = 1;
      this.fluidVel *= -0.3;
    } else if (this.fluidDiff < -1) {
      this.fluidDiff = -1;
      this.fluidVel *= -0.3;
    }

    // Check equalization state
    const isBalanced = Math.abs(this.targetDiff) <= this.equalizeTolerance;
    if (isBalanced && Math.abs(this.fluidDiff) <= this.equalizeTolerance * 1.4) {
      this.equalized = true;
      this.equalizedTimer += dt;
    } else {
      this.equalized = false;
      this.equalizedTimer = 0;
    }
  }

  render(ctx) {
    const { COLORS } = CONFIG;
    const cx = this.centerX;
    const cy = this.centerY;
    const leftX = cx - this.columnSpacing / 2;
    const rightX = cx + this.columnSpacing / 2;
    const halfTube = this.tubeWidth / 2;

    // Fluid column surface Y positions:
    // Higher left pressure pushes left column DOWN and right column UP.
    const offsetPx = this.fluidDiff * this.maxOffset;
    const leftSurfaceY = this.midLevelY + offsetPx;
    const rightSurfaceY = this.midLevelY - offsetPx;

    ctx.save();

    // 1. Industrial steel mounting plate
    const plateW = 280;
    const plateH = 290;
    const plateX = cx - plateW / 2;
    const plateY = this.tubeTop - 36;

    ctx.fillStyle = 'rgba(8, 18, 28, 0.72)';
    this._roundRect(ctx, plateX + 6, plateY + 8, plateW, plateH, 18);
    ctx.fill();

    ctx.fillStyle = COLORS.steelMid;
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = 4;
    this._roundRect(ctx, plateX, plateY, plateW, plateH, 18);
    ctx.fill();
    ctx.stroke();

    // Inner recessed panel
    ctx.fillStyle = '#0e1e2e';
    this._roundRect(ctx, plateX + 14, plateY + 14, plateW - 28, plateH - 28, 12);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = this.equalized
      ? 'rgba(72, 245, 168, 0.75)'
      : 'rgba(123, 224, 255, 0.25)';
    ctx.stroke();

    // Corner rivets
    const rivets = [
      [plateX + 24, plateY + 24],
      [plateX + plateW - 24, plateY + 24],
      [plateX + 24, plateY + plateH - 24],
      [plateX + plateW - 24, plateY + plateH - 24],
    ];
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.steelHighlight;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = COLORS.outline;
      ctx.stroke();
    }

    // 2. Title header
    ctx.font = 'bold 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = COLORS.iceLight;
    ctx.fillText('U-TUBE MANOMETER', cx, plateY + 26);

    // 3. Equilibrium reference line (target level)
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = this.equalized
      ? 'rgba(72, 245, 168, 0.85)'
      : 'rgba(242, 184, 48, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftX - halfTube - 18, this.midLevelY);
    ctx.lineTo(rightX + halfTube + 18, this.midLevelY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 4. U-tube outer glass casing (dark background track)
    ctx.save();
    this._traceUTubePath(ctx, leftX, rightX, this.tubeTop, this.tubeBottom);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = COLORS.outline;
    ctx.lineWidth = this.tubeWidth + 10;
    ctx.stroke();

    ctx.strokeStyle = '#091522';
    ctx.lineWidth = this.tubeWidth + 2;
    ctx.stroke();
    ctx.restore();

    // 5. Glowing fluid inside U-tube (clipped to tube interior)
    const fluidColor = this.equalized ? '#3ef0a8' : '#3ed6ff';
    const fluidGlow = this.equalized ? '#9dffda' : '#b8f3ff';
    const wave = Math.sin(this.elapsed * 4) * (1.2 + Math.abs(this.fluidVel) * 6);

    ctx.save();
    this._traceUTubePath(ctx, leftX, rightX, this.tubeTop, this.tubeBottom);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = this.tubeWidth - 6;
    ctx.strokeStyle = fluidColor;

    // Draw bottom bend fluid
    ctx.beginPath();
    ctx.moveTo(leftX, this.tubeBottom);
    ctx.arc(cx, this.tubeBottom, this.columnSpacing / 2, Math.PI, 0, true);
    ctx.stroke();

    // Left vertical fluid column
    ctx.fillStyle = fluidColor;
    ctx.fillRect(
      leftX - (halfTube - 3),
      leftSurfaceY + wave * 0.4,
      this.tubeWidth - 6,
      Math.max(0, this.tubeBottom - (leftSurfaceY + wave * 0.4) + 2)
    );
    // Left meniscus highlight
    ctx.fillStyle = fluidGlow;
    ctx.beginPath();
    ctx.ellipse(leftX, leftSurfaceY + wave * 0.4, halfTube - 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Right vertical fluid column
    ctx.fillStyle = fluidColor;
    ctx.fillRect(
      rightX - (halfTube - 3),
      rightSurfaceY - wave * 0.4,
      this.tubeWidth - 6,
      Math.max(0, this.tubeBottom - (rightSurfaceY - wave * 0.4) + 2)
    );
    // Right meniscus highlight
    ctx.fillStyle = fluidGlow;
    ctx.beginPath();
    ctx.ellipse(rightX, rightSurfaceY - wave * 0.4, halfTube - 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 6. Specular glass tube reflection highlights
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftX - halfTube + 8, this.tubeTop + 8);
    ctx.lineTo(leftX - halfTube + 8, this.tubeBottom - 6);
    ctx.moveTo(rightX - halfTube + 8, this.tubeTop + 8);
    ctx.lineTo(rightX - halfTube + 8, this.tubeBottom - 6);
    ctx.stroke();
    ctx.restore();

    // 7. Measurement tick marks along the outer sides
    ctx.strokeStyle = 'rgba(216, 246, 255, 0.35)';
    ctx.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) {
      const ty = this.midLevelY + (i / 3) * (this.maxOffset - 4);
      ctx.beginPath();
      ctx.moveTo(leftX - halfTube - 12, ty);
      ctx.lineTo(leftX - halfTube - 5, ty);
      ctx.moveTo(rightX + halfTube + 5, ty);
      ctx.lineTo(rightX + halfTube + 12, ty);
      ctx.stroke();
    }

    // 8. Column labels & pressure readouts
    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = COLORS.iceLight;
    ctx.fillText(`A ${Math.round(this.pLeft)}`, leftX, this.tubeTop - 16);
    ctx.fillText(`B ${Math.round(this.pRight)}`, rightX, this.tubeTop - 16);

    // 9. Equalization / ΔP status pill at bottom of plate
    const deltaP = this.pLeft - this.pRight;
    const pillY = plateY + plateH - 30;
    const pillW = 164;
    const pillH = 24;

    ctx.fillStyle = this.equalized ? 'rgba(14, 62, 46, 0.92)' : 'rgba(18, 30, 44, 0.92)';
    ctx.strokeStyle = this.equalized ? '#3ef0a8' : COLORS.hazardYellow;
    ctx.lineWidth = 2;
    this._roundRect(ctx, cx - pillW / 2, pillY - pillH / 2, pillW, pillH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = this.equalized ? '#9dffda' : COLORS.hazardYellow;
    const statusText = this.equalized
      ? '✓ EQUALIZED'
      : `ΔP ${deltaP > 0 ? '+' : ''}${deltaP.toFixed(0)} PSI`;
    ctx.fillText(statusText, cx, pillY + 0.5);

    ctx.restore();
  }

  _traceUTubePath(ctx, leftX, rightX, topY, bottomY) {
    const cx = (leftX + rightX) / 2;
    const r = (rightX - leftX) / 2;
    ctx.beginPath();
    ctx.moveTo(leftX, topY);
    ctx.lineTo(leftX, bottomY);
    ctx.arc(cx, bottomY, r, Math.PI, 0, true);
    ctx.lineTo(rightX, topY);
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
