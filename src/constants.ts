// Game tuning constants — all values in Babylon.js units
export const GAME = {
  TITLE: 'BATTLEZONE',
  WAVE_ENEMIES_BASE: 4,
  WAVE_ENEMIES_INCREMENT: 2,
  WAVE_SPAWN_DELAY_MS: 3000,
  RESPAWN_DELAY_MS: 2000,
  INVULNERABILITY_MS: 3000,
  WAVE_ANNOUNCE_DURATION_MS: 2000,
  DIFFICULTY_GRADIENT: 0.1,
} as const;

export const PLAYER = {
  SPEED: 12,
  ROTATION_SPEED: 1.8,
  TURRET_ROTATION_SPEED: 2.5,
  FIRE_COOLDOWN_MS: 600,
  MAX_AMMO: 25,
  RELOAD_TIME_MS: 800,
  LIVES_START: 3,
  INVINCIBLE_AFTER_HIT_MS: 2000,
  COLLISION_RADIUS: 1.8,
  HULL_WIDTH: 2.0,
  HULL_HEIGHT: 0.6,
  HULL_DEPTH: 3.0,
  TURRET_WIDTH: 1.6,
  TURRET_HEIGHT: 0.4,
  TURRET_DEPTH: 1.6,
  BARREL_LENGTH: 1.8,
  BARREL_RADIUS: 0.15,
} as const;

export const ENEMY = {
  SPEED: 6,
  ROTATION_SPEED: 1.2,
  FIRE_COOLDOWN_MS: 1500,
  FIRE_RANGE: 60,
  DETECTION_RANGE: 80,
  PATROL_RADIUS: 30,
  HEALTH: 1,
  SCORE_VALUE: 200,
  COLLISION_RADIUS: 1.6,
  HULL_WIDTH: 1.8,
  HULL_HEIGHT: 0.5,
  HULL_DEPTH: 2.6,
  TURRET_WIDTH: 1.4,
  TURRET_HEIGHT: 0.35,
  TURRET_DEPTH: 1.4,
  BARREL_LENGTH: 1.5,
  BARREL_RADIUS: 0.12,
} as const;

export const PROJECTILE = {
  SPEED: 40,
  LIFETIME_SECONDS: 2.0,
  RADIUS: 0.12,
  LENGTH: 0.5,
} as const;

export const TERRAIN = {
  SIZE: 200,                    // total playfield size (square)
  HALF_SIZE: 100,               // half the size
  BOWL_EDGE_ZONE: 20,           // distance from edge where curve starts
  GRID_DIVISIONS: 20,           // number of grid cells per axis
  GRID_LINE_WIDTH: 0.04,
  MOUNTAIN_COUNT: 8,
  MOUNTAIN_MIN_HEIGHT: 6,
  MOUNTAIN_MAX_HEIGHT: 18,
  MOUNTAIN_BASE_WIDTH: 4,
  BOWL_HEIGHT: 4,               // how much edges curve up
} as const;

export const COLORS = {
  PHOSPHOR_GREEN: '#00ff00',
  PHOSPHOR_GREEN_DIM: '#003300',
  PHOSPHOR_GREEN_HEX: 0x00ff00,
  PHOSPHOR_BRIGHT: '#66ff66',
  HIT_RED: '#ff3300',
  EXPLOSION_ORANGE: '#ff6600',
  BACKGROUND: '#000000',
} as const;

export const CAMERA = {
  FOV: 1.2,
  NEAR_PLANE: 0.1,
  FAR_PLANE: 500,
  HEIGHT_OFFSET: 1.8,           // camera height above ground
  LOOK_OFFSET: 3.0,             // how far ahead the camera looks
} as const;