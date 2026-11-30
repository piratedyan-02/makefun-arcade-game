// Comet Courier — configuration. All tuning in one place.
export const STEP = 1 / 60;
export const VIEW_W = 1280;
export const VIEW_H = 480;
export const GROUND_Y = 452; // shards that reach this line are missed

export const SKIFF = {
  y: 424, // skiff centre height
  speed: 560, // px per second
  halfW: 34, // catch scoop half-width
  halfH: 12,
  radius: 20, // hitbox radius for asteroids
};

export const WAVE_LEN = 18; // seconds per wave
export const LIVES_START = 3;
export const INVULN = 1.6; // seconds of flashing safety after a hit

export const SHARD = {
  baseFall: 120, // px per second at wave 1
  fallPerWave: 16,
  radius: 11,
  value: 10, // points before the combo multiplier
  drift: 26, // sideways sway, px per second
};

export const ROCK = {
  baseFall: 95,
  fallPerWave: 12,
  radiusMin: 13,
  radiusMax: 26,
};

export const COMBO = {
  perStep: 4, // every 4 consecutive catches raises the multiplier
  maxMult: 5,
};

export const SPAWN = {
  shardEvery: 0.9, // seconds between shard spawns at wave 1
  rockEvery: 2.4, // seconds between asteroid spawns at wave 1
  perWaveFaster: 0.95, // spawn intervals shrink by this each wave
  rockSharePerWave: 0.06, // extra asteroid share each wave (cap 0.45)
};
