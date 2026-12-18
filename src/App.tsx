import { useEffect, useRef, useState } from 'react';
import {
  Gamepad2,
  Heart,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LobbyOverlay } from './components/LobbyOverlay';
import { Minimap } from './components/Minimap';
import { MobileControls } from './components/MobileControls';
import { soundEngine } from './game3d/audio';
import { BattleRoyale3D, type PlayerHudState } from './game3d/BattleRoyale3D';
import { CHARACTERS, WEAPONS, type CharacterId, type GameMode } from './shared/protocol';

const INITIAL_HUD: PlayerHudState = {
  connected: false,
  playerId: '',
  teamId: 1,
  roomCode: 'APEX-1',
  mode: 'solo',
  humanPlayers: 1,
  aliveCount: 50,
  totalCount: 50,
  hp: 100,
  maxHp: 100,
  armor: 0,
  maxArmor: 100,
  kills: 0,
  parachuting: true,
  chuteOpen: false,
  altitude: 135,
  inVehicleKind: null,
  vehicleSpeedKmh: 0,
  ads: false,
  crouching: false,
  reloading: false,
  slots: [{ weapon: 'pistol', mag: 15 }, null],
  activeSlot: 0,
  ammoReserve: { ammo_light: 45, ammo_heavy: 0, ammo_shells: 0, ammo_sniper: 0 },
  medkits: 1,
  bandages: 2,
  abilityCooldownLeft: 0,
  abilityActiveLeft: 0,
  promptText: null,
  zonePhase: 1,
  zoneTimerSec: 22,
  zoneShrinking: false,
  outsideZone: false,
  hitmarkerAt: 0,
  hitmarkerKilled: false,
  damageFlashAt: 0,
  pointerLocked: false,
  phase: 'active',
  victory: false,
  eliminated: false,
  killFeed: [],
  teammates: [],
  minimapData: {
    px: 0,
    pz: 0,
    pyaw: 0,
    zoneCx: 0,
    zoneCz: 0,
    zoneRadius: 240,
    targetCx: 0,
    targetCz: 0,
    targetRadius: 155,
    buildings: [],
    vehicles: [],
    enemiesRevealed: [],
    teammates: [],
  },
};

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<BattleRoyale3D | null>(null);

  const [inLobby, setInLobby] = useState(true);
  const [name, setName] = useState('Operative');
  const [roomCode, setRoomCode] = useState('APEX-1');
  const [mode, setMode] = useState<GameMode>('solo');
  const [charId, setCharId] = useState<CharacterId>('vanguard');
  const [hud, setHud] = useState<PlayerHudState>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [touchMode, setTouchMode] = useState(() =>
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || window.matchMedia('(pointer: coarse)').matches)
  );

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;
    const engine = new BattleRoyale3D(host, setHud);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleDeploy = () => {
    setInLobby(false);
    engineRef.current?.connectAndStart({
      roomCode: roomCode || 'APEX-1',
      mode,
      name: name || 'Operative',
      charId,
    });
  };

  const handlePlayAgain = () => {
    engineRef.current?.restartMatch({
      mode,
      charId,
      name: name || 'Operative',
    });
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const now = performance.now();
  const showHitmarker = now - hud.hitmarkerAt < 180;
  const showDamageFlash = now - hud.damageFlashAt < 260;
  const activeSlotObj = hud.slots[hud.activeSlot];
  const activeWeaponDef = activeSlotObj ? WEAPONS[activeSlotObj.weapon] : WEAPONS.pistol;
  const activeReserve = activeSlotObj ? hud.ammoReserve[activeWeaponDef.ammoType] : 0;
  const charDef = CHARACTERS[charId];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      {/* Isolated Three.js Canvas Host */}
      <div ref={canvasHostRef} className="absolute inset-0" />

      {/* Lobby Screen */}
      {inLobby && (
        <LobbyOverlay
          name={name}
          setName={setName}
          roomCode={roomCode}
          setRoomCode={setRoomCode}
          mode={mode}
          setMode={setMode}
          charId={charId}
          setCharId={setCharId}
          onDeploy={handleDeploy}
        />
      )}

      {/* Active Gameplay HUD */}
      {!inLobby && (
        <>
          {/* Damage Vignette */}
          {showDamageFlash && (
            <div className="pointer-events-none fixed inset-0 z-10 border-8 border-red-600/70 bg-red-900/20" />
          )}

          {/* Outside Safe Zone Warning Banner */}
          {hud.outsideZone && !hud.eliminated && (
            <div className="pointer-events-none fixed top-20 left-1/2 z-20 -translate-x-1/2 rounded-md border border-sky-400 bg-sky-950/90 px-4 py-1 text-xs font-bold uppercase tracking-wider text-sky-200">
              Outside Safe Zone — Move Inside Blue Ring
            </div>
          )}

          {/* Top-Left: Minimap + Safe Zone Timer + Teammates */}
          <div className="fixed top-3 left-3 z-20 flex flex-col gap-2">
            <Minimap data={hud.minimapData} />
            <div className="flex items-center justify-between rounded-md border border-slate-700/80 bg-slate-950/90 px-2.5 py-1 text-xs">
              <span className="font-semibold text-sky-300">
                {hud.zoneShrinking ? `ZONE ${hud.zonePhase} SHRINKING` : `ZONE ${hud.zonePhase}`}
              </span>
              <span className="font-mono-num font-bold text-white">{hud.zoneTimerSec}s</span>
            </div>

            {hud.teammates.length > 0 && (
              <div className="space-y-1">
                {hud.teammates.map((tm) => (
                  <div
                    key={tm.id}
                    className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-slate-950/90 px-2 py-1 text-xs"
                  >
                    <span className={tm.alive ? 'text-cyan-300 font-medium' : 'text-slate-500 line-through'}>
                      {tm.name}
                    </span>
                    <span className="font-mono-num text-slate-300">{tm.alive ? `${tm.hp} HP` : 'OUT'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top-Right: Alive / Kills / Room + Utility Controls + Kill Feed */}
          <div className="fixed top-3 right-3 z-20 flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-1.5 text-xs">
              <div className="flex items-center gap-1.5 pr-2 border-r border-slate-800">
                <Users className="h-3.5 w-3.5 text-amber-400" />
                <span className="font-mono-num text-sm font-bold text-white">{hud.aliveCount}</span>
                <span className="text-slate-400">ALIVE</span>
              </div>
              <div className="flex items-center gap-1.5 pr-2 border-r border-slate-800">
                <Skull className="h-3.5 w-3.5 text-red-400" />
                <span className="font-mono-num text-sm font-bold text-white">{hud.kills}</span>
                <span className="text-slate-400">KILLS</span>
              </div>
              <div className="font-mono-num text-slate-300">
                {hud.roomCode} ({hud.humanPlayers}P)
              </div>
              <button
                type="button"
                onClick={() => setTouchMode((v) => !v)}
                className={`ml-1 rounded p-1 ${touchMode ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}
                title="Toggle On-Screen Touch Controls"
              >
                <Gamepad2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="rounded p-1 text-slate-400 hover:text-white"
                title={muted ? 'Unmute SFX' : 'Mute SFX'}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>

            {/* Compact Kill Feed */}
            <div className="flex flex-col items-end gap-1">
              {hud.killFeed.map((kf) => (
                <div
                  key={kf.id}
                  className="rounded border border-slate-800 bg-slate-950/85 px-2.5 py-0.5 text-xs text-slate-200"
                >
                  <span className="font-semibold text-amber-300">{kf.killer}</span>{' '}
                  <span className="text-slate-400">[{kf.weapon}]</span>{' '}
                  <span className="text-red-300">{kf.victim}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Center Crosshair & Hitmarker */}
          {!hud.parachuting && !hud.eliminated && (
            <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
              <div className="relative flex items-center justify-center">
                <div className="h-1 w-1 rounded-full bg-white" />
                <div className="absolute -top-2.5 h-1.5 w-0.5 bg-white/85" />
                <div className="absolute -bottom-2.5 h-1.5 w-0.5 bg-white/85" />
                <div className="absolute -left-2.5 h-0.5 w-1.5 bg-white/85" />
                <div className="absolute -right-2.5 h-0.5 w-1.5 bg-white/85" />

                {showHitmarker && (
                  <div
                    className={`absolute h-6 w-6 rotate-45 border-2 ${
                      hud.hitmarkerKilled ? 'border-red-500' : 'border-amber-300'
                    }`}
                  />
                )}
              </div>
            </div>
          )}

          {/* Parachute Altitude Readout */}
          {hud.parachuting && (
            <div className="pointer-events-none fixed top-16 left-1/2 z-20 -translate-x-1/2 rounded-lg border border-amber-400/50 bg-slate-950/90 px-4 py-1.5 text-center">
              <div className="font-mono-num text-sm font-bold text-amber-300">
                ALT {hud.altitude}m — {hud.chuteOpen ? 'PARACHUTE OPEN' : 'FREEFALL (SPACE TO DEPLOY)'}
              </div>
            </div>
          )}

          {/* Vehicle Speedometer */}
          {hud.inVehicleKind && (
            <div className="pointer-events-none fixed bottom-24 left-1/2 z-20 -translate-x-1/2 rounded-lg border border-amber-500/60 bg-slate-950/90 px-4 py-1.5 text-center">
              <div className="text-xs font-semibold text-amber-300">{hud.inVehicleKind}</div>
              <div className="font-mono-num text-lg font-bold text-white">{hud.vehicleSpeedKmh} km/h</div>
            </div>
          )}

          {/* Interactive Prompt ([E] Door / Loot / [F] Drive / [SPACE] Vault Window) */}
          {hud.promptText && (
            <div className="pointer-events-none fixed bottom-32 left-1/2 z-20 -translate-x-1/2 rounded-md border border-amber-400 bg-slate-950/95 px-3.5 py-1.5 text-xs font-bold tracking-wide text-amber-300 shadow-lg">
              {hud.promptText}
            </div>
          )}

          {/* Click-to-Aim Reminder on Desktop */}
          {!touchMode && !hud.pointerLocked && !hud.eliminated && hud.phase === 'active' && (
            <button
              type="button"
              onClick={() => engineRef.current?.requestLock()}
              className="fixed top-4 left-1/2 z-20 -translate-x-1/2 rounded-md border border-slate-700 bg-slate-950/90 px-3 py-1 text-xs font-medium text-slate-200 hover:border-amber-400"
            >
              Click Anywhere on Map to Lock Mouse Aim
            </button>
          )}

          {/* Bottom Loadout, Health, Armor, Meds & Ability Dock */}
          <div className="fixed bottom-3 left-1/2 z-20 -translate-x-1/2 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-950/92 px-3 py-2 shadow-xl">
            {/* HP & Armor */}
            <div className="w-40 space-y-1.5 pr-2 border-r border-slate-800">
              <div className="flex items-center gap-1.5 text-xs">
                <Shield className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                <div className="h-2 flex-1 overflow-hidden rounded bg-slate-800">
                  <div
                    className="h-full bg-sky-400 transition-all"
                    style={{ width: `${Math.max(0, Math.min(100, hud.armor))}%` }}
                  />
                </div>
                <span className="font-mono-num w-7 text-right text-sky-300">{hud.armor}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <Heart className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <div className="h-2.5 flex-1 overflow-hidden rounded bg-slate-800">
                  <div
                    className={`h-full transition-all ${
                      hud.hp > 35 ? 'bg-emerald-400' : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.max(0, Math.min(100, hud.hp))}%` }}
                  />
                </div>
                <span className="font-mono-num w-7 text-right font-bold text-white">{hud.hp}</span>
              </div>
            </div>

            {/* Weapon Slots 1 & 2 */}
            <div className="flex items-center gap-1.5">
              {([0, 1] as const).map((idx) => {
                const s = hud.slots[idx];
                const isSel = hud.activeSlot === idx;
                const def = s ? WEAPONS[s.weapon] : null;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => engineRef.current?.switchSlot(idx)}
                    className={`min-w-[92px] rounded-lg border px-2.5 py-1 text-left text-xs transition ${
                      isSel
                        ? 'border-amber-400 bg-slate-800 text-white'
                        : 'border-slate-800 bg-slate-900/80 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-num text-[10px] text-slate-400">[{idx + 1}]</span>
                      <span className="font-bold">{def ? def.shortName : 'EMPTY'}</span>
                    </div>
                    <div className="font-mono-num text-[11px] text-amber-300">
                      {s && def
                        ? hud.reloading && isSel
                          ? 'RELOADING...'
                          : `${s.mag} / ${idx === hud.activeSlot ? activeReserve : hud.ammoReserve[def.ammoType]}`
                        : '--'}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Medkit & Ability Quick Buttons */}
            <div className="flex items-center gap-1.5 pl-1 border-l border-slate-800">
              <button
                type="button"
                onClick={() => engineRef.current?.triggerHeal()}
                className="rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-900/60"
                title="Use Medkit or Bandage [H]"
              >
                [H] MED ({hud.medkits + hud.bandages})
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.triggerAbility()}
                className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                  hud.abilityActiveLeft > 0
                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                    : hud.abilityCooldownLeft > 0
                    ? 'border-slate-700 bg-slate-900 text-slate-500'
                    : 'border-purple-400/60 bg-purple-950/60 text-purple-200 hover:bg-purple-900/60'
                }`}
                title={`${charDef.abilityName} [Q]`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {hud.abilityActiveLeft > 0
                  ? `${hud.abilityActiveLeft}s`
                  : hud.abilityCooldownLeft > 0
                  ? `${hud.abilityCooldownLeft}s`
                  : `[Q] ${charDef.codename}`}
              </button>
            </div>
          </div>

          {/* Mobile Touch Controls Overlay */}
          {touchMode && !hud.eliminated && hud.phase === 'active' && (
            <MobileControls engine={engineRef.current} hud={hud} />
          )}

          {/* Match End / Eliminated Screen */}
          {(hud.victory || hud.eliminated) && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4">
              <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl">
                {hud.victory ? (
                  <Trophy className="mx-auto h-12 w-12 text-amber-400" />
                ) : (
                  <Skull className="mx-auto h-12 w-12 text-red-400" />
                )}
                <h2 className="font-display mt-3 text-3xl font-bold text-white">
                  {hud.victory ? 'BOOYAH! VICTORY' : 'ELIMINATED'}
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  {hud.victory
                    ? 'You outlasted every rival squad on Apex Island.'
                    : `Finished #${Math.max(2, hud.aliveCount + 1)} out of ${hud.totalCount} combatants.`}
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <div>
                    <div className="text-[11px] text-slate-400">KILLS</div>
                    <div className="font-mono-num text-xl font-bold text-amber-400">{hud.kills}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">MODE</div>
                    <div className="font-mono-num text-xl font-bold uppercase text-white">{hud.mode}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">ALIVE</div>
                    <div className="font-mono-num text-xl font-bold text-sky-400">{hud.aliveCount}</div>
                  </div>
                </div>

                <div className="mt-6 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setInLobby(true)}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-800 py-3 text-sm font-semibold text-white hover:bg-slate-700"
                  >
                    Lobby
                  </button>
                  <button
                    type="button"
                    onClick={handlePlayAgain}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Play Again
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
