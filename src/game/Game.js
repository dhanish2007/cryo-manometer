import { CONFIG } from '../config.js';
import { Viewport } from '../core/Viewport.js';
import { Input } from '../core/Input.js';
import { GameLoop } from '../core/GameLoop.js';
import { Arena } from './Arena.js';

/**
 * Top-level game controller connecting viewport, input, loop, and game modules.
 */
export class Game {
  constructor({ canvas, container, hudFps, hudStatus, pauseOverlay }) {
    this.canvas = canvas;
    this.container = container;
    this.hudFps = hudFps;
    this.hudStatus = hudStatus;
    this.pauseOverlay = pauseOverlay;

    this.paused = false;
    this._hudTimer = 0;

    this.viewport = new Viewport(
      canvas,
      container,
      CONFIG.LOGICAL_WIDTH,
      CONFIG.LOGICAL_HEIGHT
    );
    this.input = new Input(canvas, this.viewport, {
      onTogglePause: () => this.togglePause(),
    });
    this.arena = new Arena(CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);

    this.loop = new GameLoop({
      update: (dt) => this.update(dt),
      render: () => this.render(),
      maxDt: CONFIG.MAX_DT,
    });
  }

  start() {
    this.viewport.attach();
    this.input.attach();
    this.loop.start();
  }

  destroy() {
    this.loop.stop();
    this.input.detach();
    this.viewport.detach();
  }

  togglePause() {
    this.paused = !this.paused;
    if (this.pauseOverlay) {
      this.pauseOverlay.classList.toggle('hidden', !this.paused);
    }
    if (this.hudStatus) {
      this.hudStatus.textContent = this.paused ? 'PAUSED' : 'ACTIVE';
    }
  }

  update(dt) {
    if (!this.paused) {
      this.arena.update(dt);
    }

    this._hudTimer += dt;
    if (this._hudTimer >= 0.25) {
      this._hudTimer = 0;
      if (this.hudFps) {
        this.hudFps.textContent = `${this.loop.fps} FPS`;
      }
    }
  }

  render() {
    const ctx = this.viewport.ctx;
    ctx.clearRect(0, 0, CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);
    this.arena.render(ctx);
  }
}
