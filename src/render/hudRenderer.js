import {
  AMBIENT_PHASES,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FILAMENTS,
  GAME_STATES,
  PALETTE,
} from '../config.js';
import { isNodeMatched } from '../pyrometer.js';

/**
 * Renders the top HUD bar, bottom contextual banner, and Menu / Win / Lose overlays.
 */
export function renderHud(ctx, state) {
  renderTopHud(ctx, state);
  renderBottomBanner(ctx, state);

  if (state.mode !== GAME_STATES.PLAYING) {
    renderStateOverlay(ctx, state);
  }
}

function renderTopHud(ctx, state) {
  ctx.save();
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 46);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(CANVAS_WIDTH, 46);
  ctx.stroke();

  // Level info (left)
  ctx.fillStyle = PALETTE.textLight;
  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.levelMeta?.name ?? 'Cuckoo Pyrometer', 16, 20);

  const regulatedCount = state.kilns.filter((k) => k.regulated).length;
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '11px "Segoe UI", sans-serif';
  ctx.fillText(
    `Kilns Regulated: ${regulatedCount}/${state.kilns.length}   |   Target: ${state.levelMeta?.targetTemp ?? 54}°`,
    16,
    37,
  );

  // Regulation hold bar (center-left)
  const holdX = 335;
  const holdW = 215;
  const holdRatio =
    state.regulateHoldRequired > 0
      ? Math.min(1, state.regulateHoldTimer / state.regulateHoldRequired)
      : 0;

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '11px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    state.allRegulated ? 'HOLDING REGULATION...' : 'REGULATE ALL KILN ZONES',
    holdX + holdW / 2,
    17,
  );

  ctx.fillStyle = PALETTE.kilnTrack;
  ctx.fillRect(holdX, 23, holdW, 12);
  ctx.fillStyle = state.allRegulated ? PALETTE.kilnRegulated : PALETTE.brassBright;
  ctx.fillRect(holdX, 23, holdW * holdRatio, 12);
  ctx.strokeStyle = '#533d29';
  ctx.strokeRect(holdX, 23, holdW, 12);

  // Ambient thermal cycle phase (right-center)
  const isExp = state.ambient.phase === AMBIENT_PHASES.EXPANSION;
  ctx.textAlign = 'right';
  ctx.fillStyle = isExp ? '#ff9d4d' : '#66b5ff';
  ctx.font = 'bold 12px "Segoe UI", sans-serif';
  ctx.fillText(
    `${state.ambient.phase} (${state.ambient.phaseTimer.toFixed(1)}s)`,
    772,
    20,
  );

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '11px "Segoe UI", sans-serif';
  ctx.fillText(
    isExp ? 'Ambient Heat Rising (+)' : 'Ambient Cooling (-)',
    772,
    37,
  );

  // Lowest fragile core gauge (far right)
  let minCore = 100;
  for (const kiln of state.kilns) {
    if (kiln.coreIntegrity < minCore) {
      minCore = kiln.coreIntegrity;
    }
  }
  const coreX = 798;
  const coreW = 146;
  const coreRatio = Math.max(0, Math.min(1, minCore / 100));

  ctx.textAlign = 'left';
  ctx.fillStyle = minCore <= 35 ? PALETTE.coreCritical : PALETTE.textLight;
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.fillText(`MIN CORE: ${Math.round(minCore)}%`, coreX, 17);

  ctx.fillStyle = PALETTE.kilnTrack;
  ctx.fillRect(coreX, 23, coreW, 12);
  ctx.fillStyle =
    minCore <= 35 ? PALETTE.coreCritical : minCore <= 65 ? PALETTE.kilnWarn : PALETTE.coreHealthy;
  ctx.fillRect(coreX, 23, coreW * coreRatio, 12);
  ctx.strokeStyle = '#533d29';
  ctx.strokeRect(coreX, 23, coreW, 12);

  ctx.restore();
}

function renderBottomBanner(ctx, state) {
  if (state.mode !== GAME_STATES.PLAYING) {
    return;
  }

  let message = '';
  if (state.statusMessageTimer > 0 && state.statusMessage) {
    message = state.statusMessage;
  } else if (state.player.activeNodeId) {
    const activeNode = state.nodes.find((n) => n.id === state.player.activeNodeId);
    if (activeNode) {
      const target = FILAMENTS[activeNode.targetFilamentIndex] ?? FILAMENTS[0];
      message = isNodeMatched(activeNode)
        ? `${activeNode.label} MATCHED! Press Space/F (or Click Bell) in the gold arc!`
        : `${activeNode.label}: Press Q/E to match ${target.glyph} ${target.name} filament.`;
    }
  } else {
    message = 'Move to a pyrometer unit (WASD/Arrows or 1–3), match its filament (Q/E), then chime (Space)!';
  }

  ctx.save();
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(100, CANVAS_HEIGHT - 36, CANVAS_WIDTH - 200, 26);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.strokeRect(100, CANVAS_HEIGHT - 36, CANVAS_WIDTH - 200, 26);

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(message, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 19);
  ctx.restore();
}

function renderStateOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(12, 8, 6, 0.78)';
  ctx.fillRect(0, 46, CANVAS_WIDTH, CANVAS_HEIGHT - 46);

  const boxW = 580;
  const boxH = 272;
  const boxX = (CANVAS_WIDTH - boxW) / 2;
  const boxY = (CANVAS_HEIGHT - boxH) / 2 + 12;

  ctx.fillStyle = '#231913';
  ctx.strokeStyle = PALETTE.carvedTrim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  const cx = CANVAS_WIDTH / 2;

  let title = 'G1393: Cuckoo Pyrometer';
  let subtitle = 'Match filament colors inside each pyrometer & chime on the gold arc to regulate kilns.';
  let detail = 'Adapt as ambient heat cycles Expansion/Contraction — never let a fragile core melt!';
  let cta = 'Click Canvas or Press ENTER / SPACE to Start';
  let titleColor = PALETTE.brassBright;

  if (state.mode === GAME_STATES.LEVEL_COMPLETE) {
    title = 'Level 1 Complete!';
    subtitle = 'Both clockmaker attic kiln zones regulated without melting fragile cores.';
    detail = 'Next: Level 2 — Grand Cuckoo Belfry (with moving unsynchronized cuckoo weights).';
    cta = 'Click or Press ENTER / SPACE for Level 2';
    titleColor = PALETTE.kilnRegulated;
  } else if (state.mode === GAME_STATES.VICTORY) {
    title = 'All Kilns Regulated — Victory!';
    subtitle = 'You mastered the pendulum-chime pyrometers across both carved clockmaker attics.';
    const minCore = Math.min(...state.kilns.map((k) => k.coreIntegrity));
    detail = `Lowest Surviving Core Integrity: ${Math.round(minCore)}%`;
    cta = 'Click or Press ENTER / R to Play Again';
    titleColor = PALETTE.kilnRegulated;
  } else if (state.mode === GAME_STATES.GAME_OVER) {
    title = 'Core Meltdown';
    subtitle = state.failReason || 'A fragile kiln core melted!';
    detail = 'Tip: Re-match filament colors on phase flips and avoid unsynchronized cuckoo weights.';
    cta = 'Click or Press ENTER / R for Instant Restart';
    titleColor = PALETTE.kilnMelt;
  }

  ctx.fillStyle = titleColor;
  ctx.font = 'bold 28px "Segoe UI", sans-serif';
  ctx.fillText(title, cx, boxY + 66);

  ctx.fillStyle = PALETTE.textLight;
  ctx.font = '14px "Segoe UI", sans-serif';
  ctx.fillText(subtitle, cx, boxY + 116);

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = '13px "Segoe UI", sans-serif';
  ctx.fillText(detail, cx, boxY + 152);

  ctx.fillStyle = PALETTE.brassBright;
  ctx.font = 'bold 15px "Segoe UI", sans-serif';
  ctx.fillText(cta, cx, boxY + 216);

  ctx.restore();
}
