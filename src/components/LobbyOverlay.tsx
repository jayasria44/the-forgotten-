import { Crosshair, Flame, Shield, Sparkles, Users, Wifi } from 'lucide-react';
import { CHARACTERS, type CharacterId, type GameMode } from '../shared/protocol';

interface LobbyOverlayProps {
  name: string;
  setName: (v: string) => void;
  roomCode: string;
  setRoomCode: (v: string) => void;
  mode: GameMode;
  setMode: (m: GameMode) => void;
  charId: CharacterId;
  setCharId: (c: CharacterId) => void;
  onDeploy: () => void;
}

const CHAR_LIST = Object.values(CHARACTERS);

export function LobbyOverlay({
  name,
  setName,
  roomCode,
  setRoomCode,
  mode,
  setMode,
  charId,
  setCharId,
  onDeploy,
}: LobbyOverlayProps) {
  const activeChar = CHARACTERS[charId];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950 p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-2xl border border-slate-800 bg-slate-900 p-6 md:p-8 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-400">
              <Flame className="h-4 w-4" />
              50-Player 3D Tactical Survival
            </div>
            <h1 className="font-display mt-1 text-3xl md:text-4xl font-bold tracking-tight text-white">
              APEX ISLAND
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Parachute onto a huge open-world island. Loot enterable houses, apartments, schools & shops, vault windows, drive vehicles, and outlast 49 rivals.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/50 px-3 py-2 text-xs font-medium text-emerald-300">
            <Wifi className="h-4 w-4" />
            Online WebSocket Arena Ready
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Left: Character Selection */}
          <div className="md:col-span-7 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Select Operative & Ability
            </div>
            <div className="grid grid-cols-2 gap-3">
              {CHAR_LIST.map((ch) => {
                const selected = ch.id === charId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setCharId(ch.id)}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? 'border-amber-400 bg-slate-800 ring-1 ring-amber-400/50'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-sm font-bold text-white">
                        {ch.codename}
                      </span>
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: ch.cssAccent }}
                      />
                    </div>
                    <div className="text-xs text-slate-400">{ch.name} — {ch.role}</div>
                    <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-300">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      <span>{ch.abilityName}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                <span>Active Skill: {activeChar.abilityName}</span>
                <span className="font-mono-num text-amber-400">CD {activeChar.cooldownSec}s</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">{activeChar.abilityDesc}</p>
            </div>
          </div>

          {/* Right: Mode, Room, Callsign, Controls */}
          <div className="md:col-span-5 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Battle Mode (50 Combatants)
                </label>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(['solo', 'duo', 'squad'] as GameMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border py-2.5 text-xs font-bold uppercase transition ${
                        mode === m
                          ? 'border-amber-400 bg-amber-500 text-slate-950'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Callsign
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={16}
                    placeholder="Operative"
                    className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Room Code
                  </label>
                  <input
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    maxLength={12}
                    placeholder="APEX-1"
                    className="font-mono-num mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm uppercase text-amber-300 outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-400 space-y-1">
                <div className="font-semibold text-slate-200 flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-amber-400" />
                  Quick Controls
                </div>
                <div>WASD Move • Mouse Look & Shoot • Right-Click Aim</div>
                <div>E Open Door / Loot • Space Jump / Vault Window • F Drive</div>
                <div>R Reload • H Medkit • Q Ability • 1/2 Switch Weapon</div>
              </div>
            </div>

            <button
              type="button"
              onClick={onDeploy}
              className="font-display flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3.5 text-base font-bold uppercase tracking-wider text-slate-950 shadow-lg hover:bg-amber-400 active:scale-[0.99] transition"
            >
              <Crosshair className="h-5 w-5" />
              Drop Into Island
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
