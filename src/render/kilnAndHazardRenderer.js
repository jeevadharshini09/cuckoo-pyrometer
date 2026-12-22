import { GAME_CONFIG, PALETTE } from '../config.js';

/**
 * Renders kiln zone thermal gauges, fragile core meters, moving unsynchronized
 * cuckoo weights on chains, and the clockmaker striker player sprite.
 */
export function renderKilnsAndHazards(ctx, state, inputState = null) {
  renderKilnZones(ctx, state);
  renderCuckooWeights(ctx, state);
  renderPlayerStriker(ctx, state, inputState);
}

function renderKilnZones(ctx, state) {
  const tolerance = state.levelMeta?.tolerance ?? GAME_CONFIG.regulatedTolerance;

  for (const kiln of state.kilns) {
    ctx.save();
    ctx.translate(kiln.x, kiln.y);

    const w = 166;
    const h = 84;
    ctx.fillStyle = PALETTE.kilnFrame;
    ctx.strokeStyle = kiln.melting
      ? PALETTE.kilnMelt
      : kiln.regulated
        ? PALETTE.kilnRegulated
        : PALETTE.brassMid;
    ctx.lineWidth = kiln.melting || kiln.regulated ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 8);
    ctx.fill();
    ctx.stroke();

    // Kiln title
    ctx.fillStyle = PALETTE.textLight;
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(kiln.label, 0, -24);

    // Temperature bar + regulated target window
    const barW = 138;
    const barH = 13;
    const barX = -barW / 2;
    const barY = -14;

    ctx.fillStyle = PALETTE.kilnTrack;
    ctx.fillRect(barX, barY, barW, barH);

    // Melt danger zones at extremes
    const lowMeltW = (GAME_CONFIG.meltThresholdLow / 100) * barW;
    const highMeltX = (GAME_CONFIG.meltThresholdHigh / 100) * barW;
    ctx.fillStyle = 'rgba(232, 79, 69, 0.24)';
    ctx.fillRect(barX, barY, lowMeltW, barH);
    ctx.fillRect(barX + highMeltX, barY, barW - highMeltX, barH);

    // Safe regulated band
    const minSafe = Math.max(0, kiln.targetTemp - tolerance) / 100;
    const maxSafe = Math.min(100, kiln.targetTemp + tolerance) / 100;
    ctx.fillStyle = 'rgba(79, 209, 139, 0.3)';
    ctx.fillRect(
      barX + minSafe * barW,
      barY - 2,
      (maxSafe - minSafe) * barW,
      barH + 4,
    );

    // Live kiln temperature fill
    const tempRatio = Math.max(0, Math.min(1, kiln.temp / 100));
    ctx.fillStyle = kiln.melting
      ? PALETTE.kilnMelt
      : kiln.regulated
        ? PALETTE.kilnRegulated
        : PALETTE.kilnWarn;
    ctx.fillRect(barX, barY, tempRatio * barW, barH);

    // Target marker tick
    const targetX = barX + (kiln.targetTemp / 100) * barW;
    ctx.strokeStyle = PALETTE.textLight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(targetX, barY - 3);
    ctx.lineTo(targetX, barY + barH + 3);
    ctx.stroke();

    // Temp readout
    ctx.fillStyle = kiln.melting
      ? PALETTE.kilnMelt
      : kiln.regulated
        ? PALETTE.kilnRegulated
        : PALETTE.textMuted;
    ctx.font = '11px "Segoe UI", sans-serif';
    const tempLabel = kiln.melting
      ? `MELT RISK (${Math.round(kiln.temp)}°)`
      : kiln.regulated
        ? `REGULATED (${Math.round(kiln.temp)}°)`
        : `TEMP: ${Math.round(kiln.temp)}° / ${kiln.targetTemp}°`;
    ctx.fillText(tempLabel, 0, 14);

    // Fragile Core integrity bar
    const coreW = 138;
    const coreH = 8;
    const coreX = -coreW / 2;
    const coreY = 22;
    const coreRatio = Math.max(0, Math.min(1, kiln.coreIntegrity / 100));

    ctx.fillStyle = PALETTE.kilnTrack;
    ctx.fillRect(coreX, coreY, coreW, coreH);
    ctx.fillStyle =
      coreRatio <= 0.35 ? PALETTE.coreCritical : PALETTE.coreHealthy;
    ctx.fillRect(coreX, coreY, coreW * coreRatio, coreH);
    ctx.strokeStyle = '#4f3a2a';
    ctx.lineWidth = 1;
    ctx.strokeRect(coreX, coreY, coreW, coreH);

    ctx.fillStyle = coreRatio <= 0.35 ? PALETTE.coreCritical : PALETTE.textMuted;
    ctx.font = '10px "Segoe UI", sans-serif';
    ctx.fillText(`FRAGILE CORE: ${Math.round(kiln.coreIntegrity)}%`, 0, 38);

    ctx.restore();
  }
}

function renderCuckooWeights(ctx, state) {
  if (!state.cuckooWeights || state.cuckooWeights.length === 0) {
    return;
  }

  for (const weight of state.cuckooWeights) {
    const r = weight.radius ?? 19;
    ctx.save();

    // Suspension chain from attic ceiling beam to cuckoo weight
    ctx.beginPath();
    ctx.moveTo(weight.x, 184);
    ctx.lineTo(weight.x, weight.y - r + 4);
    ctx.strokeStyle = PALETTE.chainSteel;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(weight.x, weight.y);

    // Outer hazard ring
    ctx.beginPath();
    ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(232, 91, 72, 0.16)';
    ctx.fill();
    ctx.strokeStyle = PALETTE.weightDanger;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Carved brass pinecone weight silhouette
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.95, -4, r * 0.58, r * 0.72);
    ctx.lineTo(0, r + 3);
    ctx.lineTo(-r * 0.58, r * 0.72);
    ctx.quadraticCurveTo(-r * 0.95, -4, 0, -r);
    ctx.closePath();
    ctx.fillStyle = PALETTE.weightBrass;
    ctx.fill();
    ctx.strokeStyle = PALETTE.weightShadow;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cross-hatch pinecone ridges
    ctx.strokeStyle = 'rgba(69, 43, 20, 0.65)';
    ctx.lineWidth = 1.2;
    for (let row = -8; row <= 8; row += 8) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, row);
      ctx.lineTo(r * 0.45, row);
      ctx.stroke();
    }

    // Brass eyelet at top
    ctx.beginPath();
    ctx.arc(0, -r + 1, 4, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.fill();

    ctx.restore();
  }
}

function renderPlayerStriker(ctx, state, inputState) {
  const { player } = state;

  if (inputState?.moveTarget) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(inputState.moveTarget.x, inputState.moveTarget.y, 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(238, 195, 115, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 14) % 2 === 0) {
    return;
  }

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.facingAngle);

  // Striker carriage body
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.playerBody;
  ctx.fill();
  ctx.strokeStyle = player.stunTimer > 0 ? PALETTE.kilnMelt : PALETTE.playerTrim;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Chime mallet pointer
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(player.radius + 7, 0);
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(player.radius + 7, 0, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.playerTrim;
  ctx.fill();

  // Inner clockwork jewel
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.playerCore;
  ctx.fill();

  ctx.restore();
}
