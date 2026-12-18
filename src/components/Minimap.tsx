import { useEffect, useRef } from 'react';
import type { PlayerHudState } from '../game3d/BattleRoyale3D';
import { ISLAND_RADIUS } from '../shared/worldSpec';

interface MinimapProps {
  data: PlayerHudState['minimapData'];
}

export function Minimap({ data }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 148;
    const half = size / 2;
    const scale = 0.42; // px per meter around player

    ctx.clearRect(0, 0, size, size);

    // Ocean base
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, size, size);

    const toMini = (wx: number, wz: number) => ({
      x: half + (wx - data.px) * scale,
      y: half + (wz - data.pz) * scale,
    });

    // Island circle
    const origin = toMini(0, 0);
    ctx.fillStyle = '#365314';
    ctx.beginPath();
    ctx.arc(origin.x, origin.y, ISLAND_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();

    // Roads cross + ring
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(origin.x - 175 * scale, origin.y);
    ctx.lineTo(origin.x + 175 * scale, origin.y);
    ctx.moveTo(origin.x, origin.y - 175 * scale);
    ctx.lineTo(origin.x, origin.y + 175 * scale);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(origin.x, origin.y, 118 * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Enterable buildings
    ctx.fillStyle = '#cbd5e1';
    for (const b of data.buildings) {
      const p = toMini(b.x, b.z);
      const bw = Math.max(4, b.w * scale);
      const bd = Math.max(4, b.d * scale);
      ctx.fillRect(p.x - bw / 2, p.y - bd / 2, bw, bd);
    }

    // Vehicles
    ctx.fillStyle = '#facc15';
    for (const v of data.vehicles) {
      const p = toMini(v.x, v.z);
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }

    // Next safe zone (white dashed)
    const tc = toMini(data.targetCx, data.targetCz);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(tc.x, tc.y, data.targetRadius * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Active safe zone (cyan)
    const zc = toMini(data.zoneCx, data.zoneCz);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(zc.x, zc.y, data.zoneRadius * scale, 0, Math.PI * 2);
    ctx.stroke();

    // Teammates
    for (const t of data.teammates) {
      if (!t.alive) continue;
      const p = toMini(t.x, t.z);
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Recon-scanned enemies
    ctx.fillStyle = '#ef4444';
    for (const e of data.enemiesRevealed) {
      const p = toMini(e.x, e.z);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player heading cone & marker
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(-data.pyaw);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10, -24);
    ctx.lineTo(10, -24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }, [data]);

  return (
    <div className="rounded-lg border border-slate-700/80 bg-slate-950/90 p-1 shadow-lg">
      <canvas ref={canvasRef} width={148} height={148} className="block rounded" />
    </div>
  );
}
