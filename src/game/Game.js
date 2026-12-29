import { CONFIG } from '../config.js';
import { Viewport } from '../core/Viewport.js';
import { Input } from '../core/Input.js';
import { GameLoop } from '../core/GameLoop.js';
import { Arena } from './Arena.js';

/**
 * Top-level game controller connecting viewport, input, loop,
 * interactive main menu, and game modules.
 */
export class Game {
  constructor(elements) {
    this.canvas = elements.canvas;
    this.container = elements.container;
    this.hudOverlay = elements.hudOverlay;
    this.hudFps = elements.hudFps;
    this.hudLevel = elements.hudLevel;
    this.hudStatus = elements.hudStatus;
    this.pauseOverlay = elements.pauseOverlay;
    this.menuOverlay = elements.menuOverlay;
    this.menuHome = elements.menuHome;
    this.menuInstructions = elements.menuInstructions;
    this.menuLevels = elements.menuLevels;
    this.btnPlay = elements.btnPlay;
    this.btnLevels = elements.btnLevels;
    this.btnInstructions = elements.btnInstructions;
    this.btnSound = elements.btnSound;
    this.soundIcon = elements.soundIcon;
    this.soundLabel = elements.soundLabel;
    this.btnResume = elements.btnResume;
    this.btnMenu = elements.btnMenu;

    this.mode = 'menu'; // 'menu' | 'playing' | 'paused'
    this.selectedLevel = 1;
    this.soundEnabled = true;
    this._hudTimer = 0;

    this.viewport = new Viewport(
      this.canvas,
      this.container,
      CONFIG.LOGICAL_WIDTH,
      CONFIG.LOGICAL_HEIGHT
    );
    this.input = new Input(this.canvas, this.viewport, {
      onTogglePause: () => {
        if (this.mode === 'playing' || this.mode === 'paused') {
          this.togglePause();
        }
      },
    });
    this.arena = new Arena(CONFIG.LOGICAL_WIDTH, CONFIG.LOGICAL_HEIGHT);

    this.loop = new GameLoop({
      update: (dt) => this.update(dt),
      render: () => this.render(),
      maxDt: CONFIG.MAX_DT,
    });

    this._bindMenu();
  }

  _bindMenu() {
    this.btnPlay?.addEventListener('click', () => this.startGame());
    this.btnLevels?.addEventListener('click', () => this.showMenuView('levels'));
    this.btnInstructions?.addEventListener('click', () => this.showMenuView('instructions'));
    this.btnSound?.addEventListener('click', () => this.toggleSound());
    this.btnResume?.addEventListener('click', () => this.togglePause());
    this.btnMenu?.addEventListener('click', () => this.returnToMenu());

    this.menuOverlay?.querySelectorAll('[data-back="home"]').forEach((btn) => {
      btn.addEventListener('click', () => this.showMenuView('home'));
    });

    this.menuLevels?.querySelectorAll('[data-level]').forEach((card) => {
      card.addEventListener('click', () => {
        const level = Number(card.getAttribute('data-level'));
        this.selectLevel(level);
      });
    });
  }

  showMenuView(view) {
    this.menuHome?.classList.toggle('hidden', view !== 'home');
    this.menuInstructions?.classList.toggle('hidden', view !== 'instructions');
    this.menuLevels?.classList.toggle('hidden', view !== 'levels');
  }

  selectLevel(level) {
    this.selectedLevel = level;
    if (this.hudLevel) {
      this.hudLevel.textContent = `LVL ${level}`;
    }
    this.menuLevels?.querySelectorAll('[data-level]').forEach((card) => {
      card.classList.toggle(
        'selected',
        Number(card.getAttribute('data-level')) === level
      );
    });
  }

  toggleSound() {
    this.soundEnabled = !this.soundEnabled;
    if (this.btnSound) {
      this.btnSound.setAttribute('aria-pressed', String(this.soundEnabled));
    }
    if (this.soundIcon) {
      this.soundIcon.innerHTML = this.soundEnabled ? '&#128266;' : '&#128263;';
    }
    if (this.soundLabel) {
      this.soundLabel.textContent = this.soundEnabled ? 'SOUND: ON' : 'SOUND: OFF';
    }
  }

  startGame() {
    this.mode = 'playing';
    this.menuOverlay?.classList.add('hidden');
    this.pauseOverlay?.classList.add('hidden');
    this.hudOverlay?.classList.remove('hidden');
    if (this.hudLevel) this.hudLevel.textContent = `LVL ${this.selectedLevel}`;
    if (this.hudStatus) this.hudStatus.textContent = 'ACTIVE';
  }

  returnToMenu() {
    this.mode = 'menu';
    this.pauseOverlay?.classList.add('hidden');
    this.hudOverlay?.classList.add('hidden');
    this.menuOverlay?.classList.remove('hidden');
    this.showMenuView('home');
  }

  togglePause() {
    const pausing = this.mode === 'playing';
    this.mode = pausing ? 'paused' : 'playing';
    this.pauseOverlay?.classList.toggle('hidden', !pausing);
    if (this.hudStatus) {
      this.hudStatus.textContent = pausing ? 'PAUSED' : 'ACTIVE';
    }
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

  update(dt) {
    // Keep the live vault & frost particles animated on the main menu
    if (this.mode !== 'paused') {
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
