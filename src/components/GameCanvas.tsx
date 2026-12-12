import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { gameAudio } from '../game/audio';
import { generateInfiniteObstacleSegment } from '../game/levels';
import {
  drawBoss,
  drawComicCallout,
  drawComicSkyline,
  drawGroundTrack,
  drawObstacle,
  drawParticles,
  drawProjectile,
  drawSpiderMan,
} from '../game/sprites';
import {
  BossState,
  ComicCallout,
  GamePhase,
  HudSnapshot,
  LevelConfig,
  Obstacle,
  Particle,
  PlayerState,
  Projectile,
} from '../game/types';

export interface GameCanvasHandle {
  triggerSpin: () => void;
}

interface GameCanvasProps {
  level: LevelConfig;
  phase: GamePhase;
  runKey: number;
  onHudUpdate: (hud: HudSnapshot) => void;
  onVictory: (finalScore: number) => void;
  onGameOver: (finalScore: number) => void;
}

const GRAVITY = 940;
const SPIN_DURATION = 0.58;
const SPIN_COOLDOWN = 0.45;
const DOUBLE_TAP_WINDOW_MS = 265;
const PLAYER_MAX_HP = 100;
const OBSTACLE_DAMAGE = 15;
const PROJECTILE_DAMAGE = 15;
const BOSS_CONTACT_DAMAGE = 20;

export const GameCanvas = React.forwardRef<GameCanvasHandle, GameCanvasProps>(
  ({ level, phase, runKey, onHudUpdate, onVictory, onGameOver }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const phaseRef = useRef<GamePhase>(phase);
    phaseRef.current = phase;

    const callbacksRef = useRef({ onHudUpdate, onVictory, onGameOver });
    callbacksRef.current = { onHudUpdate, onVictory, onGameOver };

    const gameRef = useRef<{
      player: PlayerState;
      boss: BossState;
      obstacles: Obstacle[];
      nextSegmentX: number;
      segmentIndex: number;
      projectiles: Projectile[];
      particles: Particle[];
      callouts: ComicCallout[];
      score: number;
      cameraX: number;
      time: number;
      spinCooldown: number;
      screenShake: number;
      lastTapAt: number;
      lastHudSync: number;
      logicalW: number;
      logicalH: number;
      groundY: number;
      ended: boolean;
    } | null>(null);

    // Reset stage state when level or runKey changes
    useEffect(() => {
      const initialH = 640;
      const initialGroundY = initialH - 94;

      const initialObstacles: Obstacle[] = [];
      let nextX = 620;
      let segIdx = 0;
      while (nextX < 2400) {
        const seg = generateInfiniteObstacleSegment(nextX, segIdx, level.id);
        initialObstacles.push(...seg.obstacles);
        nextX = seg.nextX;
        segIdx += 1;
      }

      gameRef.current = {
        player: {
          x: 120,
          y: initialGroundY - 48,
          vx: level.baseSpeed,
          vy: 0,
          width: 34,
          height: 48,
          grounded: true,
          swinging: false,
          holdingWeb: false,
          swingPhase: 0,
          spinTimer: 0,
          spinDuration: SPIN_DURATION,
          invincibleTimer: 0,
          health: PLAYER_MAX_HP,
          maxHealth: PLAYER_MAX_HP,
          runCycle: 0,
          tiltAngle: 0,
          webAnchor: null,
        },
        boss: {
          active: false,
          defeated: false,
          bossId: level.bossId,
          name: level.bossName,
          x: 680,
          y: 210,
          targetX: 400,
          targetY: 210,
          patrolDir: -1,
          width: 72,
          height: 72,
          hp: level.bossMaxHp,
          maxHp: level.bossMaxHp,
          attackTimer: 1.65,
          hitFlashTimer: 0,
          hoverPhase: 0,
          dashTimer: 0,
          isDashing: false,
          patternIndex: 0,
        },
        obstacles: initialObstacles,
        nextSegmentX: nextX,
        segmentIndex: segIdx,
        projectiles: [],
        particles: [],
        callouts: [],
        score: 0,
        cameraX: 0,
        time: 0,
        spinCooldown: 0,
        screenShake: 0,
        lastTapAt: 0,
        lastHudSync: 0,
        logicalW: 800,
        logicalH: initialH,
        groundY: initialGroundY,
        ended: false,
      };

      callbacksRef.current.onHudUpdate({
        score: 0,
        health: PLAYER_MAX_HP,
        maxHealth: PLAYER_MAX_HP,
        progress: 0,
        inBossFight: false,
        bossName: level.bossName,
        bossHp: level.bossMaxHp,
        bossMaxHp: level.bossMaxHp,
        spinReady: true,
        isSpinning: false,
      });
    }, [level, runKey]);

    const spawnCallout = (
      text: string,
      x: number,
      y: number,
      color = '#fef08a',
      bgColor = '#e11d48'
    ) => {
      const g = gameRef.current;
      if (!g) return;
      g.callouts.push({
        id: `${Date.now()}-${Math.random()}`,
        text,
        x,
        y,
        vy: -46,
        color,
        bgColor,
        scale: 1,
        life: 0.7,
        maxLife: 0.7,
        angle: (Math.random() - 0.5) * 0.22,
      });
    };

    const spawnBurst = (
      x: number,
      y: number,
      color: string,
      count: number,
      shape: Particle['shape'] = 'circle'
    ) => {
      const g = gameRef.current;
      if (!g) return;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 70 + Math.random() * 190;
        g.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: shape === 'ring' ? 24 : 4 + Math.random() * 5,
          color,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          shape,
        });
      }
    };

    const startWebPull = () => {
      const g = gameRef.current;
      if (!g || phaseRef.current !== 'PLAYING' || g.ended) return;
      const p = g.player;

      p.holdingWeb = true;
      p.swinging = true;
      p.grounded = false;
      if (p.vy > -260) {
        p.vy = -310;
      }
      p.webAnchor = {
        x: p.x + 175,
        y: 16,
        life: 0.45,
        maxLife: 0.45,
      };

      gameAudio.playThwip();
      spawnCallout('THWIP!', p.x + 34, p.y - 24, '#ffffff', '#1d4ed8');
      spawnBurst(p.x + p.width, p.y, '#ffffff', 5, 'circle');
    };

    const releaseWebPull = () => {
      const g = gameRef.current;
      if (!g) return;
      g.player.holdingWeb = false;
      g.player.swinging = false;
    };

    // In-place Spin (Shift or Double-Tap): spins without surging forward
    const triggerInPlaceSpin = () => {
      const g = gameRef.current;
      if (!g || phaseRef.current !== 'PLAYING' || g.ended) return;
      if (g.spinCooldown > 0) return;

      const p = g.player;
      p.spinTimer = SPIN_DURATION;
      p.spinDuration = SPIN_DURATION;
      p.invincibleTimer = Math.max(p.invincibleTimer, SPIN_DURATION + 0.1);
      g.spinCooldown = SPIN_COOLDOWN;

      gameAudio.playSpin();
      spawnCallout('SPIN!', p.x + 24, p.y - 32, '#0f172a', '#facc15');
      g.particles.push({
        x: p.x + p.width / 2,
        y: p.y + p.height / 2,
        vx: 0,
        vy: 0,
        size: 30,
        color: '#facc15',
        life: 0.32,
        maxLife: 0.32,
        shape: 'ring',
      });
    };

    useImperativeHandle(ref, () => ({
      triggerSpin: triggerInPlaceSpin,
    }));

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      if (phaseRef.current !== 'PLAYING') return;
      const g = gameRef.current;
      if (!g) return;

      const now = performance.now();
      const elapsed = now - g.lastTapAt;
      g.lastTapAt = now;

      if (elapsed > 0 && elapsed <= DOUBLE_TAP_WINDOW_MS) {
        triggerInPlaceSpin();
      } else {
        startWebPull();
      }
    };

    const handlePointerUp = () => {
      releaseWebPull();
    };

    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (phaseRef.current !== 'PLAYING') return;
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          if (!e.repeat) {
            startWebPull();
          }
        } else if (
          (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') &&
          !e.repeat
        ) {
          e.preventDefault();
          triggerInPlaceSpin();
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          releaseWebPull();
        }
      };

      const onBlur = () => releaseWebPull();

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onBlur);
      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
      };
    }, [level]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let animId = 0;
      let lastTime = performance.now();

      const resizeCanvas = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(300, rect.width);
        const h = Math.max(300, rect.height);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }

        const g = gameRef.current;
        if (g) {
          const aspect = w / h;
          const scale = aspect < 0.85 ? w / 540 : h / 640;
          g.logicalW = w / scale;
          g.logicalH = h / scale;
          g.groundY = g.logicalH - 94;
        }
      };

      const damagePlayer = (amount: number, reasonText = 'OUCH!') => {
        const g = gameRef.current;
        if (!g || g.ended) return;
        const p = g.player;
        if (p.invincibleTimer > 0) return;

        p.health = Math.max(0, p.health - amount);
        p.invincibleTimer = 1.5;
        p.holdingWeb = false;
        p.vy = -220;
        g.screenShake = 0.24;

        gameAudio.playHit();
        spawnCallout(`-${amount} HP`, p.x + 20, p.y - 26, '#ffffff', '#dc2626');
        spawnBurst(p.x + p.width / 2, p.y + p.height / 2, '#ef4444', 9, 'shard');

        if (p.health <= 0) {
          g.ended = true;
          spawnCallout(reasonText, p.x + 20, p.y - 52, '#fef08a', '#0f172a');
          callbacksRef.current.onGameOver(Math.round(g.score));
        }
      };

      const damageBoss = (calloutText = 'POW!') => {
        const g = gameRef.current;
        if (!g || g.ended || !g.boss.active || g.boss.defeated) return;

        g.boss.hp -= 1;
        g.boss.hitFlashTimer = 0.45;
        g.boss.isDashing = false;
        g.score += 450;
        g.screenShake = 0.34;
        g.player.invincibleTimer = Math.max(g.player.invincibleTimer, 0.65);

        const bossWorldX = g.cameraX + g.boss.x;
        gameAudio.playPow();
        spawnCallout(calloutText, bossWorldX, g.boss.y - 38, '#fef08a', '#e11d48');
        const hitColor =
          g.boss.bossId === 'venom'
            ? '#a855f7'
            : g.boss.bossId === 'doc_ock'
            ? '#facc15'
            : '#22c55e';
        spawnBurst(bossWorldX, g.boss.y, hitColor, 14, 'shard');
        spawnBurst(bossWorldX, g.boss.y, '#facc15', 2, 'ring');

        if (g.boss.hp <= 0) {
          g.boss.defeated = true;
          g.ended = true;
          g.score += 1000 + g.player.health * 15;
          gameAudio.playVictory();
          spawnCallout('VICTORY!', bossWorldX, g.boss.y - 54, '#0f172a', '#22c55e');

          setTimeout(() => {
            callbacksRef.current.onVictory(Math.round(g.score));
          }, 520);
        }
      };

      const step = (now: number) => {
        const dt = Math.min(0.035, (now - lastTime) / 1000);
        lastTime = now;

        resizeCanvas();
        const g = gameRef.current;
        if (!g) {
          animId = requestAnimationFrame(step);
          return;
        }

        const scaleX = canvas.width / Math.max(1, g.logicalW);
        const scaleY = canvas.height / Math.max(1, g.logicalH);

        if (phaseRef.current === 'PLAYING' && !g.ended) {
          g.time += dt;
          g.spinCooldown = Math.max(0, g.spinCooldown - dt);
          g.screenShake = Math.max(0, g.screenShake - dt * 1.4);

          const p = g.player;
          const prevBottom = p.y + p.height;

          if (p.spinTimer > 0) p.spinTimer = Math.max(0, p.spinTimer - dt);
          if (p.invincibleTimer > 0) p.invincibleTimer = Math.max(0, p.invincibleTimer - dt);

          // Hold Web: climbs smoothly into upper lane and swings forward without hopping
          if (p.holdingWeb) {
            p.swingPhase += dt * 4.0;
            const upperSwingLane = Math.max(58, g.groundY * 0.16) + Math.sin(p.swingPhase) * 24;
            const targetVy = (upperSwingLane - p.y) * 6.5;
            p.vy += (targetVy - p.vy) * Math.min(1, dt * 8.5);
            p.vy = Math.max(-440, Math.min(250, p.vy));

            const swingSpeed = level.baseSpeed * 1.22;
            p.vx += (swingSpeed - p.vx) * Math.min(1, dt * 4.5);
            p.grounded = false;
            p.swinging = true;

            if (!p.webAnchor || p.webAnchor.x - p.x < 40) {
              p.webAnchor = {
                x: p.x + 175,
                y: 16,
                life: 0.45,
                maxLife: 0.45,
              };
            } else {
              p.webAnchor.life = Math.max(0.2, p.webAnchor.life);
            }
          } else {
            p.vx += (level.baseSpeed - p.vx) * Math.min(1, dt * 3.5);
            p.vy += GRAVITY * dt;
            if (p.webAnchor) {
              p.webAnchor.life -= dt;
              if (p.webAnchor.life <= 0) p.webAnchor = null;
            }
          }

          p.x += p.vx * dt;
          p.y += p.vy * dt;

          if (p.y < 18) {
            p.y = 18;
            p.vy = Math.max(0, p.vy * 0.2);
          }

          let landedOnSurface = false;
          if (p.y + p.height >= g.groundY) {
            p.y = g.groundY - p.height;
            p.vy = 0;
            landedOnSurface = true;
          }

          if (landedOnSurface) {
            p.grounded = true;
            p.swinging = false;
            p.runCycle += dt * 13;
            p.tiltAngle += (0.06 - p.tiltAngle) * Math.min(1, dt * 12);
          } else {
            p.grounded = false;
            const targetTilt = p.holdingWeb
              ? -0.22 + Math.cos(p.swingPhase) * 0.14
              : Math.max(-0.42, Math.min(0.42, p.vy * 0.001));
            p.tiltAngle += (targetTilt - p.tiltAngle) * Math.min(1, dt * 10);
          }

          g.score += dt * 24;

          const anchorScreenX = Math.min(200, g.logicalW * 0.22);
          g.cameraX = p.x - anchorScreenX;

          // Infinite obstacle spawning until boss defeated or game over
          while (g.nextSegmentX < g.cameraX + g.logicalW + 950) {
            const seg = generateInfiniteObstacleSegment(
              g.nextSegmentX,
              g.segmentIndex,
              level.id
            );
            g.obstacles.push(...seg.obstacles);
            g.nextSegmentX = seg.nextX;
            g.segmentIndex += 1;
          }
          if (g.obstacles.length > 48) {
            g.obstacles = g.obstacles.filter((o) => o.x + o.width > g.cameraX - 240);
          }

          // Boss arrival
          if (!g.boss.active && p.x >= level.bossEntryDistance) {
            g.boss.active = true;
            g.boss.x = g.logicalW - 85;
            g.boss.y = Math.max(120, g.groundY * 0.38);
            g.boss.targetY = g.boss.y;
            g.boss.patrolDir = -1;
            gameAudio.playBossWarning();
            spawnCallout(`${level.bossName.toUpperCase()}!`, p.x + 170, g.groundY - 230, '#ffffff', '#7e22ce');
          }

          // Obstacle collisions (with generous 6px inward forgiveness)
          for (const obs of g.obstacles) {
            if (obs.destroyed) continue;
            let yOff = obs.yFromGround;
            if (obs.kind === 'laser_gate' && obs.oscillateAmp && obs.oscillateSpeed) {
              yOff += Math.sin(g.time * obs.oscillateSpeed + (obs.oscillatePhase || 0)) * obs.oscillateAmp;
              yOff = Math.max(0, yOff);
            }

            const ox = obs.x;
            const oy = g.groundY - yOff - obs.height;
            const overlapX = p.x + p.width > ox + 6 && p.x < ox + obs.width - 6;
            const overlapY = p.y + p.height > oy + 6 && p.y < oy + obs.height - 6;

            if (!overlapX || !overlapY) continue;

            if (obs.kind === 'fragile_crate') {
              if (p.spinTimer > 0) {
                obs.destroyed = true;
                g.score += 180;
                g.screenShake = 0.16;
                gameAudio.playPow();
                spawnCallout('POW!', ox + obs.width / 2, oy - 12, '#fef08a', '#e11d48');
                spawnBurst(ox + obs.width / 2, oy + obs.height / 2, '#d97706', 12, 'shard');
              } else if (prevBottom <= oy + 18 && p.vy >= 0) {
                p.y = oy - p.height;
                p.vy = 0;
                p.grounded = true;
                p.runCycle += dt * 13;
              } else {
                obs.destroyed = true;
                damagePlayer(OBSTACLE_DAMAGE, 'CRASH!');
              }
            } else if (obs.kind === 'laser_gate') {
              if (p.spinTimer > 0) {
                if (Math.floor(g.time * 10) % 4 === 0) {
                  spawnCallout('DODGE!', ox, oy - 14, '#0f172a', '#38bdf8');
                }
              } else {
                damagePlayer(OBSTACLE_DAMAGE, 'ZAP!');
              }
            } else {
              if (prevBottom <= oy + 18 && p.vy >= 0) {
                p.y = oy - p.height;
                p.vy = 0;
                p.grounded = true;
                p.swinging = false;
                p.runCycle += dt * 13;
              } else if (p.spinTimer > 0) {
                p.vy = -250;
                spawnCallout('PARKOUR!', p.x + 15, p.y - 16, '#ffffff', '#2563eb');
              } else {
                damagePlayer(OBSTACLE_DAMAGE, 'BUMP!');
              }
            }
          }

          // Boss AI: patrols left-to-right across the entire screen
          if (g.boss.active && !g.boss.defeated) {
            const boss = g.boss;
            boss.hoverPhase += dt * 3.0;
            boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
            boss.attackTimer -= dt;

            const minPatrolX = Math.max(85, g.logicalW * 0.16);
            const maxPatrolX = Math.max(minPatrolX + 120, g.logicalW * 0.84);
            const basePatrolSpeed =
              boss.bossId === 'venom' ? 168 : boss.bossId === 'doc_ock' ? 140 : 152;

            if (!boss.isDashing) {
              boss.x += boss.patrolDir * basePatrolSpeed * dt;
              if (boss.x <= minPatrolX) {
                boss.x = minPatrolX;
                boss.patrolDir = 1;
                boss.targetY = 95 + Math.random() * Math.max(90, g.groundY - 210);
              } else if (boss.x >= maxPatrolX) {
                boss.x = maxPatrolX;
                boss.patrolDir = -1;
                boss.targetY = 95 + Math.random() * Math.max(90, g.groundY - 210);
              }
              boss.y += (boss.targetY - boss.y) * Math.min(1, dt * 2.6);
            } else {
              boss.dashTimer -= dt;
              boss.x += boss.patrolDir * 290 * dt;
              if (boss.x <= minPatrolX || boss.x >= maxPatrolX || boss.dashTimer <= 0) {
                boss.isDashing = false;
                boss.patrolDir = boss.x <= minPatrolX ? 1 : -1;
                boss.targetY = 100 + Math.random() * Math.max(100, g.groundY - 220);
              }
            }

            if (boss.attackTimer <= 0) {
              boss.patternIndex += 1;
              const bossWorldX = g.cameraX + boss.x;
              const towardPlayerVx = p.x + p.width / 2 < bossWorldX ? -225 : 225;

              if (boss.patternIndex % 4 === 0) {
                boss.isDashing = true;
                boss.dashTimer = 1.05;
                boss.patrolDir = p.x + p.width / 2 < bossWorldX ? -1 : 1;
                boss.targetY = Math.max(90, Math.min(g.groundY - 60, p.y + 10));
                boss.attackTimer = 2.05;
                spawnCallout('INCOMING!', bossWorldX, boss.y - 36, '#fef08a', '#7e22ce');
              } else if (boss.bossId === 'green_goblin') {
                g.projectiles.push({
                  id: `gb-${g.time}`,
                  kind: boss.patternIndex % 2 === 0 ? 'pumpkin_bomb' : 'goblin_blast',
                  x: bossWorldX,
                  y: boss.y + 8,
                  vx: towardPlayerVx,
                  vy: boss.patternIndex % 2 === 0 ? -125 : (p.y - boss.y) * 0.32,
                  radius: 13,
                  rotation: 0,
                  active: true,
                });
                boss.attackTimer = 1.85;
              } else if (boss.bossId === 'doc_ock') {
                g.projectiles.push({
                  id: `do-${g.time}`,
                  kind: 'octo_orb',
                  x: bossWorldX,
                  y: boss.y,
                  vx: towardPlayerVx * 1.06,
                  vy: (p.y - boss.y) * 0.42,
                  radius: 12,
                  rotation: 0,
                  active: true,
                });
                boss.attackTimer = 1.72;
              } else {
                g.projectiles.push({
                  id: `vn-${g.time}`,
                  kind: 'venom_spike',
                  x: bossWorldX,
                  y: boss.y,
                  vx: towardPlayerVx * 1.15,
                  vy: (p.y - boss.y) * 0.5,
                  radius: 11,
                  rotation: towardPlayerVx < 0 ? 0 : Math.PI,
                  active: true,
                });
                boss.attackTimer = 1.58;
              }
            }

            // Player vs Boss collision
            const bossWorldX = g.cameraX + boss.x;
            const playerCx = p.x + p.width / 2;
            const playerCy = p.y + p.height / 2;
            const bossDist = Math.hypot(playerCx - bossWorldX, playerCy - boss.y);

            if (bossDist < 64 && boss.hitFlashTimer <= 0) {
              if (p.spinTimer > 0) {
                damageBoss('POW!');
              } else if (bossDist < 50) {
                damagePlayer(BOSS_CONTACT_DAMAGE, 'OUCH!');
              }
            }
          }

          // Projectiles
          for (const proj of g.projectiles) {
            if (!proj.active) continue;
            if (proj.kind === 'pumpkin_bomb') {
              proj.vy += 420 * dt;
              proj.rotation += dt * 7;
            }
            proj.x += proj.vx * dt;
            proj.y += proj.vy * dt;

            if (proj.y + proj.radius >= g.groundY) {
              proj.active = false;
              spawnBurst(proj.x, g.groundY - 6, '#f97316', 8, 'circle');
              continue;
            }

            const pCx = p.x + p.width / 2;
            const pCy = p.y + p.height / 2;
            const dist = Math.hypot(pCx - proj.x, pCy - proj.y);

            if (dist < proj.radius + 18) {
              if (p.spinTimer > 0) {
                if (proj.kind === 'pumpkin_bomb' && g.boss.active && !g.boss.defeated) {
                  const bossWorldX = g.cameraX + g.boss.x;
                  proj.vx = bossWorldX > proj.x ? 520 : -520;
                  proj.vy = (g.boss.y - proj.y) * 1.3 - 90;
                  g.score += 120;
                  gameAudio.playPow();
                  spawnCallout('DEFLECT!', proj.x, proj.y - 20, '#0f172a', '#facc15');
                } else {
                  proj.active = false;
                  g.score += 75;
                  gameAudio.playPow();
                  spawnCallout('POW!', proj.x, proj.y - 16, '#ffffff', '#2563eb');
                  spawnBurst(proj.x, proj.y, '#a855f7', 8, 'shard');
                }
              } else {
                proj.active = false;
                damagePlayer(PROJECTILE_DAMAGE, 'BOOM!');
              }
            }

            if (proj.active && Math.abs(proj.vx) > 450 && g.boss.active && !g.boss.defeated) {
              const bossWorldX = g.cameraX + g.boss.x;
              if (Math.hypot(proj.x - bossWorldX, proj.y - g.boss.y) < 52 && g.boss.hitFlashTimer <= 0) {
                proj.active = false;
                damageBoss('BOOM!');
              }
            }

            if (proj.x < g.cameraX - 120 || proj.x > g.cameraX + g.logicalW + 180) {
              proj.active = false;
            }
          }
          g.projectiles = g.projectiles.filter((pr) => pr.active);

          for (const pt of g.particles) {
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.life -= dt;
          }
          g.particles = g.particles.filter((pt) => pt.life > 0);

          for (const co of g.callouts) {
            co.y += co.vy * dt;
            co.life -= dt;
          }
          g.callouts = g.callouts.filter((co) => co.life > 0);

          if (now - g.lastHudSync > 75) {
            g.lastHudSync = now;
            callbacksRef.current.onHudUpdate({
              score: Math.round(g.score),
              health: p.health,
              maxHealth: p.maxHealth,
              progress: Math.min(1, p.x / level.bossEntryDistance),
              inBossFight: g.boss.active,
              bossName: g.boss.name,
              bossHp: Math.max(0, g.boss.hp),
              bossMaxHp: g.boss.maxHp,
              spinReady: g.spinCooldown <= 0,
              isSpinning: p.spinTimer > 0,
            });
          }
        }

        // Render
        ctx.save();
        ctx.scale(scaleX, scaleY);

        if (g.screenShake > 0) {
          const mag = g.screenShake * 14;
          ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
        }

        drawComicSkyline(ctx, g.logicalW, g.logicalH, g.groundY, g.cameraX, level);
        drawGroundTrack(ctx, g.logicalW, g.logicalH, g.groundY, g.cameraX);

        for (const obs of g.obstacles) {
          const sx = obs.x - g.cameraX;
          if (sx + obs.width < -60 || sx > g.logicalW + 60) continue;
          drawObstacle(ctx, obs, sx, g.groundY, g.time);
        }

        drawBoss(ctx, g.boss, g.logicalW, g.time);

        for (const proj of g.projectiles) {
          drawProjectile(ctx, proj, proj.x - g.cameraX, g.time);
        }

        const playerScreenX = g.player.x - g.cameraX;
        drawSpiderMan(ctx, g.player, playerScreenX, g.cameraX, g.time);

        drawParticles(ctx, g.particles, g.cameraX);
        for (const co of g.callouts) {
          drawComicCallout(ctx, co, g.cameraX);
        }

        ctx.restore();
        animId = requestAnimationFrame(step);
      };

      animId = requestAnimationFrame(step);
      return () => cancelAnimationFrame(animId);
    }, [level, runKey]);

    return (
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full h-full block touch-canvas cursor-pointer"
        aria-label="Game arena: tap or hold to web-swing, Shift or double tap to spin in place"
      />
    );
  }
);

GameCanvas.displayName = 'GameCanvas';
