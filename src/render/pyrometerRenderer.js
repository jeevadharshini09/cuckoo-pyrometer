import { FILAMENTS, GAME_CONFIG, PALETTE } from '../config.js';
import { degToRad } from '../math.js';
import { isNodeMatched } from '../pyrometer.js';

/**
 * Renders every pendulum-chime pyrometer rig: reach ring, active/target
 * filament coils, swinging pendulum bob with chime sweet-spot arc, and strike flashes.
 */
export function renderPyrometers(ctx, state) {
  const radius = GAME_CONFIG.pyrometerRadius;

  for (let i = 0; i < state.nodes.length; i += 1) {
    const node = state.nodes[i];
    const active = FILAMENTS[node.activeFilamentIndex] ?? FILAMENTS[0];
    const target = FILAMENTS[node.targetFilamentIndex] ?? FILAMENTS[0];
    const matched = isNodeMatched(node);
    const isNear = state.player.activeNodeId === node.id;

    ctx.save();
    ctx.translate(node.x, node.y);

    // Chime strike flash aura
    if (node.chimeFlashTimer > 0) {
      const alpha = node.chimeFlashTimer / 0.55;
      const expand = (1 - alpha) * 28;
      let flashColor = `rgba(94, 211, 198, ${alpha.toFixed(3)})`;
      if (node.lastChimeQuality === 'resonant') {
        flashColor = `rgba(238, 195, 115, ${alpha.toFixed(3)})`;
      } else if (node.lastChimeQuality === 'dissonant') {
        flashColor = `rgba(232, 79, 69, ${alpha.toFixed(3)})`;
      }
      ctx.beginPath();
      ctx.arc(0, 0, radius + 12 + expand, 0, Math.PI * 2);
      ctx.strokeStyle = flashColor;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Player interaction reach ring
    ctx.beginPath();
    ctx.arc(0, 0, GAME_CONFIG.interactRadius, 0, Math.PI * 2);
    ctx.strokeStyle = isNear
      ? 'rgba(238, 195, 115, 0.72)'
      : 'rgba(154, 110, 56, 0.22)';
    ctx.lineWidth = isNear ? 2 : 1;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pendulum sweet-spot gold arc below housing
    const arcRadius = radius + 24;
    const halfSweet = degToRad(GAME_CONFIG.chimeSweetSpotDeg);
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      arcRadius,
      Math.PI / 2 - halfSweet,
      Math.PI / 2 + halfSweet,
    );
    ctx.strokeStyle = node.inSweetSpot
      ? PALETTE.brassBright
      : 'rgba(238, 195, 115, 0.28)';
    ctx.lineWidth = node.inSweetSpot ? 6 : 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Swinging pendulum arm & bob
    const swingRad = Math.PI / 2 - degToRad(node.pendulumAngleDeg);
    const bobX = Math.cos(swingRad) * arcRadius;
    const bobY = Math.sin(swingRad) * arcRadius;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(bobX, bobY);
    ctx.strokeStyle = PALETTE.brassMid;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(bobX, bobY, 7, 0, Math.PI * 2);
    ctx.fillStyle = node.inSweetSpot ? PALETTE.brassBright : PALETTE.brassMid;
    ctx.fill();
    ctx.strokeStyle = '#1b120b';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Outer target-color casing ring
    ctx.beginPath();
    ctx.arc(0, 0, radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#241a13';
    ctx.fill();
    ctx.strokeStyle = target.color;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Three filament coils embedded inside unit
    for (let f = 0; f < FILAMENTS.length; f += 1) {
      const fSpec = FILAMENTS[f];
      const angle = -Math.PI / 2 + (f * Math.PI * 2) / FILAMENTS.length;
      const fx = Math.cos(angle) * (radius - 11);
      const fy = Math.sin(angle) * (radius - 11);
      const isSelected = f === node.activeFilamentIndex;

      ctx.beginPath();
      ctx.arc(fx, fy, isSelected ? 8.5 : 6, 0, Math.PI * 2);
      ctx.fillStyle = fSpec.color;
      ctx.globalAlpha = isSelected ? 1 : 0.36;
      ctx.fill();
      ctx.globalAlpha = 1;

      if (isSelected) {
        ctx.strokeStyle = PALETTE.textLight;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Center chime bell showing active filament glow
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = active.color;
    ctx.fill();
    ctx.strokeStyle = matched ? PALETTE.kilnRegulated : '#1b120b';
    ctx.lineWidth = matched ? 3 : 2;
    ctx.stroke();

    // Cooldown progress sweep on bell when cooling down
    if (node.chimeCooldown > 0) {
      const cdRatio = Math.min(1, node.chimeCooldown / GAME_CONFIG.chimeCooldownSeconds);
      ctx.beginPath();
      ctx.arc(0, 0, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cdRatio);
      ctx.strokeStyle = 'rgba(244, 234, 214, 0.65)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.fillStyle = '#17100c';
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(active.glyph, 0, 1);

    // Resonance ready badge when matched & in sweet spot
    if (matched && node.inSweetSpot) {
      ctx.fillStyle = PALETTE.brassBright;
      ctx.font = 'bold 10px "Segoe UI", sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('CHIME!', 0, arcRadius + 10);
    }

    // Target match badge above housing
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#1a120d';
    ctx.strokeStyle = target.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-52, -radius - 30, 104, 20, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = target.color;
    ctx.font = 'bold 11px "Segoe UI", sans-serif';
    ctx.fillText(
      matched ? `MATCHED ${target.glyph}` : `NEED: ${target.glyph} ${target.name}`,
      0,
      -radius - 16,
    );

    // Node index & active filament caption below pendulum arc
    ctx.fillStyle = PALETTE.textLight;
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.fillText(
      `[${i + 1}] ${active.name}`,
      0,
      arcRadius + 24,
    );

    ctx.restore();
  }
}
