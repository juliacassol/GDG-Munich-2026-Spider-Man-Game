import { LevelConfig, Obstacle } from './types';

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    title: 'Stage 1: Midtown Rooftops',
    subtitle: 'Dodge rooftops and lasers, then defeat Green Goblin',
    bossId: 'green_goblin',
    bossName: 'Green Goblin',
    skyTop: '#0f172a',
    skyBottom: '#ea580c',
    accentColor: '#e11d48',
    bossEntryDistance: 1200,
    baseSpeed: 215,
    bossMaxHp: 4,
  },
  {
    id: 2,
    title: 'Stage 2: Queensboro Bridge',
    subtitle: 'Weave through Oscorp barriers and battle Doctor Octopus',
    bossId: 'doc_ock',
    bossName: 'Doctor Octopus',
    skyTop: '#090d1f',
    skyBottom: '#2563eb',
    accentColor: '#facc15',
    bossEntryDistance: 1300,
    baseSpeed: 230,
    bossMaxHp: 5,
  },
  {
    id: 3,
    title: 'Stage 3: Oscorp Tower',
    subtitle: 'Survive the night assault and take down Venom',
    bossId: 'venom',
    bossName: 'Venom',
    skyTop: '#111827',
    skyBottom: '#581c87',
    accentColor: '#22c55e',
    bossEntryDistance: 1400,
    baseSpeed: 245,
    bossMaxHp: 6,
  },
];

/**
 * Generates balanced infinite obstacle segments ahead of the camera
 * until the boss is defeated or the player runs out of HP.
 * Balanced spacing gives comfortable room to web-swing while keeping ground, mid, and occasional high threats active.
 */
export function generateInfiniteObstacleSegment(
  startX: number,
  segmentIndex: number,
  levelId: number
): { obstacles: Obstacle[]; nextX: number } {
  const obstacles: Obstacle[] = [];
  const gapScale = Math.max(0.88, 1 - (levelId - 1) * 0.055);
  const pattern = segmentIndex % 7;

  if (pattern === 0) {
    // Low chimney + mid fragile crate
    obstacles.push({
      id: `seg-${segmentIndex}-a`,
      kind: 'chimney',
      x: startX,
      yFromGround: 0,
      width: 52,
      height: 58,
    });
    obstacles.push({
      id: `seg-${segmentIndex}-b`,
      kind: 'fragile_crate',
      x: startX + Math.round(300 * gapScale),
      yFromGround: 135,
      width: 54,
      height: 56,
    });
  } else if (pattern === 1) {
    // Mid laser + ground building block
    obstacles.push({
      id: `seg-${segmentIndex}-a`,
      kind: 'laser_gate',
      x: startX,
      yFromGround: 95,
      width: 22,
      height: 135,
      oscillateAmp: 22,
      oscillateSpeed: 1.8 + levelId * 0.25,
      oscillatePhase: segmentIndex * 0.7,
    });
    obstacles.push({
      id: `seg-${segmentIndex}-b`,
      kind: 'building_wall',
      x: startX + Math.round(320 * gapScale),
      yFromGround: 0,
      width: 78,
      height: 105,
    });
  } else if (pattern === 2) {
    // Mid safe ledge + occasional high laser (leaving plenty of air space)
    obstacles.push({
      id: `seg-${segmentIndex}-a`,
      kind: 'rooftop_ledge',
      x: startX,
      yFromGround: 120,
      width: 165,
      height: 26,
    });
    obstacles.push({
      id: `seg-${segmentIndex}-b`,
      kind: 'laser_gate',
      x: startX + Math.round(295 * gapScale),
      yFromGround: 330,
      width: 22,
      height: 92,
    });
  } else if (pattern === 3) {
    // Ground laser + ground fragile crate
    obstacles.push({
      id: `seg-${segmentIndex}-a`,
      kind: 'laser_gate',
      x: startX,
      yFromGround: 0,
      width: 22,
      height: 132,
    });
    obstacles.push({
      id: `seg-${segmentIndex}-b`,
      kind: 'fragile_crate',
      x: startX + Math.round(295 * gapScale),
      yFromGround: 0,
      width: 56,
      height: 68,
    });
  } else if (pattern === 4) {
    // Ground building + floating mid platform
    obstacles.push({
      id: `seg-${segmentIndex}-a`,
      kind: 'building_wall',
      x: startX,
      yFromGround: 0,
      width: 84,
      height: 132,
    });
    obstacles.push({
      id: `seg-${segmentIndex}-b`,
      kind: 'rooftop_ledge',
      x: startX + Math.round(300 * gapScale),
      yFromGround: 175,
      width: 155,
      height: 26,
    });
  } else if (pattern === 5) {
    // Occasional upper block + low oscillating laser
    obstacles.push({
      id: `seg-${segmentIndex}-a`,
      kind: 'building_wall',
      x: startX,
      yFromGround: 325,
      width: 72,
      height: 88,
    });
    obstacles.push({
      id: `seg-${segmentIndex}-b`,
      kind: 'laser_gate',
      x: startX + Math.round(300 * gapScale),
      yFromGround: 20,
      width: 22,
      height: 140,
      oscillateAmp: 24,
      oscillateSpeed: 2.0,
      oscillatePhase: segmentIndex,
    });
  } else {
    // Low ledge + mid laser
    obstacles.push({
      id: `seg-${segmentIndex}-a`,
      kind: 'rooftop_ledge',
      x: startX,
      yFromGround: 0,
      width: 180,
      height: 68,
    });
    obstacles.push({
      id: `seg-${segmentIndex}-b`,
      kind: 'laser_gate',
      x: startX + Math.round(330 * gapScale),
      yFromGround: 115,
      width: 22,
      height: 125,
    });
  }

  return {
    obstacles,
    nextX: startX + Math.round(635 * gapScale),
  };
}
