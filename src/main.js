import { Game } from './game/Game.js';

function bootstrap() {
  const canvas = document.getElementById('gameCanvas');
  const container = document.getElementById('game-container');

  if (!canvas || !container) {
    console.error('Frost-Pressure Arena: Missing required canvas or container element.');
    return;
  }

  const game = new Game({
    canvas,
    container,
    hudOverlay: document.getElementById('hud-overlay'),
    hudFps: document.getElementById('hud-fps'),
    hudLevel: document.getElementById('hud-level'),
    hudStatus: document.getElementById('hud-status'),
    pauseOverlay: document.getElementById('pause-overlay'),
    menuOverlay: document.getElementById('menu-overlay'),
    menuHome: document.getElementById('menu-home'),
    menuInstructions: document.getElementById('menu-instructions'),
    menuLevels: document.getElementById('menu-levels'),
    btnPlay: document.getElementById('btn-play'),
    btnLevels: document.getElementById('btn-levels'),
    btnInstructions: document.getElementById('btn-instructions'),
    btnSound: document.getElementById('btn-sound'),
    soundIcon: document.getElementById('sound-icon'),
    soundLabel: document.getElementById('sound-label'),
    btnResume: document.getElementById('btn-resume'),
    btnMenu: document.getElementById('btn-menu'),
    gameoverOverlay: document.getElementById('gameover-overlay'),
    gameoverReason: document.getElementById('gameover-reason'),
    btnRetry: document.getElementById('btn-retry'),
    btnGameoverMenu: document.getElementById('btn-gameover-menu'),
  });

  game.start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
