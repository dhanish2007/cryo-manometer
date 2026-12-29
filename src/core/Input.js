/**
 * Centralized keyboard and pointer input handler.
 */
export class Input {
  constructor(canvas, viewport, { onTogglePause } = {}) {
    this.canvas = canvas;
    this.viewport = viewport;
    this.onTogglePause = onTogglePause;

    this.keys = new Set();
    this.pointer = {
      x: viewport.logicalWidth / 2,
      y: viewport.logicalHeight / 2,
      down: false,
      inside: false,
    };

    this._onKeyDown = (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if ((code === 'KeyP' || code === 'Escape') && !e.repeat) {
        if (this.onTogglePause) this.onTogglePause();
        return;
      }
      this.keys.add(code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onPointerMove = (e) => {
      const pos = this.viewport.clientToLogical(e.clientX, e.clientY);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
      this.pointer.inside = true;
    };

    this._onPointerDown = (e) => {
      const pos = this.viewport.clientToLogical(e.clientX, e.clientY);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
      this.pointer.down = true;
    };

    this._onPointerUp = () => {
      this.pointer.down = false;
    };

    this._onPointerLeave = () => {
      this.pointer.inside = false;
      this.pointer.down = false;
    };

    this._onBlur = () => {
      this.keys.clear();
      this.pointer.down = false;
    };
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave);
  }

  isDown(code) {
    return this.keys.has(code);
  }
}
