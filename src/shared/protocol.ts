export type GameMode = 'solo' | 'duo' | 'squad';

export type CharacterId = 'vanguard' | 'lifeline' | 'aegis' | 'phantom';

export type WeaponId = 'pistol' | 'smg' | 'ar' | 'shotgun' | 'sniper';

export type VehicleKind = 'car' | 'bike' | 'jeep';

export type LootKind =
  | 'ar'
  | 'smg'
  | 'shotgun'
  | 'sniper'
  | 'pistol'
  | 'ammo_light'
  | 'ammo_heavy'
  | 'ammo_shells'
  | 'ammo_sniper'
  | 'medkit'
  | 'bandage'
  | 'vest_lv2'
  | 'vest_lv3'
  | 'helmet';

export interface CharacterDef {
  id: CharacterId;
  name: string;
  codename: string;
  role: string;
  abilityName: string;
  abilityDesc: string;
  cooldownSec: number;
  durationSec: number;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  skinColor: number;
  cssAccent: string;
}

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  vanguard: {
    id: 'vanguard',
    name: 'Marcus Vale',
    codename: 'VANGUARD',
    role: 'Assault Breacher',
    abilityName: 'Adrenaline Rush',
    abilityDesc: '+35% Sprint Speed & Fast Reload for 6s',
    cooldownSec: 18,
    durationSec: 6,
    primaryColor: 0xb91c1c,
    secondaryColor: 0x1e293b,
    accentColor: 0xf59e0b,
    skinColor: 0xd9a077,
    cssAccent: '#ef4444',
  },
  lifeline: {
    id: 'lifeline',
    name: 'Sora Hayashi',
    codename: 'LIFELINE',
    role: 'Combat Medic',
    abilityName: 'Nano-Heal Pulse',
    abilityDesc: 'Restores +42 HP rapidly over 4s',
    cooldownSec: 22,
    durationSec: 4,
    primaryColor: 0x0f766e,
    secondaryColor: 0xf1f5f9,
    accentColor: 0x2dd4bf,
    skinColor: 0xf0c29e,
    cssAccent: '#14b8a6',
  },
  aegis: {
    id: 'aegis',
    name: 'Viktor Vance',
    codename: 'AEGIS',
    role: 'Heavy Vanguard',
    abilityName: 'Kinetic Plating',
    abilityDesc: 'Grants +40 Tactical Armor & 25% Damage Reduction for 6s',
    cooldownSec: 20,
    durationSec: 6,
    primaryColor: 0x1d4ed8,
    secondaryColor: 0x334155,
    accentColor: 0xfbbf24,
    skinColor: 0xc68b63,
    cssAccent: '#3b82f6',
  },
  phantom: {
    id: 'phantom',
    name: 'Kira Sato',
    codename: 'PHANTOM',
    role: 'Recon Specialist',
    abilityName: 'Thermal Scan',
    abilityDesc: 'Reveals nearby enemies & tier-3 loot on radar for 7s',
    cooldownSec: 18,
    durationSec: 7,
    primaryColor: 0x15803d,
    secondaryColor: 0x0f172a,
    accentColor: 0x4ade80,
    skinColor: 0xe6b89c,
    cssAccent: '#22c55e',
  },
};

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortName: string;
  damage: number;
  fireIntervalMs: number;
  magSize: number;
  reloadMs: number;
  range: number;
  spread: number;
  pellets: number;
  adsZoom: number;
  ammoType: 'ammo_light' | 'ammo_heavy' | 'ammo_shells' | 'ammo_sniper';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  color: number;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  pistol: {
    id: 'pistol',
    name: 'G18 Tactical',
    shortName: 'G18',
    damage: 16,
    fireIntervalMs: 220,
    magSize: 15,
    reloadMs: 1300,
    range: 75,
    spread: 0.022,
    pellets: 1,
    adsZoom: 1.2,
    ammoType: 'ammo_light',
    rarity: 'common',
    color: 0x64748b,
  },
  smg: {
    id: 'smg',
    name: 'MP5 Blitz SMG',
    shortName: 'MP5',
    damage: 17,
    fireIntervalMs: 95,
    magSize: 32,
    reloadMs: 1650,
    range: 90,
    spread: 0.032,
    pellets: 1,
    adsZoom: 1.3,
    ammoType: 'ammo_light',
    rarity: 'rare',
    color: 0x38bdf8,
  },
  ar: {
    id: 'ar',
    name: 'M416 Striker AR',
    shortName: 'M416',
    damage: 24,
    fireIntervalMs: 120,
    magSize: 30,
    reloadMs: 1850,
    range: 145,
    spread: 0.016,
    pellets: 1,
    adsZoom: 1.5,
    ammoType: 'ammo_heavy',
    rarity: 'epic',
    color: 0xa855f7,
  },
  shotgun: {
    id: 'shotgun',
    name: 'SPAS-12 Breacher',
    shortName: 'SPAS-12',
    damage: 17,
    fireIntervalMs: 680,
    magSize: 8,
    reloadMs: 2100,
    range: 42,
    spread: 0.075,
    pellets: 6,
    adsZoom: 1.15,
    ammoType: 'ammo_shells',
    rarity: 'rare',
    color: 0xf97316,
  },
  sniper: {
    id: 'sniper',
    name: 'AWM Apex Sniper',
    shortName: 'AWM',
    damage: 88,
    fireIntervalMs: 1150,
    magSize: 5,
    reloadMs: 2400,
    range: 250,
    spread: 0.0025,
    pellets: 1,
    adsZoom: 2.5,
    ammoType: 'ammo_sniper',
    rarity: 'legendary',
    color: 0xfacc15,
  },
};

export interface VehicleDef {
  kind: VehicleKind;
  name: string;
  maxSpeed: number;
  accel: number;
  turnSpeed: number;
  maxHp: number;
  color: number;
  radius: number;
}

export const VEHICLE_DEFS: Record<VehicleKind, VehicleDef> = {
  car: {
    kind: 'car',
    name: 'Interceptor Sedan',
    maxSpeed: 30,
    accel: 20,
    turnSpeed: 2.3,
    maxHp: 340,
    color: 0xdc2626,
    radius: 2.1,
  },
  bike: {
    kind: 'bike',
    name: 'Scrambler Bike',
    maxSpeed: 28,
    accel: 26,
    turnSpeed: 3.1,
    maxHp: 190,
    color: 0xeab308,
    radius: 1.2,
  },
  jeep: {
    kind: 'jeep',
    name: 'Ridge 4x4 Jeep',
    maxSpeed: 25,
    accel: 18,
    turnSpeed: 2.0,
    maxHp: 460,
    color: 0x3f6212,
    radius: 2.3,
  },
};

export interface CombatantSnapshot {
  id: string;
  name: string;
  isBot: boolean;
  teamId: number;
  charId: CharacterId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  weapon: WeaponId;
  alive: boolean;
  kills: number;
  parachuting: boolean;
  chuteOpen: boolean;
  inVehicleId: string | null;
  crouching: boolean;
  abilityActive: boolean;
  moving: boolean;
}

export interface VehicleSnapshot {
  id: string;
  kind: VehicleKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  hp: number;
  driverId: string | null;
}

export interface LootSnapshot {
  id: string;
  kind: LootKind;
  x: number;
  y: number;
  z: number;
  taken: boolean;
  label: string;
}

export interface DoorSnapshot {
  id: string;
  open: boolean;
}

export interface SafeZoneSnapshot {
  phase: number;
  cx: number;
  cz: number;
  radius: number;
  targetCx: number;
  targetCz: number;
  targetRadius: number;
  shrinking: boolean;
  timerSec: number;
  dps: number;
}

export interface KillFeedItem {
  id: string;
  killer: string;
  victim: string;
  weapon: string;
  ts: number;
}

export interface MatchSnapshot {
  roomCode: string;
  mode: GameMode;
  tick: number;
  aliveCount: number;
  totalCount: number;
  phase: 'active' | 'ended';
  winnerTeamId: number | null;
  combatants: CombatantSnapshot[];
  vehicles: VehicleSnapshot[];
  safeZone: SafeZoneSnapshot;
}

export type ClientMessage =
  | {
      type: 'join';
      roomCode: string;
      mode: GameMode;
      name: string;
      charId: CharacterId;
    }
  | {
      type: 'state';
      x: number;
      y: number;
      z: number;
      yaw: number;
      weapon: WeaponId;
      parachuting: boolean;
      chuteOpen: boolean;
      crouching: boolean;
      moving: boolean;
      abilityActive: boolean;
      inVehicleId: string | null;
    }
  | {
      type: 'shoot';
      ox: number;
      oy: number;
      oz: number;
      dx: number;
      dy: number;
      dz: number;
      weapon: WeaponId;
      hitTargetId?: string;
      hitDist?: number;
      headshot?: boolean;
    }
  | {
      type: 'pickup';
      lootId: string;
    }
  | {
      type: 'toggle_door';
      doorId: string;
    }
  | {
      type: 'vehicle_action';
      action: 'enter' | 'exit' | 'drive';
      vehicleId?: string;
      x?: number;
      y?: number;
      z?: number;
      yaw?: number;
      speed?: number;
    }
  | {
      type: 'use_heal';
      amount: number;
    }
  | {
      type: 'use_armor';
      amount: number;
    }
  | {
      type: 'trigger_ability';
      charId: CharacterId;
    }
  | {
      type: 'restart';
      mode: GameMode;
      charId: CharacterId;
      name: string;
    };

export type ServerMessage =
  | {
      type: 'welcome';
      playerId: string;
      teamId: number;
      seed: number;
      roomCode: string;
      mode: GameMode;
      humanPlayers: number;
      loot: LootSnapshot[];
      doors: DoorSnapshot[];
      snapshot: MatchSnapshot;
    }
  | {
      type: 'snapshot';
      snapshot: MatchSnapshot;
    }
  | {
      type: 'loot_taken';
      lootId: string;
      byId: string;
    }
  | {
      type: 'door_toggled';
      doorId: string;
      open: boolean;
    }
  | {
      type: 'shot_fx';
      shooterId: string;
      ox: number;
      oy: number;
      oz: number;
      tx: number;
      ty: number;
      tz: number;
      weapon: WeaponId;
    }
  | {
      type: 'damage_event';
      victimId: string;
      attackerId: string;
      amount: number;
      killed: boolean;
      headshot: boolean;
    }
  | {
      type: 'kill_feed';
      item: KillFeedItem;
    }
  | {
      type: 'room_players';
      humanPlayers: number;
    };
