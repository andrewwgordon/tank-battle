/**
 * Updates the HTML-based HUD overlay with current game state.
 */
export class HUD {
  private scoreEl: HTMLElement;
  private livesEl: HTMLElement;
  private waveEl: HTMLElement;
  private ammoEl: HTMLElement;
  private hudContainer: HTMLElement;

  constructor() {
    this.hudContainer = document.getElementById('hud')!;
    this.scoreEl = document.getElementById('hud-score')!;
    this.livesEl = document.getElementById('hud-lives')!;
    this.waveEl = document.getElementById('hud-wave')!;
    this.ammoEl = document.getElementById('hud-ammo')!;
  }

  public show(): void {
    this.hudContainer.style.display = 'block';
  }

  public hide(): void {
    this.hudContainer.style.display = 'none';
  }

  public updateScore(score: number): void {
    this.scoreEl.textContent = `SCORE: ${score}`;
  }

  public updateLives(lives: number): void {
    this.livesEl.textContent = `LIVES: ${lives}`;
  }

  public updateWave(wave: number): void {
    this.waveEl.textContent = `WAVE: ${wave}`;
  }

  public updateAmmo(ammo: number): void {
    this.ammoEl.textContent = `AMMO: ${ammo}`;
  }

  public updateAll(score: number, lives: number, wave: number, ammo: number): void {
    this.updateScore(score);
    this.updateLives(lives);
    this.updateWave(wave);
    this.updateAmmo(ammo);
  }
}