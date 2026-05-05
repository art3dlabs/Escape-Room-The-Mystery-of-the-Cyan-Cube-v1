export const GAME_STATES = {
  MENU: 'menu',
  PLAYING: 'playing',
  PAUSED: 'paused',
  PUZZLE: 'puzzle',
  PUZZLE_2D: 'puzzle_2d',
  INVENTORY: 'inventory',
  VICTORY: 'victory',
} as const;

export type GameState = typeof GAME_STATES[keyof typeof GAME_STATES];
