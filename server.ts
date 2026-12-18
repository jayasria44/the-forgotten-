import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  CHARACTERS,
  WEAPONS,
  VEHICLE_DEFS,
  type CharacterId,
  type ClientMessage,
  type CombatantSnapshot,
  type DoorSnapshot,
  type GameMode,
  type KillFeedItem,
  type LootSnapshot,
  type MatchSnapshot,
  type SafeZoneSnapshot,
  type ServerMessage,
  type VehicleSnapshot,
  type WeaponId,
} from './src/shared/protocol.ts';
import {
  ISLAND_RADIUS,
  PLAYER_HEIGHT,
  PLAYER_RADIUS,
  buildWorldLayout,
  mulberry32,
  raycastWorldBlockingDist,
  resolveHorizontalCollision,
  sampleSupportHeight,
  terrainHeight,
  type WorldLayout,
} from './src/shared/worldSpec.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const TOTAL_COMBATANTS = 50;

const BOT_NAMES = [
  'Kestrel', 'Valkyrie', 'Draco', 'Riptide', 'ZeroNine', 'Maverick', 'ApexFox',
  'Specter', 'Nyx', 'Ronin', 'Blaze', 'Cobra', 'Talon', 'Jäger', 'Sable',
  'Onyx', 'Strider', 'Volt', 'Echo', 'Nova', 'Tempest', 'Wraith', 'Zephyr',
  'Hawkeye', 'Bastion', 'Kodiak', 'Viper', 'Lynx', 'Falcon', 'Orion',
  'Titan', 'Raven', 'Spartan', 'Nomad', 'Vector', 'Goliath', 'Phoenix',
  'Banshee', 'Corsair', 'Dagger', 'Flare', 'Ghost', 'Hornet', 'Jackal',
  'Kraken', 'Lotus', 'Mirage', 'Nebula', 'Outlaw', 'Paladin',
];

const CHAR_IDS: CharacterId[] = ['vanguard', 'lifeline', 'aegis', 'phantom'];
const BOT_WEAPONS: WeaponId[] = ['pistol', 'smg', 'ar', 'shotgun', 'sniper'];

interface BotAIState {
  targetX: number;
  targetZ: number;
  repathAt: number;
  nextShotAt: number;
  strafeDir: number;
  vy: number;
}

interface ServerCombatant extends CombatantSnapshot {
  ws: WebSocket | null;
  lastShotAt: number;
  abilityUntil: number;
  ai?: BotAIState;
}

interface RoomState {
  code: string;
  mode: GameMode;
  seed: number;
  tick: number;
  phase: 'active' | 'ended';
  winnerTeamId: number | null;
  world: WorldLayout;
  combatants: Map<string, ServerCombatant>;
  vehicles: Map<string, VehicleSnapshot>;
  loot: Map<string, LootSnapshot>;
  doorOpen: Map<string, boolean>;
  safeZone: SafeZoneSnapshot;
  phaseStartedAt: number;
  lastTickAt: number;
  nextHumanSeq: number;
  rand: () => number;
}

const ZONE_PHASES = [
  { waitSec: 22, shrinkSec: 24, targetRadius: 155, dps: 2.5 },
  { waitSec: 18, shrinkSec: 22, targetRadius: 96, dps: 5.0 },
  { waitSec: 16, shrinkSec: 20, targetRadius: 50, dps: 9.0 },
  { waitSec: 14, shrinkSec: 18, targetRadius: 20, dps: 15.0 },
  { waitSec: 12, shrinkSec: 15, targetRadius: 6, dps: 22.0 },
];

const rooms = new Map<string, RoomState>();

function teamSizeForMode(mode: GameMode): number {
  if (mode === 'duo') return 2;
  if (mode === 'squad') return 4;
  return 1;
}

function sendMsg(ws: WebSocket | null, msg: ServerMessage) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(room: RoomState, msg: ServerMessage) {
  const payload = JSON.stringify(msg);
  for (const c of room.combatants.values()) {
    if (c.ws && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(payload);
    }
  }
}

function createRoom(code: string, mode: GameMode): RoomState {
  const seed = Math.floor(Math.random() * 900000) + 100000;
  const rand = mulberry32(seed);
  const world = buildWorldLayout(seed);

  const vehicles = new Map<string, VehicleSnapshot>();
  for (const vs of world.vehicleSpawns) {
    vehicles.set(vs.id, {
      id: vs.id,
      kind: vs.kind,
      x: vs.x,
      y: vs.y,
      z: vs.z,
      yaw: vs.yaw,
      speed: 0,
      hp: VEHICLE_DEFS[vs.kind].maxHp,
      driverId: null,
    });
  }

  const loot = new Map<string, LootSnapshot>();
  for (const ls of world.lootSpawns) {
    loot.set(ls.id, {
      id: ls.id,
      kind: ls.kind,
      x: ls.x,
      y: ls.y,
      z: ls.z,
      taken: false,
      label: ls.label,
    });
  }

  const doorOpen = new Map<string, boolean>();
  for (const d of world.doors) {
    doorOpen.set(d.id, false);
  }

  // Pick a random inner safe zone destination near buildings
  const targetAngle = rand() * Math.PI * 2;
  const targetDist = 15 + rand() * 55;

  const room: RoomState = {
    code,
    mode,
    seed,
    tick: 0,
    phase: 'active',
    winnerTeamId: null,
    world,
    combatants: new Map(),
    vehicles,
    loot,
    doorOpen,
    safeZone: {
      phase: 1,
      cx: 0,
      cz: 0,
      radius: ISLAND_RADIUS + 18,
      targetCx: Math.cos(targetAngle) * targetDist,
      targetCz: Math.sin(targetAngle) * targetDist,
      targetRadius: ZONE_PHASES[0].targetRadius,
      shrinking: false,
      timerSec: ZONE_PHASES[0].waitSec,
      dps: ZONE_PHASES[0].dps,
    },
    phaseStartedAt: Date.now(),
    lastTickAt: Date.now(),
    nextHumanSeq: 1,
    rand,
  };

  populateBots(room);
  rooms.set(code, room);
  return room;
}

function populateBots(room: RoomState) {
  const teamSize = teamSizeForMode(room.mode);
  const maxHumanTeamsReserve = 1; // Human players get assigned cleanly into teams
  void maxHumanTeamsReserve;

  for (let i = 0; i < TOTAL_COMBATANTS; i++) {
    const id = `bot_${i + 1}`;
    const teamId = Math.floor(i / teamSize) + 1;
    const angle = (i / TOTAL_COMBATANTS) * Math.PI * 2 + (room.rand() - 0.5) * 0.2;
    const dropR = 35 + room.rand() * 145;
    const x = Math.cos(angle) * dropR;
    const z = Math.sin(angle) * dropR;
    const dropAlt = 90 + room.rand() * 65;

    // Distribute bots: some start higher parachuting, some slightly lower for steady early/mid action
    const botWeapon: WeaponId = room.rand() < 0.45 ? 'ar' : room.rand() < 0.72 ? 'smg' : BOT_WEAPONS[Math.floor(room.rand() * BOT_WEAPONS.length)];

    room.combatants.set(id, {
      id,
      name: BOT_NAMES[i % BOT_NAMES.length],
      isBot: true,
      teamId,
      charId: CHAR_IDS[i % CHAR_IDS.length],
      x,
      y: dropAlt,
      z,
      yaw: room.rand() * Math.PI * 2,
      hp: 100,
      maxHp: 100,
      armor: room.rand() < 0.4 ? 35 : 0,
      maxArmor: 100,
      weapon: botWeapon,
      alive: true,
      kills: 0,
      parachuting: true,
      chuteOpen: dropAlt < 70,
      inVehicleId: null,
      crouching: false,
      abilityActive: false,
      moving: true,
      ws: null,
      lastShotAt: 0,
      abilityUntil: 0,
      ai: {
        targetX: x * 0.65,
        targetZ: z * 0.65,
        repathAt: Date.now() + 2000 + room.rand() * 3000,
        nextShotAt: Date.now() + 2500 + room.rand() * 4000,
        strafeDir: room.rand() > 0.5 ? 1 : -1,
        vy: 0,
      },
    });
  }
}

function assignTeamForHuman(room: RoomState): number {
  const teamSize = teamSizeForMode(room.mode);
  const humanCount = Array.from(room.combatants.values()).filter((c) => !c.isBot).length;
  // Team 1 receives first squad/duo of humans, then team 2, etc.
  return Math.floor(humanCount / teamSize) + 1;
}

function replaceBotSlotForHuman(room: RoomState, teamId: number): void {
  // Remove an alive bot from matching team first, or any bot, so total remains 50
  let victimBotId: string | null = null;
  for (const c of room.combatants.values()) {
    if (c.isBot && c.teamId === teamId) {
      victimBotId = c.id;
      break;
    }
  }
  if (!victimBotId) {
    for (const c of room.combatants.values()) {
      if (c.isBot) {
        victimBotId = c.id;
        break;
      }
    }
  }
  if (victimBotId) {
    room.combatants.delete(victimBotId);
  }
}

function buildSnapshot(room: RoomState): MatchSnapshot {
  const list: CombatantSnapshot[] = [];
  let aliveCount = 0;
  for (const c of room.combatants.values()) {
    if (c.alive) aliveCount++;
    list.push({
      id: c.id,
      name: c.name,
      isBot: c.isBot,
      teamId: c.teamId,
      charId: c.charId,
      x: Number(c.x.toFixed(2)),
      y: Number(c.y.toFixed(2)),
      z: Number(c.z.toFixed(2)),
      yaw: Number(c.yaw.toFixed(3)),
      hp: Math.round(c.hp),
      maxHp: c.maxHp,
      armor: Math.round(c.armor),
      maxArmor: c.maxArmor,
      weapon: c.weapon,
      alive: c.alive,
      kills: c.kills,
      parachuting: c.parachuting,
      chuteOpen: c.chuteOpen,
      inVehicleId: c.inVehicleId,
      crouching: c.crouching,
      abilityActive: c.abilityActive,
      moving: c.moving,
    });
  }

  return {
    roomCode: room.code,
    mode: room.mode,
    tick: room.tick,
    aliveCount,
    totalCount: room.combatants.size,
    phase: room.phase,
    winnerTeamId: room.winnerTeamId,
    combatants: list,
    vehicles: Array.from(room.vehicles.values()),
    safeZone: { ...room.safeZone },
  };
}

function applyDamage(
  room: RoomState,
  victim: ServerCombatant,
  attacker: ServerCombatant | null,
  rawDamage: number,
  weaponName: string,
  headshot: boolean
) {
  if (!victim.alive || room.phase === 'ended') return;

  let dmg = rawDamage * (headshot ? 1.55 : 1.0);
  if (victim.abilityActive && victim.charId === 'aegis') {
    dmg *= 0.75;
  }

  // Armor absorbs up to 55% of incoming damage
  if (victim.armor > 0) {
    const absorbed = Math.min(victim.armor, dmg * 0.55);
    victim.armor -= absorbed;
    dmg -= absorbed;
  }

  victim.hp = Math.max(0, victim.hp - dmg);
  const killed = victim.hp <= 0;

  if (killed) {
    victim.alive = false;
    victim.moving = false;
    if (victim.inVehicleId) {
      const v = room.vehicles.get(victim.inVehicleId);
      if (v && v.driverId === victim.id) {
        v.driverId = null;
        v.speed = 0;
      }
      victim.inVehicleId = null;
    }
    if (attacker && attacker.id !== victim.id) {
      attacker.kills += 1;
    }
    const feedItem: KillFeedItem = {
      id: `kf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      killer: attacker ? attacker.name : 'Storm Zone',
      victim: victim.name,
      weapon: weaponName,
      ts: Date.now(),
    };
    broadcastRoom(room, { type: 'kill_feed', item: feedItem });
  }

  if (attacker && !attacker.isBot) {
    sendMsg(attacker.ws, {
      type: 'damage_event',
      victimId: victim.id,
      attackerId: attacker.id,
      amount: Math.round(dmg),
      killed,
      headshot,
    });
  }
  if (!victim.isBot) {
    sendMsg(victim.ws, {
      type: 'damage_event',
      victimId: victim.id,
      attackerId: attacker ? attacker.id : 'zone',
      amount: Math.round(dmg),
      killed,
      headshot,
    });
  }

  checkWinner(room);
}

function checkWinner(room: RoomState) {
  if (room.phase === 'ended') return;
  const aliveTeams = new Set<number>();
  for (const c of room.combatants.values()) {
    if (c.alive) aliveTeams.add(c.teamId);
  }
  if (aliveTeams.size <= 1) {
    room.phase = 'ended';
    room.winnerTeamId = aliveTeams.size === 1 ? Array.from(aliveTeams)[0] : null;
  }
}

function updateSafeZone(room: RoomState, dt: number) {
  const sz = room.safeZone;
  const cfgIdx = Math.min(sz.phase - 1, ZONE_PHASES.length - 1);
  const cfg = ZONE_PHASES[cfgIdx];

  sz.timerSec -= dt;
  if (!sz.shrinking) {
    if (sz.timerSec <= 0) {
      sz.shrinking = true;
      sz.timerSec = cfg.shrinkSec;
    }
  } else {
    const t = Math.max(0, Math.min(1, dt / Math.max(0.5, sz.timerSec + dt)));
    sz.cx += (sz.targetCx - sz.cx) * t;
    sz.cz += (sz.targetCz - sz.cz) * t;
    sz.radius += (sz.targetRadius - sz.radius) * t;

    if (sz.timerSec <= 0) {
      sz.cx = sz.targetCx;
      sz.cz = sz.targetCz;
      sz.radius = sz.targetRadius;
      sz.shrinking = false;
      if (sz.phase < ZONE_PHASES.length) {
        sz.phase += 1;
        const nextCfg = ZONE_PHASES[sz.phase - 1];
        sz.dps = nextCfg.dps;
        sz.timerSec = nextCfg.waitSec;
        sz.targetRadius = nextCfg.targetRadius;
        const ang = room.rand() * Math.PI * 2;
        const shift = sz.radius * 0.28 * room.rand();
        sz.targetCx = Math.max(-95, Math.min(95, sz.cx + Math.cos(ang) * shift));
        sz.targetCz = Math.max(-95, Math.min(95, sz.cz + Math.sin(ang) * shift));
      } else {
        sz.timerSec = 999;
      }
    }
  }
}

function updateBots(room: RoomState, dt: number, now: number) {
  const sz = room.safeZone;
  const aliveList = Array.from(room.combatants.values()).filter((c) => c.alive);

  for (const bot of aliveList) {
    if (!bot.isBot || !bot.ai) continue;

    // 1. Parachute descent
    if (bot.parachuting) {
      const groundY = sampleSupportHeight(room.world, bot.x, bot.z, bot.y);
      if (bot.y < 42) bot.chuteOpen = true;
      const fallSpeed = bot.chuteOpen ? 9.5 : 22;
      bot.y -= fallSpeed * dt;
      const dx = bot.ai.targetX - bot.x;
      const dz = bot.ai.targetZ - bot.z;
      const d = Math.hypot(dx, dz) || 1;
      bot.x += (dx / d) * 11 * dt;
      bot.z += (dz / d) * 11 * dt;
      bot.yaw = Math.atan2(dx, dz);
      if (bot.y <= groundY + 0.05) {
        bot.y = groundY;
        bot.parachuting = false;
        bot.chuteOpen = false;
      }
      continue;
    }

    // 2. Storm damage check
    const distZone = Math.hypot(bot.x - sz.cx, bot.z - sz.cz);
    if (distZone > sz.radius) {
      applyDamage(room, bot, null, sz.dps * dt, 'Storm Zone', false);
      if (!bot.alive) continue;
    }

    // 3. Find closest hostile within 75m
    let nearestEnemy: ServerCombatant | null = null;
    let nearestDist = 78;
    for (const other of aliveList) {
      if (other.id === bot.id || other.teamId === bot.teamId || other.parachuting) continue;
      const d = Math.hypot(other.x - bot.x, other.z - bot.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearestEnemy = other;
      }
    }

    // Choose movement waypoint (toward safe zone or toward building/enemy)
    if (distZone > sz.radius * 0.85) {
      bot.ai.targetX = sz.cx + (room.rand() - 0.5) * sz.radius * 0.4;
      bot.ai.targetZ = sz.cz + (room.rand() - 0.5) * sz.radius * 0.4;
    } else if (now > bot.ai.repathAt) {
      bot.ai.repathAt = now + 2600 + room.rand() * 3200;
      bot.ai.strafeDir = room.rand() > 0.5 ? 1 : -1;
      if (nearestEnemy && nearestDist > 16) {
        bot.ai.targetX = nearestEnemy.x + (room.rand() - 0.5) * 8;
        bot.ai.targetZ = nearestEnemy.z + (room.rand() - 0.5) * 8;
      } else {
        // Roam near zone center or a building
        const ang = room.rand() * Math.PI * 2;
        const rad = room.rand() * Math.min(sz.radius * 0.78, 120);
        bot.ai.targetX = sz.cx + Math.cos(ang) * rad;
        bot.ai.targetZ = sz.cz + Math.sin(ang) * rad;
      }
    }

    // Move horizontally
    const speed = nearestEnemy && nearestDist < 28 ? 3.8 : 5.4;
    let moveX = bot.ai.targetX - bot.x;
    let moveZ = bot.ai.targetZ - bot.z;
    if (nearestEnemy && nearestDist < 24) {
      // Strafe perpendicular when in firefight
      const ex = nearestEnemy.x - bot.x;
      const ez = nearestEnemy.z - bot.z;
      moveX = -ez * bot.ai.strafeDir + (nearestDist > 15 ? ex * 0.4 : -ex * 0.25);
      moveZ = ex * bot.ai.strafeDir + (nearestDist > 15 ? ez * 0.4 : -ez * 0.25);
    }

    const len = Math.hypot(moveX, moveZ);
    if (len > 0.6) {
      const stepX = (moveX / len) * speed * dt;
      const stepZ = (moveZ / len) * speed * dt;
      const resolved = resolveHorizontalCollision(
        room.world,
        room.doorOpen,
        bot.x + stepX,
        bot.y,
        bot.z + stepZ,
        PLAYER_RADIUS,
        PLAYER_HEIGHT
      );
      // If bot hit a wall, nudge waypoint tangentially
      if (Math.hypot(resolved.x - bot.x, resolved.z - bot.z) < speed * dt * 0.25) {
        bot.ai.strafeDir *= -1;
        bot.ai.repathAt = now + 400;
      }
      bot.x = resolved.x;
      bot.z = resolved.z;
      bot.moving = true;
    } else {
      bot.moving = false;
    }

    // Open any closed door right next to the bot
    for (const d of room.world.doors) {
      if (!room.doorOpen.get(d.id)) {
        if (Math.hypot(d.hingeX - bot.x, d.hingeZ - bot.z) < 2.2 && Math.abs(d.baseY - bot.y) < 1.8) {
          room.doorOpen.set(d.id, true);
          broadcastRoom(room, { type: 'door_toggled', doorId: d.id, open: true });
          break;
        }
      }
    }

    // Gravity / floor support
    const supportY = sampleSupportHeight(room.world, bot.x, bot.z, bot.y);
    if (bot.y > supportY + 0.05) {
      bot.ai.vy -= 22 * dt;
      bot.y = Math.max(supportY, bot.y + bot.ai.vy * dt);
    } else {
      bot.y = supportY;
      bot.ai.vy = 0;
    }

    // Combat AI: aim & fire if line of sight is clear
    if (nearestEnemy) {
      const edx = nearestEnemy.x - bot.x;
      const edz = nearestEnemy.z - bot.z;
      bot.yaw = Math.atan2(edx, edz);

      if (now >= bot.ai.nextShotAt && nearestDist < 62) {
        const wDef = WEAPONS[bot.weapon];
        bot.ai.nextShotAt = now + wDef.fireIntervalMs * (2.6 + room.rand() * 2.4);

        const ox = bot.x;
        const oy = bot.y + 1.45;
        const oz = bot.z;
        const tx = nearestEnemy.x;
        const ty = nearestEnemy.y + 1.25;
        const tz = nearestEnemy.z;
        const dist = Math.hypot(tx - ox, ty - oy, tz - oz) || 1;
        const dx = (tx - ox) / dist;
        const dy = (ty - oy) / dist;
        const dz = (tz - oz) / dist;

        const blockDist = raycastWorldBlockingDist(room.world, room.doorOpen, ox, oy, oz, dx, dy, dz, dist);
        if (blockDist >= dist - 0.5) {
          // Clear line of sight — fire tracer + roll accuracy
          const spreadFactor = nearestEnemy.isBot ? 0.52 : 0.34;
          const hitRoll = room.rand() < Math.max(0.12, spreadFactor - dist * 0.004);
          broadcastRoom(room, {
            type: 'shot_fx',
            shooterId: bot.id,
            ox,
            oy,
            oz,
            tx: ox + dx * (hitRoll ? dist : dist * 0.9),
            ty: oy + dy * dist + (hitRoll ? 0 : (room.rand() - 0.5) * 1.4),
            tz: oz + dz * (hitRoll ? dist : dist * 0.9),
            weapon: bot.weapon,
          });
          if (hitRoll) {
            const dmg = wDef.damage * 0.65;
            applyDamage(room, nearestEnemy, bot, dmg, wDef.shortName, room.rand() < 0.08);
          }
        }
      }
    } else if (len > 0.6) {
      bot.yaw = Math.atan2(moveX, moveZ);
    }
  }
}

function updateHumansPassive(room: RoomState, dt: number, now: number) {
  const sz = room.safeZone;
  for (const c of room.combatants.values()) {
    if (c.isBot || !c.alive) continue;

    // Ability expiry & Lifeline healing tick
    if (c.abilityActive && now > c.abilityUntil) {
      c.abilityActive = false;
    }
    if (c.abilityActive && c.charId === 'lifeline') {
      c.hp = Math.min(c.maxHp, c.hp + 10.5 * dt);
    }

    // Safe Zone storm damage for human players
    if (!c.parachuting) {
      const dist = Math.hypot(c.x - sz.cx, c.z - sz.cz);
      if (dist > sz.radius) {
        applyDamage(room, c, null, sz.dps * dt, 'Storm Zone', false);
      }
    }
  }
}

// Tick all active rooms
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    // Cleanup empty rooms with no connected humans
    const activeHumans = Array.from(room.combatants.values()).filter(
      (c) => !c.isBot && c.ws && c.ws.readyState === WebSocket.OPEN
    ).length;
    if (activeHumans === 0 && room.tick > 150) {
      rooms.delete(code);
      continue;
    }

    const dt = Math.min(0.12, (now - room.lastTickAt) / 1000);
    room.lastTickAt = now;
    room.tick += 1;

    if (room.phase === 'active') {
      updateSafeZone(room, dt);
      updateBots(room, dt, now);
      updateHumansPassive(room, dt, now);
      checkWinner(room);
    }

    broadcastRoom(room, {
      type: 'snapshot',
      snapshot: buildSnapshot(room),
    });
  }
}, 66);

async function bootstrap() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    const summary = Array.from(rooms.values()).map((r) => ({
      roomCode: r.code,
      mode: r.mode,
      alive: Array.from(r.combatants.values()).filter((c) => c.alive).length,
      humans: Array.from(r.combatants.values()).filter((c) => !c.isBot).length,
    }));
    res.json({ ok: true, rooms: summary });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let playerId = '';
    let joinedRoom: RoomState | null = null;

    ws.on('message', (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientMessage;
      } catch {
        return;
      }

      if (msg.type === 'join') {
        const code = (msg.roomCode || 'APEX-1').trim().toUpperCase().slice(0, 16) || 'APEX-1';
        let room = rooms.get(code);
        if (!room || room.phase === 'ended') {
          room = createRoom(code, msg.mode || 'solo');
        }
        joinedRoom = room;
        const seq = room.nextHumanSeq++;
        playerId = `p_${seq}_${Math.random().toString(36).slice(2, 6)}`;
        const teamId = assignTeamForHuman(room);
        replaceBotSlotForHuman(room, teamId);

        const spawnAng = room.rand() * Math.PI * 2;
        const spawnDist = 25 + room.rand() * 75;
        const sx = Math.cos(spawnAng) * spawnDist;
        const sz = Math.sin(spawnAng) * spawnDist;

        const player: ServerCombatant = {
          id: playerId,
          name: (msg.name || `Operative ${seq}`).trim().slice(0, 18) || `Operative ${seq}`,
          isBot: false,
          teamId,
          charId: CHARACTERS[msg.charId] ? msg.charId : 'vanguard',
          x: sx,
          y: 138,
          z: sz,
          yaw: 0,
          hp: 100,
          maxHp: 100,
          armor: 0,
          maxArmor: 100,
          weapon: 'pistol',
          alive: true,
          kills: 0,
          parachuting: true,
          chuteOpen: false,
          inVehicleId: null,
          crouching: false,
          abilityActive: false,
          moving: false,
          ws,
          lastShotAt: 0,
          abilityUntil: 0,
        };
        room.combatants.set(playerId, player);

        const humanPlayers = Array.from(room.combatants.values()).filter((c) => !c.isBot).length;
        const doors: DoorSnapshot[] = Array.from(room.doorOpen.entries()).map(([id, open]) => ({ id, open }));

        sendMsg(ws, {
          type: 'welcome',
          playerId,
          teamId,
          seed: room.seed,
          roomCode: room.code,
          mode: room.mode,
          humanPlayers,
          loot: Array.from(room.loot.values()),
          doors,
          snapshot: buildSnapshot(room),
        });
        broadcastRoom(room, { type: 'room_players', humanPlayers });
        return;
      }

      if (!joinedRoom || !playerId) return;
      const room = joinedRoom;
      const me = room.combatants.get(playerId);
      if (!me) return;

      if (msg.type === 'restart') {
        const newRoom = createRoom(room.code, msg.mode || room.mode);
        // Re-seat all connected humans from old room into fresh match? Keep simple: move requester into fresh room
        joinedRoom = newRoom;
        const teamId = assignTeamForHuman(newRoom);
        replaceBotSlotForHuman(newRoom, teamId);
        const sx = (newRoom.rand() - 0.5) * 90;
        const sz = (newRoom.rand() - 0.5) * 90;
        me.teamId = teamId;
        me.charId = CHARACTERS[msg.charId] ? msg.charId : me.charId;
        me.name = (msg.name || me.name).slice(0, 18);
        me.x = sx;
        me.y = 138;
        me.z = sz;
        me.hp = 100;
        me.armor = 0;
        me.weapon = 'pistol';
        me.alive = true;
        me.kills = 0;
        me.parachuting = true;
        me.chuteOpen = false;
        me.inVehicleId = null;
        me.abilityActive = false;
        newRoom.combatants.set(playerId, me);

        const doors: DoorSnapshot[] = Array.from(newRoom.doorOpen.entries()).map(([id, open]) => ({ id, open }));
        sendMsg(ws, {
          type: 'welcome',
          playerId,
          teamId,
          seed: newRoom.seed,
          roomCode: newRoom.code,
          mode: newRoom.mode,
          humanPlayers: 1,
          loot: Array.from(newRoom.loot.values()),
          doors,
          snapshot: buildSnapshot(newRoom),
        });
        return;
      }

      if (!me.alive) return;

      if (msg.type === 'state') {
        me.x = Math.max(-ISLAND_RADIUS, Math.min(ISLAND_RADIUS, msg.x));
        me.y = Math.max(-5, Math.min(220, msg.y));
        me.z = Math.max(-ISLAND_RADIUS, Math.min(ISLAND_RADIUS, msg.z));
        me.yaw = msg.yaw;
        me.weapon = WEAPONS[msg.weapon] ? msg.weapon : me.weapon;
        me.parachuting = msg.parachuting;
        me.chuteOpen = msg.chuteOpen;
        me.crouching = msg.crouching;
        me.moving = msg.moving;
        me.inVehicleId = msg.inVehicleId;
        return;
      }

      if (msg.type === 'toggle_door') {
        if (!room.doorOpen.has(msg.doorId)) return;
        const next = !(room.doorOpen.get(msg.doorId) ?? false);
        room.doorOpen.set(msg.doorId, next);
        broadcastRoom(room, { type: 'door_toggled', doorId: msg.doorId, open: next });
        return;
      }

      if (msg.type === 'pickup') {
        const item = room.loot.get(msg.lootId);
        if (!item || item.taken) return;
        if (Math.hypot(item.x - me.x, item.z - me.z) > 4.5) return;
        item.taken = true;
        if (item.kind === 'medkit') me.hp = Math.min(me.maxHp, me.hp + 60);
        else if (item.kind === 'bandage') me.hp = Math.min(me.maxHp, me.hp + 25);
        else if (item.kind === 'vest_lv2') me.armor = Math.min(me.maxArmor, Math.max(me.armor, 55));
        else if (item.kind === 'vest_lv3') me.armor = Math.min(me.maxArmor, Math.max(me.armor, 85));
        else if (item.kind === 'helmet') me.armor = Math.min(me.maxArmor, me.armor + 30);
        broadcastRoom(room, { type: 'loot_taken', lootId: item.id, byId: me.id });
        return;
      }

      if (msg.type === 'use_heal') {
        me.hp = Math.min(me.maxHp, me.hp + Math.max(0, Math.min(80, msg.amount)));
        return;
      }

      if (msg.type === 'use_armor') {
        me.armor = Math.min(me.maxArmor, me.armor + Math.max(0, Math.min(100, msg.amount)));
        return;
      }

      if (msg.type === 'trigger_ability') {
        const charDef = CHARACTERS[me.charId];
        me.abilityActive = true;
        me.abilityUntil = Date.now() + charDef.durationSec * 1000;
        if (me.charId === 'aegis') {
          me.armor = Math.min(me.maxArmor, me.armor + 40);
        }
        return;
      }

      if (msg.type === 'vehicle_action') {
        if (msg.action === 'enter' && msg.vehicleId) {
          const v = room.vehicles.get(msg.vehicleId);
          if (v && (!v.driverId || v.driverId === me.id) && Math.hypot(v.x - me.x, v.z - me.z) < 6) {
            v.driverId = me.id;
            me.inVehicleId = v.id;
          }
        } else if (msg.action === 'exit') {
          const v = me.inVehicleId ? room.vehicles.get(me.inVehicleId) : undefined;
          if (v && v.driverId === me.id) {
            v.driverId = null;
            v.speed = 0;
          }
          me.inVehicleId = null;
        } else if (msg.action === 'drive' && me.inVehicleId) {
          const v = room.vehicles.get(me.inVehicleId);
          if (v && v.driverId === me.id && msg.x !== undefined && msg.z !== undefined && msg.y !== undefined) {
            v.x = msg.x;
            v.y = msg.y;
            v.z = msg.z;
            v.yaw = msg.yaw ?? v.yaw;
            v.speed = msg.speed ?? 0;

            // Ramming collision damage against enemies!
            if (Math.abs(v.speed) > 9) {
              for (const target of room.combatants.values()) {
                if (!target.alive || target.teamId === me.teamId || target.inVehicleId || target.parachuting) continue;
                if (Math.hypot(target.x - v.x, target.z - v.z) < 2.2 && Math.abs(target.y - v.y) < 1.8) {
                  applyDamage(room, target, me, Math.min(75, Math.abs(v.speed) * 3.2), VEHICLE_DEFS[v.kind].name, false);
                }
              }
            }
          }
        }
        return;
      }

      if (msg.type === 'shoot') {
        const wDef = WEAPONS[msg.weapon] || WEAPONS.pistol;
        const wallDist = raycastWorldBlockingDist(
          room.world,
          room.doorOpen,
          msg.ox,
          msg.oy,
          msg.oz,
          msg.dx,
          msg.dy,
          msg.dz,
          wDef.range
        );
        let endDist = wallDist;

        if (msg.hitTargetId) {
          const target = room.combatants.get(msg.hitTargetId);
          if (target && target.alive && target.teamId !== me.teamId) {
            const distToTarget = msg.hitDist ?? Math.hypot(target.x - msg.ox, target.z - msg.oz);
            if (distToTarget <= wallDist + 0.65 && distToTarget <= wDef.range + 2) {
              endDist = distToTarget;
              applyDamage(room, target, me, wDef.damage, wDef.shortName, Boolean(msg.headshot));
            }
          }
        }

        broadcastRoom(room, {
          type: 'shot_fx',
          shooterId: me.id,
          ox: msg.ox,
          oy: msg.oy,
          oz: msg.oz,
          tx: msg.ox + msg.dx * endDist,
          ty: msg.oy + msg.dy * endDist,
          tz: msg.oz + msg.dz * endDist,
          weapon: wDef.id,
        });
      }
    });

    ws.on('close', () => {
      if (joinedRoom && playerId) {
        const c = joinedRoom.combatants.get(playerId);
        if (c) {
          if (c.inVehicleId) {
            const v = joinedRoom.vehicles.get(c.inVehicleId);
            if (v && v.driverId === c.id) {
              v.driverId = null;
              v.speed = 0;
            }
          }
          joinedRoom.combatants.delete(playerId);
          const humanPlayers = Array.from(joinedRoom.combatants.values()).filter((x) => !x.isBot).length;
          broadcastRoom(joinedRoom, { type: 'room_players', humanPlayers });
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/ws')) {
        return next();
      }
      try {
        const template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Apex Island Battle Royale server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap();
