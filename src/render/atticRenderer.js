import {
  AMBIENT_PHASES,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  FILAMENTS,
  PALETTE,
} from '../config.js';
import { isNodeMatched } from '../pyrometer.js';

/**
 * Renders the carved clockmaker attic, timber rafters, decorative brass gears,
 * Expansion/Contraction thermal aura, and pyrometer-to-kiln filament conduits.
 */
export function renderAtticBackground(ctx, state) {
  // Base attic floor
  ctx.fillStyle = PALETTE.atticFloor;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Upper kiln hearth wall
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 178);
  wallGrad.addColorStop(0, '#120c09');
  wallGrad.addColorStop(1, '#261a12');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 178);

  // Decorative carved clockwork gears in the attic background
  renderDecorativeGear(ctx, 110, 108, 42, 10, state.elapsed * 0.28);
  renderDecorativeGear(ctx, 850, 108, 42, 10, -state.elapsed * 0.28);
  renderDecorativeGear(ctx, 480, 96, 30, 8, state.elapsed * 0.42);

  // Attic wooden floorboards
  ctx.strokeStyle = PALETTE.atticGrain;
  ctx.lineWidth = 1;
  for (let y = 180; y < CANVAS_HEIGHT; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }
  for (let x = 56; x < CANVAS_WIDTH; x += 68) {
    ctx.beginPath();
    ctx.moveTo(x, 180);
    ctx.lineTo(x, CANVAS_HEIGHT);
    ctx.stroke();
  }

  // Carved timber beam dividing kiln alcoves & workshop floor
  ctx.fillStyle = PALETTE.rafterWood;
  ctx.fillRect(0, 172, CANVAS_WIDTH, 14);
  ctx.fillStyle = PALETTE.rafterHighlight;
  ctx.fillRect(0, 172, CANVAS_WIDTH, 3);
  ctx.fillStyle = PALETTE.carvedTrim;
  for (let x = 24; x < CANVAS_WIDTH; x += 48) {
    ctx.fillRect(x, 176, 16, 4);
  }

  // Ambient thermal phase tint across the attic
  const isExpansion = state.ambient.phase === AMBIENT_PHASES.EXPANSION;
  ctx.fillStyle = isExpansion ? PALETTE.expansionTint : PALETTE.contractionTint;
  ctx.fillRect(0, 44, CANVAS_WIDTH, CANVAS_HEIGHT - 44);

  // Filament conduits linking pyrometers to kiln zones
  renderFilamentConduits(ctx, state);
}

function renderDecorativeGear(ctx, cx, cy, radius, teeth, angle) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(154, 110, 56, 0.25)';
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.arc(0, 0, radius - 6, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < teeth; i += 1) {
    const a = (i * Math.PI * 2) / teeth;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (radius - 7), Math.sin(a) * (radius - 7));
    ctx.lineTo(Math.cos(a) * (radius + 4), Math.sin(a) * (radius + 4));
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function renderFilamentConduits(ctx, state) {
  const kilnMap = new Map(state.kilns.map((k) => [k.id, k]));

  for (const node of state.nodes) {
    const filament = FILAMENTS[node.activeFilamentIndex] ?? FILAMENTS[0];
    const matched = isNodeMatched(node);

    for (const link of node.links) {
      const kiln = kilnMap.get(link.kilnId);
      if (!kiln) continue;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.lineTo(kiln.x, kiln.y + 30);
      ctx.strokeStyle = filament.glow;
      ctx.lineWidth = matched ? 5 : 2.5;
      ctx.stroke();

      if (matched) {
        ctx.setLineDash([8, 12]);
        ctx.lineDashOffset = -(state.elapsed * 75);
        ctx.strokeStyle = filament.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(kiln.x, kiln.y + 30);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
