import {
  BossState,
  ComicCallout,
  LevelConfig,
  Obstacle,
  Particle,
  PlayerState,
  Projectile,
} from './types';

/**
 * ============================================================================
 * SPRITE REPLACEMENT GUIDE
 * ============================================================================
 * All characters and obstacles use bold-inked chibi comic vector rendering.
 * To swap in final sprite sheets, look for `// [SPRITE HOOK]:` comments
 * and replace the vector block with `ctx.drawImage(...)`.
 * ============================================================================
 */

const INK = '#090d16';

export function drawComicSkyline(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  cameraX: number,
  level: LevelConfig
) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
  skyGrad.addColorStop(0, level.skyTop);
  skyGrad.addColorStop(1, level.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  const sunX = width * 0.78;
  const sunY = Math.max(85, groundY * 0.24);
  ctx.save();
  ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Far parallax skyline (0.18x)
  const farParallax = cameraX * 0.18;
  const farPattern = [
    { w: 72, h: 220, spire: true },
    { w: 58, h: 150, spire: false },
    { w: 90, h: 260, spire: false },
    { w: 64, h: 185, spire: true },
    { w: 84, h: 205, spire: false },
  ];
  const farSpan = 380;
  const startFar = Math.floor(farParallax / farSpan) - 1;
  const endFar = startFar + Math.ceil(width / farSpan) + 3;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  for (let i = startFar; i <= endFar; i++) {
    let cursorX = i * farSpan - farParallax;
    for (const b of farPattern) {
      const bx = cursorX;
      const by = groundY - b.h;
      ctx.fillRect(bx, by, b.w, b.h);
      if (b.spire) {
        ctx.fillRect(bx + b.w * 0.42, by - 36, b.w * 0.16, 36);
        ctx.fillRect(bx + b.w * 0.48, by - 64, 4, 28);
      }
      cursorX += b.w + 8;
    }
  }

  // Midground parallax buildings (0.42x)
  const midParallax = cameraX * 0.42;
  const midBuildings = [
    { w: 96, h: 175, color: '#1e293b', waterTower: true },
    { w: 112, h: 135, color: '#334155', waterTower: false },
    { w: 88, h: 210, color: '#1e293b', waterTower: false },
    { w: 120, h: 155, color: '#273549', waterTower: true },
  ];
  const midSpan = 450;
  const startMid = Math.floor(midParallax / midSpan) - 1;
  const endMid = startMid + Math.ceil(width / midSpan) + 3;

  for (let i = startMid; i <= endMid; i++) {
    let cursorX = i * midSpan - midParallax;
    for (const mb of midBuildings) {
      const bx = cursorX;
      const by = groundY - mb.h;
      ctx.fillStyle = mb.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.fillRect(bx, by, mb.w, mb.h);
      ctx.strokeRect(bx, by, mb.w, mb.h);

      ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
      for (let wy = by + 16; wy < groundY - 22; wy += 24) {
        for (let wx = bx + 14; wx < bx + mb.w - 18; wx += 22) {
          if ((wx + wy + i) % 5 !== 0) {
            ctx.fillRect(wx, wy, 10, 12);
          }
        }
      }

      if (mb.waterTower) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + 24, by);
        ctx.lineTo(bx + 28, by - 14);
        ctx.moveTo(bx + 44, by);
        ctx.lineTo(bx + 40, by - 14);
        ctx.stroke();

        ctx.fillStyle = '#78350f';
        ctx.fillRect(bx + 22, by - 34, 24, 20);
        ctx.strokeRect(bx + 22, by - 34, 24, 20);
      }

      cursorX += mb.w + 10;
    }
  }
}

export function drawGroundTrack(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  groundY: number,
  cameraX: number
) {
  const floorHeight = height - groundY;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, groundY, width, floorHeight);

  ctx.fillStyle = '#475569';
  ctx.fillRect(0, groundY, width, 16);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(width, groundY);
  ctx.stroke();

  const tileW = 90;
  const offset = -(cameraX % tileW);
  ctx.fillStyle = '#334155';
  for (let x = offset - tileW; x < width + tileW; x += tileW) {
    ctx.fillRect(x, groundY + 16, 4, floorHeight - 16);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x + 18, groundY + 4, 34, 6);
    ctx.fillStyle = '#334155';
  }
}

export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  screenX: number,
  groundY: number,
  time: number
) {
  if (obs.destroyed) return;

  let yOffset = obs.yFromGround;
  if (obs.kind === 'laser_gate' && obs.oscillateAmp && obs.oscillateSpeed) {
    yOffset += Math.sin(time * obs.oscillateSpeed + (obs.oscillatePhase || 0)) * obs.oscillateAmp;
    yOffset = Math.max(0, yOffset);
  }

  const topY = groundY - yOffset - obs.height;

  ctx.save();
  // [SPRITE HOOK]: Replace obstacles with final sprites via ctx.drawImage(...)
  if (obs.kind === 'building_wall' || obs.kind === 'rooftop_ledge') {
    ctx.fillStyle = obs.kind === 'rooftop_ledge' ? '#334155' : '#991b1b';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(screenX, topY, obs.width, obs.height);
    ctx.strokeRect(screenX, topY, obs.width, obs.height);

    ctx.fillStyle = obs.kind === 'rooftop_ledge' ? '#64748b' : '#cbd5e1';
    ctx.fillRect(screenX - 3, topY, obs.width + 6, 12);
    ctx.strokeRect(screenX - 3, topY, obs.width + 6, 12);

    if (obs.kind === 'building_wall' && obs.height >= 70) {
      ctx.fillStyle = '#fef08a';
      for (let wy = topY + 24; wy < topY + obs.height - 20; wy += 32) {
        for (let wx = screenX + 14; wx < screenX + obs.width - 18; wx += 28) {
          ctx.fillRect(wx, wy, 14, 18);
          ctx.strokeRect(wx, wy, 14, 18);
        }
      }
    }
  } else if (obs.kind === 'chimney') {
    ctx.fillStyle = '#b45309';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(screenX, topY, obs.width, obs.height);
    ctx.strokeRect(screenX, topY, obs.width, obs.height);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(screenX - 4, topY, obs.width + 8, 12);
    ctx.strokeRect(screenX - 4, topY, obs.width + 8, 12);
  } else if (obs.kind === 'fragile_crate') {
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillRect(screenX, topY, obs.width, obs.height);
    ctx.strokeRect(screenX, topY, obs.width, obs.height);

    ctx.beginPath();
    ctx.moveTo(screenX + 6, topY + 6);
    ctx.lineTo(screenX + obs.width - 6, topY + obs.height - 6);
    ctx.moveTo(screenX + obs.width - 6, topY + 6);
    ctx.lineTo(screenX + 6, topY + obs.height - 6);
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.fillRect(screenX + 8, topY + obs.height * 0.38, obs.width - 16, 14);
    ctx.strokeRect(screenX + 8, topY + obs.height * 0.38, obs.width - 16, 14);
  } else if (obs.kind === 'laser_gate') {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillRect(screenX - 4, topY, obs.width + 8, 13);
    ctx.strokeRect(screenX - 4, topY, obs.width + 8, 13);
    ctx.fillRect(screenX - 4, topY + obs.height - 13, obs.width + 8, 13);
    ctx.strokeRect(screenX - 4, topY + obs.height - 13, obs.width + 8, 13);

    const pulse = 0.7 + 0.3 * Math.sin(time * 16);
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.fillRect(screenX + 4, topY + 13, obs.width - 8, obs.height - 26);
    ctx.fillStyle = '#fecaca';
    ctx.fillRect(screenX + obs.width * 0.4, topY + 13, obs.width * 0.2, obs.height - 26);
  }
  ctx.restore();
}

/**
 * Draws Spider-Man in the exact chibi comic style (preserved as requested).
 */
export function drawSpiderMan(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  screenX: number,
  cameraX: number,
  time: number
) {
  const cx = screenX + player.width / 2;
  const cy = player.y + player.height / 2;

  // White web line attached to overhead anchor
  if (player.webAnchor && player.webAnchor.life > 0) {
    const anchorScreenX = player.webAnchor.x - cameraX;
    const anchorY = player.webAnchor.y;
    const handX = cx + 12;
    const handY = cy - 8;

    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(anchorScreenX, anchorY);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(anchorScreenX, anchorY);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(anchorScreenX, anchorY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (player.invincibleTimer > 0 && player.spinTimer <= 0 && Math.floor(time * 22) % 2 === 0) {
    return;
  }

  ctx.save();
  ctx.translate(cx, cy);

  const isSpinning = player.spinTimer > 0;
  if (isSpinning) {
    const spinProgress = 1 - player.spinTimer / player.spinDuration;
    const angle = spinProgress * Math.PI * 4;

    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 36, angle, angle + Math.PI * 1.65);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 30, -angle, -angle + Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();

    ctx.rotate(angle);
  } else {
    ctx.rotate(player.tiltAngle);
  }

  // [SPRITE HOOK]: Replace with final Spider-Man sprite
  const legSwing = player.grounded ? Math.sin(player.runCycle) * 7 : player.holdingWeb ? 5 : -4;
  const armSwing = player.grounded ? Math.cos(player.runCycle) * 6 : -8;

  const drawLeg = (xOff: number, swing: number) => {
    ctx.save();
    ctx.translate(xOff, 11);
    ctx.rotate(swing * 0.06);
    ctx.fillStyle = '#1d4ed8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-4.5, 0, 9, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(-4.5, 8, 9.5, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-4, 12);
    ctx.lineTo(4.5, 12);
    ctx.stroke();
    ctx.restore();
  };

  drawLeg(-5, -legSwing);
  drawLeg(5, legSwing);

  ctx.save();
  ctx.translate(-9, 0);
  ctx.rotate((-armSwing - 4) * 0.05);
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-3.5, 0, 7, 10, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(-3.5, 8, 7, 6, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-10.5, -4, 21, 18, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(-6.5, -4, 13, 14, 3);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-6, 1);
  ctx.lineTo(6, 1);
  ctx.moveTo(-6, 5.5);
  ctx.lineTo(6, 5.5);
  ctx.moveTo(0, -4);
  ctx.lineTo(0, 10);
  ctx.stroke();

  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(0, 2.5, 2.4, 3.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-2, 1);
  ctx.lineTo(-4.5, -1);
  ctx.moveTo(-2, 3);
  ctx.lineTo(-4.5, 4.5);
  ctx.moveTo(2, 1);
  ctx.lineTo(4.5, -1);
  ctx.moveTo(2, 3);
  ctx.lineTo(4.5, 4.5);
  ctx.stroke();

  ctx.save();
  ctx.translate(9, -1);
  ctx.rotate(player.webAnchor || player.holdingWeb ? -1.85 : armSwing * 0.05);
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-3.5, 0, 7, 10, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.roundRect(-3.5, 8, 7, 6.5, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const headY = -16;
  const headR = 15.5;
  ctx.fillStyle = '#ef233c';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(1, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const bridgeX = 2.5;
  const bridgeY = headY + 0.5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  const spokes = [-2.4, -1.7, -1.05, -0.35, 0.35, 1.05, 1.7, 2.4];
  for (const ang of spokes) {
    ctx.moveTo(bridgeX, bridgeY);
    ctx.lineTo(bridgeX + Math.cos(ang) * (headR - 2), bridgeY + Math.sin(ang) * (headR - 2));
  }
  ctx.arc(1, headY, headR * 0.52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.moveTo(bridgeX - 1, bridgeY);
  ctx.quadraticCurveTo(bridgeX - 9, bridgeY - 12, bridgeX - 13.5, bridgeY - 3);
  ctx.quadraticCurveTo(bridgeX - 12, bridgeY + 7, bridgeX - 1, bridgeY + 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(bridgeX - 2.5, bridgeY - 0.5);
  ctx.quadraticCurveTo(bridgeX - 8.5, bridgeY - 9, bridgeX - 11.5, bridgeY - 2.5);
  ctx.quadraticCurveTo(bridgeX - 10, bridgeY + 4.5, bridgeX - 2.5, bridgeY + 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.moveTo(bridgeX + 1, bridgeY);
  ctx.quadraticCurveTo(bridgeX + 9.5, bridgeY - 12.5, bridgeX + 13.5, bridgeY - 2.5);
  ctx.quadraticCurveTo(bridgeX + 12, bridgeY + 7.5, bridgeX + 1, bridgeY + 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(bridgeX + 2.5, bridgeY - 0.5);
  ctx.quadraticCurveTo(bridgeX + 8.8, bridgeY - 9.2, bridgeX + 11.5, bridgeY - 2.2);
  ctx.quadraticCurveTo(bridgeX + 10, bridgeY + 4.8, bridgeX + 2.5, bridgeY + 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Green Goblin matching the attached reference:
 * pointed green goblin helmet with tall pointed ears, fierce angled yellow eyes,
 * fang-filled mouth, crouching segmented PURPLE suit (as requested!), and sleek silver Goblin Glider with cyan headlights.
 */
export function drawGreenGoblin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hitFlash: boolean,
  time: number,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // [SPRITE HOOK]: Replace with final Green Goblin sprite

  // Subtle glider thruster glow
  const flameLen = 10 + Math.sin(time * 28) * 4;
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(28, 22);
  ctx.lineTo(28 + flameLen, 19);
  ctx.lineTo(28 + flameLen * 0.7, 26);
  ctx.closePath();
  ctx.fill();

  // Sleek silver/grey Goblin Glider (bat-wing shape from reference)
  ctx.fillStyle = hitFlash ? '#ffffff' : '#64748b';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-36, 26);
  ctx.lineTo(-14, 16);
  ctx.lineTo(0, 21);
  ctx.lineTo(14, 16);
  ctx.lineTo(36, 26);
  ctx.lineTo(22, 30);
  ctx.lineTo(-22, 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glider center nose + glowing cyan eyes/lights
  ctx.fillStyle = hitFlash ? '#ffffff' : '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(-8, 17);
  ctx.lineTo(8, 17);
  ctx.lineTo(4, 29);
  ctx.lineTo(-4, 29);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(-4.2, 21.5, 2, 0, Math.PI * 2);
  ctx.arc(4.2, 21.5, 2, 0, Math.PI * 2);
  ctx.fill();

  // Crouching segmented PURPLE legs & armor suit (per user request!)
  const suitPurple = hitFlash ? '#ffffff' : '#7e22ce';
  const suitPurpleDark = hitFlash ? '#ffffff' : '#581c87';
  const goblinGreen = hitFlash ? '#ffffff' : '#4d9f2a';

  // Crouching purple legs
  ctx.fillStyle = suitPurple;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-22, 8, 16, 12, 5);
  ctx.roundRect(6, 8, 16, 12, 5);
  ctx.fill();
  ctx.stroke();

  // Crouching purple segmented arms + green gloved fists
  ctx.fillStyle = suitPurple;
  ctx.beginPath();
  ctx.roundRect(-24, -4, 13, 12, 4);
  ctx.roundRect(11, -4, 13, 12, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = goblinGreen;
  ctx.beginPath();
  ctx.arc(-23, 7, 5.2, 0, Math.PI * 2);
  ctx.arc(23, 7, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Purple torso armor with horizontal armor ribs
  ctx.fillStyle = suitPurple;
  ctx.beginPath();
  ctx.roundRect(-13, -7, 26, 20, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = suitPurpleDark;
  ctx.fillRect(-7, -2, 14, 12);
  ctx.strokeRect(-7, -2, 14, 12);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-7, 2);
  ctx.lineTo(7, 2);
  ctx.moveTo(-7, 6);
  ctx.lineTo(7, 6);
  ctx.stroke();

  // Pointed tall goblin ears on sides of head
  ctx.fillStyle = goblinGreen;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-14, -21);
  ctx.lineTo(-22, -33);
  ctx.lineTo(-12, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(14, -21);
  ctx.lineTo(22, -33);
  ctx.lineTo(12, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pointed-crest green goblin head/helmet (matching reference geometry)
  ctx.fillStyle = goblinGreen;
  ctx.beginPath();
  ctx.moveTo(0, -42);
  ctx.quadraticCurveTo(17, -30, 15, -16);
  ctx.lineTo(9, -6);
  ctx.lineTo(-9, -6);
  ctx.lineTo(-15, -16);
  ctx.quadraticCurveTo(-17, -30, 0, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Armor/mask ridge lines on forehead
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, -42);
  ctx.lineTo(0, -24);
  ctx.moveTo(-12, -29);
  ctx.lineTo(0, -25);
  ctx.lineTo(12, -29);
  ctx.stroke();

  // Large fierce angled yellow eyes
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(-13, -23);
  ctx.lineTo(-2, -18);
  ctx.lineTo(-5, -13);
  ctx.lineTo(-13, -16);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(13, -23);
  ctx.lineTo(2, -18);
  ctx.lineTo(5, -13);
  ctx.lineTo(13, -16);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.ellipse(-7.8, -18, 4.3, 3.2, 0.3, 0, Math.PI * 2);
  ctx.ellipse(7.8, -18, 4.3, 3.2, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Fang-filled open goblin snarl
  ctx.fillStyle = INK;
  ctx.fillRect(-6, -13, 12, 6);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-5, -13);
  ctx.lineTo(-3.5, -10);
  ctx.lineTo(-2, -13);
  ctx.moveTo(2, -13);
  ctx.lineTo(3.5, -10);
  ctx.lineTo(5, -13);
  ctx.moveTo(-4, -7);
  ctx.lineTo(-2.5, -10);
  ctx.lineTo(-1, -7);
  ctx.moveTo(1, -7);
  ctx.lineTo(2.5, -10);
  ctx.lineTo(4, -7);
  ctx.fill();

  ctx.restore();
}

/**
 * Doctor Octopus matching the attached Funko-chibi reference:
 * wide rounded-square head, brown bowl-cut hair, wide solid black visor sunglasses,
 * green suit with yellow chest harness/gloves/belt/boots, and 4 segmented grey metallic tentacles.
 */
export function drawDocOck(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hitFlash: boolean,
  time: number,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // [SPRITE HOOK]: Replace with final Doctor Octopus sprite

  // 4 segmented grey metallic tentacles
  const tentacles = [
    { bx: -11, by: 2, tx: -36, ty: -14, phase: 0 },
    { bx: -10, by: 12, tx: -38, ty: 24, phase: 1.5 },
    { bx: 11, by: 2, tx: 36, ty: -14, phase: 0.8 },
    { bx: 10, by: 12, tx: 38, ty: 24, phase: 2.3 },
  ];

  for (const t of tentacles) {
    const waveX = Math.sin(time * 4.2 + t.phase) * 5;
    const waveY = Math.cos(time * 3.8 + t.phase) * 6;
    const endX = t.tx + waveX;
    const endY = t.ty + waveY;

    ctx.strokeStyle = INK;
    ctx.lineWidth = 9.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(t.bx, t.by);
    ctx.quadraticCurveTo(t.tx * 0.72, t.by + 10 + waveY, endX, endY);
    ctx.stroke();

    ctx.strokeStyle = hitFlash ? '#ffffff' : '#9ca3af';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(t.bx, t.by);
    ctx.quadraticCurveTo(t.tx * 0.72, t.by + 10 + waveY, endX, endY);
    ctx.stroke();

    // Mechanical pincer claw
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX + (t.tx < 0 ? -5 : 5), endY - 5);
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX + (t.tx < 0 ? -5 : 5), endY + 4);
    ctx.stroke();
  }

  // Green legs + yellow boots
  const suitGreen = hitFlash ? '#ffffff' : '#16a34a';
  const armorYellow = hitFlash ? '#ffffff' : '#facc15';

  ctx.fillStyle = suitGreen;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-11, 12, 9, 10, 3);
  ctx.roundRect(2, 12, 9, 10, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = armorYellow;
  ctx.beginPath();
  ctx.roundRect(-12, 19, 10, 7, 2.5);
  ctx.roundRect(2, 19, 10, 7, 2.5);
  ctx.fill();
  ctx.stroke();

  // Green bodysuit torso + yellow chest armor + yellow belt
  ctx.fillStyle = suitGreen;
  ctx.beginPath();
  ctx.roundRect(-13, -3, 26, 17, 5);
  ctx.fill();
  ctx.stroke();

  // Yellow shoulder/chest armor plate
  ctx.fillStyle = armorYellow;
  ctx.beginPath();
  ctx.roundRect(-13, -4, 26, 8, 4);
  ctx.fill();
  ctx.stroke();

  // Yellow belt
  ctx.fillRect(-12, 8, 24, 4);
  ctx.strokeRect(-12, 8, 24, 4);

  // Arms + yellow gloves
  ctx.fillStyle = suitGreen;
  ctx.beginPath();
  ctx.roundRect(-19, -2, 7, 10, 3);
  ctx.roundRect(12, -2, 7, 10, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = armorYellow;
  ctx.beginPath();
  ctx.arc(-16, 8, 4.5, 0, Math.PI * 2);
  ctx.arc(16, 8, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wide Funko-style rounded-square head
  ctx.fillStyle = hitFlash ? '#ffffff' : '#f3cbb0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-19, -34, 38, 29, 11);
  ctx.fill();
  ctx.stroke();

  // Brown bowl-cut hair across the top
  ctx.fillStyle = hitFlash ? '#ffffff' : '#6b4f2a';
  ctx.beginPath();
  ctx.roundRect(-19.5, -36, 39, 12, [11, 11, 2, 2]);
  ctx.fill();
  ctx.stroke();

  // Wide solid black visor sunglasses (signature from reference)
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.moveTo(-18, -24);
  ctx.lineTo(18, -24);
  ctx.lineTo(16, -14);
  ctx.lineTo(5, -14);
  ctx.lineTo(0, -17.5);
  ctx.lineTo(-5, -14);
  ctx.lineTo(-16, -14);
  ctx.closePath();
  ctx.fill();

  // Subtle visor reflection highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-14, -21);
  ctx.lineTo(-5, -21);
  ctx.stroke();

  ctx.restore();
}

/**
 * Venom matching the attached chibi reference:
 * huge black rounded head, enormous jagged curved white symbiote eyes,
 * wide toothy grin across the entire lower face with red mouth interior,
 * and black body with bold white spider chest emblem.
 */
export function drawVenom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  hitFlash: boolean,
  time: number,
  scale = 1
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // [SPRITE HOOK]: Replace with final Venom sprite
  const bodyBlack = hitFlash ? '#ffffff' : '#111827';

  // Symbiote legs & muscular stance
  ctx.fillStyle = bodyBlack;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-13, 10, 10, 14, 4);
  ctx.roundRect(3, 10, 10, 14, 4);
  ctx.fill();
  ctx.stroke();

  // Clawed arms
  const armBob = Math.sin(time * 5) * 2;
  ctx.beginPath();
  ctx.roundRect(-22, -2 + armBob, 10, 11, 4);
  ctx.roundRect(12, -2 - armBob, 10, 11, 4);
  ctx.fill();
  ctx.stroke();

  // White claws on hands
  ctx.fillStyle = '#ffffff';
  for (let c = 0; c < 3; c++) {
    ctx.beginPath();
    ctx.arc(-21 + c * 2.5, 9 + armBob, 1.4, 0, Math.PI * 2);
    ctx.arc(21 - c * 2.5, 9 - armBob, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torso
  ctx.fillStyle = bodyBlack;
  ctx.beginPath();
  ctx.roundRect(-14, -4, 28, 18, 6);
  ctx.fill();
  ctx.stroke();

  // Bold white spider emblem on Venom's chest (matching reference)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.lineTo(3.5, 4);
  ctx.lineTo(0, 11);
  ctx.lineTo(-3.5, 4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-2, 1);
  ctx.lineTo(-9, -2);
  ctx.lineTo(-10, 6);
  ctx.moveTo(-2, 3);
  ctx.lineTo(-8, 3);
  ctx.lineTo(-8, 9);
  ctx.moveTo(2, 1);
  ctx.lineTo(9, -2);
  ctx.lineTo(10, 6);
  ctx.moveTo(2, 3);
  ctx.lineTo(8, 3);
  ctx.lineTo(8, 9);
  ctx.stroke();

  // Huge round black chibi head
  ctx.fillStyle = bodyBlack;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, -19, 18.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Enormous jagged curved white eyes (from reference)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-2, -18);
  ctx.lineTo(-4.5, -24);
  ctx.lineTo(-7.5, -20);
  ctx.lineTo(-12.5, -31);
  ctx.quadraticCurveTo(-18, -23, -13, -15);
  ctx.quadraticCurveTo(-8, -13, -2, -18);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(2, -18);
  ctx.lineTo(4.5, -24);
  ctx.lineTo(7.5, -20);
  ctx.lineTo(12.5, -31);
  ctx.quadraticCurveTo(18, -23, 13, -15);
  ctx.quadraticCurveTo(8, -13, 2, -18);
  ctx.closePath();
  ctx.fill();

  // Wide curved jagged toothy grin across lower head
  ctx.fillStyle = '#7f1d1d';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-14.5, -13.5);
  ctx.quadraticCurveTo(0, -10, 14.5, -13.5);
  ctx.quadraticCurveTo(10, -3.5, 0, -3.5);
  ctx.quadraticCurveTo(-10, -3.5, -14.5, -13.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Interlocking sharp white fangs
  ctx.fillStyle = '#ffffff';
  for (let tx = -11; tx <= 11; tx += 3.6) {
    // Upper teeth
    ctx.beginPath();
    ctx.moveTo(tx - 1.6, -12.8);
    ctx.lineTo(tx, -8.5);
    ctx.lineTo(tx + 1.6, -12.8);
    ctx.closePath();
    ctx.fill();

    // Lower teeth
    ctx.beginPath();
    ctx.moveTo(tx - 1.6, -5);
    ctx.lineTo(tx, -9.2);
    ctx.lineTo(tx + 1.6, -5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function drawBoss(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  canvasWidth: number,
  time: number
) {
  if (!boss.active || boss.defeated) return;
  const screenX = boss.x;
  const screenY = boss.y + Math.sin(boss.hoverPhase) * 9;

  if (boss.isDashing) {
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(0, screenY);
    ctx.lineTo(canvasWidth, screenY);
    ctx.stroke();
    ctx.restore();
  }

  const flash = boss.hitFlashTimer > 0;
  if (boss.bossId === 'doc_ock') {
    drawDocOck(ctx, screenX, screenY, flash, time, 1.32);
  } else if (boss.bossId === 'venom') {
    drawVenom(ctx, screenX, screenY, flash, time, 1.34);
  } else {
    drawGreenGoblin(ctx, screenX, screenY, flash, time, 1.32);
  }
}

export function drawProjectile(
  ctx: CanvasRenderingContext2D,
  proj: Projectile,
  screenX: number,
  time: number
) {
  if (!proj.active) return;
  ctx.save();
  ctx.translate(screenX, proj.y);
  ctx.rotate(proj.rotation);

  if (proj.kind === 'pumpkin_bomb') {
    ctx.fillStyle = '#f97316';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-3, -proj.radius - 4, 6, 5);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-4, -2, 2.5, 0, Math.PI * 2);
    ctx.arc(4, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (proj.kind === 'octo_orb') {
    const pulse = 1 + 0.14 * Math.sin(time * 22);
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (proj.kind === 'venom_spike') {
    ctx.fillStyle = '#1e1b4b';
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-proj.radius * 1.5, 0);
    ctx.lineTo(proj.radius * 1.2, -proj.radius * 0.75);
    ctx.lineTo(proj.radius * 0.6, 0);
    ctx.lineTo(proj.radius * 1.2, proj.radius * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const glow = 1 + 0.15 * Math.sin(time * 24);
    ctx.fillStyle = '#a855f7';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, proj.radius * 1.5 * glow, proj.radius * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.ellipse(0, 0, proj.radius * 0.8, proj.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  cameraX: number
) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    const sx = p.x - cameraX;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.shape === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, p.y, p.size * (1.8 - alpha * 0.8), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shape === 'shard') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.translate(sx, p.y);
      ctx.rotate(p.life * 8);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.strokeRect(-p.size / 2, -p.size / 2, p.size, p.size);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawComicCallout(
  ctx: CanvasRenderingContext2D,
  c: ComicCallout,
  cameraX: number
) {
  const alpha = Math.min(1, (c.life / c.maxLife) * 1.4);
  const sx = c.x - cameraX;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(sx, c.y);
  ctx.rotate(c.angle);
  ctx.scale(c.scale, c.scale);

  const spikes = 10;
  const outerR = 36;
  const innerR = 23;
  ctx.fillStyle = c.bgColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / spikes;
    const px = Math.cos(a) * r * 1.35;
    const py = Math.sin(a) * r * 0.78;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 20px "Antonio", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.strokeText(c.text, 0, 1);
  ctx.fillStyle = c.color;
  ctx.fillText(c.text, 0, 1);

  ctx.restore();
}
