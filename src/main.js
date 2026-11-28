import { Game } from './core/Game.js';

let game = null;

async function init() {
  const canvas = document.getElementById('game-canvas');
  
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  
  game = new Game(canvas);
  
  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    if (game) game.resize();
  });
  
  window.addEventListener('beforeunload', () => {
    if (game) game.dispose();
  });
  
  document.addEventListener('visibilitychange', () => {
    if (game && game.state.running && !game.state.paused && document.hidden) {
      game.pause();
    }
  });
}

init().catch(console.error);

window.STREET_MAYHEM = {
  getGame: () => game
};