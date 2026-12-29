/**
 * Manages responsive canvas sizing, devicePixelRatio scaling,
 * and mapping client pointer coordinates to logical canvas space.
 */
export class Viewport {
  constructor(canvas, container, logicalWidth, logicalHeight) {
    this.canvas = canvas;
    this.container = container;
    this.ctx = canvas.getContext('2d');
    this.logicalWidth = logicalWidth;
    this.logicalHeight = logicalHeight;
    this.aspectRatio = logicalWidth / logicalHeight;

    this.displayWidth = logicalWidth;
    this.displayHeight = logicalHeight;
    this.dpr = 1;

    this._onResize = () => this.resize();
    this._resizeObserver = null;
  }

  attach() {
    this.resize();
    window.addEventListener('resize', this._onResize);
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(this._onResize);
      this._resizeObserver.observe(this.container);
    }
  }

  detach() {
    window.removeEventListener('resize', this._onResize);
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    const availableW = Math.max(1, rect.width);
    const availableH = Math.max(1, rect.height);

    let targetW = availableW;
    let targetH = targetW / this.aspectRatio;

    if (targetH > availableH) {
      targetH = availableH;
      targetW = targetH * this.aspectRatio;
    }

    this.displayWidth = Math.floor(targetW);
    this.displayHeight = Math.floor(targetH);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = `${this.displayWidth}px`;
    this.canvas.style.height = `${this.displayHeight}px`;

    this.canvas.width = Math.floor(this.displayWidth * this.dpr);
    this.canvas.height = Math.floor(this.displayHeight * this.dpr);

    // Scale context so all drawing uses the fixed logical coordinate space
    const scaleX = this.canvas.width / this.logicalWidth;
    const scaleY = this.canvas.height / this.logicalHeight;
    this.ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  }

  /**
   * Convert a pointer event's client coordinates into logical canvas coordinates.
   */
  clientToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    return {
      x: nx * this.logicalWidth,
      y: ny * this.logicalHeight,
    };
  }
}
