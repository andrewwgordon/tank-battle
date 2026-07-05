import { Game } from './Game';

// Initialize the game when the page loads
window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.createElement('canvas');
  canvas.id = 'renderCanvas';
  document.body.prepend(canvas);

  const game = new Game(canvas);

  // Handle window resize
  window.addEventListener('resize', () => {
    // Engine handles resize automatically via the render loop
  });

  // Expose game for debugging
  (window as any).game = game;
});