import { useRef, useState } from 'react';
import {
  Car,
  Crosshair,
  DoorOpen,
  HeartPulse,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  ArrowUp,
} from 'lucide-react';
import type { BattleRoyale3D, PlayerHudState } from '../game3d/BattleRoyale3D';

interface MobileControlsProps {
  engine: BattleRoyale3D | null;
  hud: PlayerHudState;
}

export function MobileControls({ engine, hud }: MobileControlsProps) {
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const joyTouchId = useRef<number | null>(null);
  const joyOrigin = useRef({ x: 0, y: 0 });
  const lookTouchId = useRef<number | null>(null);
  const lookLast = useRef({ x: 0, y: 0 });

  const handleJoyStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    const t = e.changedTouches[0];
    joyTouchId.current = t.identifier;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    joyOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  const handleJoyMove = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === joyTouchId.current) {
        const dx = t.clientX - joyOrigin.current.x;
        const dy = t.clientY - joyOrigin.current.y;
        const maxR = 42;
        const dist = Math.hypot(dx, dy);
        const clamped = dist > maxR ? maxR / dist : 1;
        const kx = dx * clamped;
        const ky = dy * clamped;
        setJoyKnob({ x: kx, y: ky });
        engine?.setTouchMove(kx / maxR, -ky / maxR);
      }
    }
  };

  const handleJoyEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyTouchId.current) {
        joyTouchId.current = null;
        setJoyKnob({ x: 0, y: 0 });
        engine?.setTouchMove(0, 0);
      }
    }
  };

  const handleLookStart = (e: React.TouchEvent) => {
    const t = e.changedTouches[0];
    lookTouchId.current = t.identifier;
    lookLast.current = { x: t.clientX, y: t.clientY };
  };

  const handleLookMove = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === lookTouchId.current) {
        const dx = t.clientX - lookLast.current.x;
        const dy = t.clientY - lookLast.current.y;
        lookLast.current = { x: t.clientX, y: t.clientY };
        engine?.addLookDelta(dx, dy);
      }
    }
  };

  const handleLookEnd = (e: React.TouchEvent) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === lookTouchId.current) {
        lookTouchId.current = null;
      }
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Right-half camera look touch pad */}
      <div
        className="pointer-events-auto absolute right-0 top-16 bottom-28 left-1/3"
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={handleLookEnd}
      />

      {/* Left Virtual Movement Thumbstick */}
      <div
        className="pointer-events-auto absolute bottom-24 left-6 flex h-28 w-28 items-center justify-center rounded-full border-2 border-slate-500/70 bg-slate-950/65"
        onTouchStart={handleJoyStart}
        onTouchMove={handleJoyMove}
        onTouchEnd={handleJoyEnd}
      >
        <div
          className="h-12 w-12 rounded-full border border-amber-300 bg-amber-500/80 shadow"
          style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
        />
      </div>

      {/* Right Action Cluster */}
      <div className="pointer-events-auto absolute bottom-24 right-5 flex flex-col items-end gap-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => engine?.triggerInteract()}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/70 bg-slate-950/85 text-amber-300 active:scale-95"
            title="Loot / Door"
          >
            <DoorOpen className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => engine?.triggerVehicle()}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-sky-400/70 bg-slate-950/85 text-sky-300 active:scale-95"
            title="Drive / Exit Vehicle"
          >
            <Car className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => engine?.toggleAds()}
            className={`flex h-12 w-12 items-center justify-center rounded-full border active:scale-95 ${
              hud.ads
                ? 'border-amber-400 bg-amber-500 text-slate-950'
                : 'border-slate-500 bg-slate-950/85 text-slate-100'
            }`}
            title="Aim Scope"
          >
            <Crosshair className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => engine?.triggerHeal()}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-emerald-400/70 bg-slate-950/85 text-emerald-300 active:scale-95"
            title="Heal"
          >
            <HeartPulse className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => engine?.triggerAbility()}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-purple-400/70 bg-slate-950/85 text-purple-300 active:scale-95"
            title="Ability"
          >
            <Sparkles className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => engine?.triggerReload()}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-500 bg-slate-950/85 text-slate-200 active:scale-95"
            title="Reload"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => engine?.triggerJump()}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-400 bg-slate-900/90 text-white active:scale-95"
            title="Jump / Vault Window"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              engine?.setFiring(true);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              engine?.setFiring(false);
            }}
            onMouseDown={() => engine?.setFiring(true)}
            onMouseUp={() => engine?.setFiring(false)}
            className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-red-400 bg-red-600/90 text-white shadow-lg active:scale-95"
            title="Fire"
          >
            <ShieldAlert className="h-7 w-7" />
          </button>
        </div>
      </div>
    </div>
  );
}
