export type GamePhase =
  | 'TITLE_MENU'
  | 'INSTRUCTIONS'
  | 'PLAYING'
  | 'PAUSED'
  | 'VICTORY'
  | 'GAME_OVER';

export type BossId = 'green_goblin' | 'doc_ock' | 'venom';

export type ObstacleKind =
  | 'building_wall' // Solid building block on ground or high lane
  | 'rooftop_ledge' // Safe platform to land and run on
  | 'laser_gate'    // Oscorp laser barrier (dodge or spin through)
  | 'fragile_crate' // Fragile crate (smashable with Spin)
  | 'chimney';      // Low rooftop obstacle

export interface Obstacle {
  id: string;
  kind: ObstacleKind;
  x: number;
  /** Height above base ground (0 = resting on ground) */
  yFromGround: number;
  width: number;
  height: number;
  destroyed?: boolean;
  oscillateAmp?: number;
  oscillateSpeed?: number;
  oscillatePhase?: number;
}

export interface Projectile {
  id: string;
  kind: 'pumpkin_bomb' | 'goblin_blast' | 'octo_orb' | 'venom_spike';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  active: boolean;
}

export interface ComicCallout {
  id: string;
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  bgColor: string;
  scale: number;
  life: number;
  maxLife: number;
  angle: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'circle' | 'shard' | 'ring';
}

export interface WebAnchor {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  grounded: boolean;
  swinging: boolean;
  holdingWeb: boolean;
  swingPhase: number;
  spinTimer: number;
  spinDuration: number;
  invincibleTimer: number;
  health: number;
  maxHealth: number;
  runCycle: number;
  tiltAngle: number;
  webAnchor: WebAnchor | null;
}

export interface BossState {
  active: boolean;
  defeated: boolean;
  bossId: BossId;
  name: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  patrolDir: -1 | 1;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  attackTimer: number;
  hitFlashTimer: number;
  hoverPhase: number;
  dashTimer: number;
  isDashing: boolean;
  patternIndex: number;
}

export interface LevelConfig {
  id: number;
  title: string;
  subtitle: string;
  bossId: BossId;
  bossName: string;
  skyTop: string;
  skyBottom: string;
  accentColor: string;
  bossEntryDistance: number;
  baseSpeed: number;
  bossMaxHp: number;
}

export interface HudSnapshot {
  score: number;
  health: number;
  maxHealth: number;
  progress: number;
  inBossFight: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  spinReady: boolean;
  isSpinning: boolean;
}
