import { Game } from './game/Game.js';

function bootstrap() {
  const canvas = document.getElementById('gameCanvas');
  const container = document.getElementById('game-container');
  const hudFps = document.getElementById('hud-fps');
  const hudStatus = document.getElementById('hud-status');
  const pauseOverlay = document.getElementById('pause-overlay');

  if (!canvas || !container) {
    console.error('Frost-Pressure Arena: Missing required canvas or container element.');
    return;
  }

  const game = new Game({
    canvas,
    container,
    hudFps,
    hudStatus,
    pauseOverlay,
  });

  game.start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
