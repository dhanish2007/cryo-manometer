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
    this.gameoverOverlay = elements.gameoverOverlay;
    this.gameoverReason = elements.gameoverReason;
    this.btnRetry = elements.btnRetry;
    this.btnGameoverMenu = elements.btnGameoverMenu;

    this.mode = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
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
    this._bindValveControls();
  }

  _bindValveControls() {
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.mode !== 'playing') {
        this.canvas.style.cursor = 'default';
        return;
      }
      const pos = this.viewport.clientToLogical(e.clientX, e.clientY);
      const hit = this.arena.vault.hitTestValve(pos.x, pos.y);
      this.arena.vault.setHovered(hit);
      this.canvas.style.cursor = hit >= 0 ? 'pointer' : 'default';
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'playing') return;
      const pos = this.viewport.clientToLogical(e.clientX, e.clientY);
      const hit = this.arena.vault.hitTestValve(pos.x, pos.y);
      if (hit >= 0) {
        this.arena.vault.selectValve(hit);
      }
    });

    this.canvas.addEventListener('dblclick', (e) => {
      if (this.mode !== 'playing') return;
      const pos = this.viewport.clientToLogical(e.clientX, e.clientY);
      const hit = this.arena.vault.hitTestValve(pos.x, pos.y);
      if (hit >= 0) {
        this.arena.vault.selectValve(hit);
        this.arena.vault.toggleValve(hit);
      }
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.mode !== 'playing') return;
        e.preventDefault();
        const pos = this.viewport.clientToLogical(e.clientX, e.clientY);
        const hit = this.arena.vault.hitTestValve(pos.x, pos.y);
        const target = hit >= 0 ? hit : this.arena.vault.selectedValveIndex;
        if (hit >= 0) this.arena.vault.selectValve(hit);
        const delta = e.deltaY < 0 ? Math.PI * 0.25 : -Math.PI * 0.25;
        this.arena.vault.rotateValve(target, delta);
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      if (this.mode !== 'playing') return;
      const vault = this.arena.vault;
      const idx = vault.selectedValveIndex;

      if (e.code === 'Digit1') vault.selectValve(0);
      else if (e.code === 'Digit2') vault.selectValve(1);
      else if (e.code === 'Digit3') vault.selectValve(2);
      else if (e.code === 'Digit4') vault.selectValve(3);
      else if (e.code === 'Tab' || e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        vault.cycleValve(1);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        vault.cycleValve(-1);
      } else if (e.code === 'KeyE' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        vault.rotateValve(idx, Math.PI * 0.25);
      } else if (e.code === 'KeyQ' || e.code === 'ArrowDown' || e.code === 'KeyS') {
        vault.rotateValve(idx, -Math.PI * 0.25);
      } else if (e.code === 'Space' || e.code === 'Enter') {
        if (!e.repeat) {
          e.preventDefault();
          vault.toggleValve(idx);
        }
      }
    });
  }

  _bindMenu() {
    this.btnPlay?.addEventListener('click', () => this.startGame());
    this.btnLevels?.addEventListener('click', () => this.showMenuView('levels'));
    this.btnInstructions?.addEventListener('click', () => this.showMenuView('instructions'));
    this.btnSound?.addEventListener('click', () => this.toggleSound());
    this.btnResume?.addEventListener('click', () => this.togglePause());
    this.btnMenu?.addEventListener('click', () => this.returnToMenu());
    this.btnRetry?.addEventListener('click', () => this.startGame());
    this.btnGameoverMenu?.addEventListener('click', () => this.returnToMenu());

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
    this.arena.reset();
    this.mode = 'playing';
    this.menuOverlay?.classList.add('hidden');
    this.pauseOverlay?.classList.add('hidden');
    this.gameoverOverlay?.classList.add('hidden');
    this.hudOverlay?.classList.remove('hidden');
    if (this.hudLevel) this.hudLevel.textContent = `LVL ${this.selectedLevel}`;
    if (this.hudStatus) this.hudStatus.textContent = 'ACTIVE';
  }

  returnToMenu() {
    this.arena.reset();
    this.mode = 'menu';
    this.pauseOverlay?.classList.add('hidden');
    this.gameoverOverlay?.classList.add('hidden');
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

    if (this.mode === 'playing') {
      const blown = this.arena.vault.tankSystem.blownTank;
      if (blown) {
        this.arena.triggerBlowout(blown);
        this.mode = 'gameover';
        if (this.gameoverReason) {
          this.gameoverReason.textContent = `Tank ${blown.id} exceeded maximum safe pressure.`;
        }
        this.gameoverOverlay?.classList.remove('hidden');
        if (this.hudStatus) this.hudStatus.textContent = 'BLOWOUT';
      } else if (this.hudStatus) {
        this.hudStatus.textContent = this.arena.vault.tankSystem.hasDanger ? 'DANGER' : 'ACTIVE';
      }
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
    this.arena.render(ctx, this.mode === 'playing');
  }
}
