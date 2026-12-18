import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CHARACTERS,
  VEHICLE_DEFS,
  WEAPONS,
  type CharacterId,
  type ClientMessage,
  type CombatantSnapshot,
  type GameMode,
  type KillFeedItem,
  type LootSnapshot,
  type MatchSnapshot,
  type ServerMessage,
  type VehicleSnapshot,
  type WeaponId,
} from '../shared/protocol';
import {
  ISLAND_RADIUS,
  PLAYER_HEIGHT,
  PLAYER_RADIUS,
  buildWorldLayout,
  raycastWorldBlockingDist,
  resolveHorizontalCollision,
  sampleSupportHeight,
  terrainHeight,
  type WorldLayout,
} from '../shared/worldSpec';
import { soundEngine } from './audio';
import {
  createLootMesh,
  createOperativeRig,
  createVehicleModel,
  type OperativeRig,
} from './models';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import { buildThreeWorld, type BuiltWorldMeshes } from './worldBuilder';

export interface PlayerHudState {
  connected: boolean;
  playerId: string;
  teamId: number;
  roomCode: string;
  mode: GameMode;
  humanPlayers: number;
  aliveCount: number;
  totalCount: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  kills: number;
  parachuting: boolean;
  chuteOpen: boolean;
  altitude: number;
  inVehicleKind: string | null;
  vehicleSpeedKmh: number;
  ads: boolean;
  crouching: boolean;
  reloading: boolean;
  slots: Array<{ weapon: WeaponId; mag: number } | null>;
  activeSlot: 0 | 1;
  ammoReserve: Record<'ammo_light' | 'ammo_heavy' | 'ammo_shells' | 'ammo_sniper', number>;
  medkits: number;
  bandages: number;
  abilityCooldownLeft: number;
  abilityActiveLeft: number;
  promptText: string | null;
  zonePhase: number;
  zoneTimerSec: number;
  zoneShrinking: boolean;
  outsideZone: boolean;
  hitmarkerAt: number;
  hitmarkerKilled: boolean;
  damageFlashAt: number;
  pointerLocked: boolean;
  phase: 'active' | 'ended';
  victory: boolean;
  eliminated: boolean;
  killFeed: KillFeedItem[];
  teammates: Array<{ id: string; name: string; hp: number; alive: boolean; x: number; z: number }>;
  minimapData: {
    px: number;
    pz: number;
    pyaw: number;
    zoneCx: number;
    zoneCz: number;
    zoneRadius: number;
    targetCx: number;
    targetCz: number;
    targetRadius: number;
    buildings: Array<{ x: number; z: number; w: number; d: number; name: string }>;
    vehicles: Array<{ x: number; z: number; kind: string }>;
    enemiesRevealed: Array<{ x: number; z: number }>;
    teammates: Array<{ x: number; z: number; alive: boolean }>;
  };
}

interface TracerFX {
  mesh: THREE.Line;
  expiresAt: number;
}

interface RemoteVisual {
  rig: OperativeRig;
  targetPos: THREE.Vector3;
  targetYaw: number;
  lastWeapon: WeaponId;
  snap: CombatantSnapshot;
}

interface VehicleVisual {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  snap: VehicleSnapshot;
  targetPos: THREE.Vector3;
  targetYaw: number;
}

interface LootVisual {
  data: LootSnapshot;
  mesh: THREE.Group;
}

export class BattleRoyale3D {
  private container: HTMLElement;
  private onHud: (hud: PlayerHudState) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private textures!: ProceduralTextureSet;
  private worldMeshes: BuiltWorldMeshes | null = null;
  private worldLayout: WorldLayout | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private isSoftwareGl = false;
  private disposed = false;
  private rafId = 0;
  private lastFrameMs = performance.now();
  private lastNetSyncMs = 0;
  private lastHudMs = 0;

  private ws: WebSocket | null = null;
  private playerId = '';
  private teamId = 1;
  private roomCode = 'APEX-1';
  private mode: GameMode = 'solo';
  private charId: CharacterId = 'vanguard';
  private playerName = 'Operative';
  private humanPlayers = 1;

  // Local simulation state
  private px = 0;
  private py = 138;
  private pz = 0;
  private vy = 0;
  private yaw = 0;
  private pitch = -0.18;
  private grounded = false;
  private parachuting = true;
  private chuteOpen = false;
  private crouching = false;
  private ads = false;
  private hp = 100;
  private armor = 0;
  private kills = 0;
  private alive = true;
  private inVehicleId: string | null = null;
  private vehicleSpeed = 0;
  private vehicleYaw = 0;

  // Inventory
  private slots: Array<{ weapon: WeaponId; mag: number } | null> = [
    { weapon: 'pistol', mag: WEAPONS.pistol.magSize },
    null,
  ];
  private activeSlot: 0 | 1 = 0;
  private ammoReserve: Record<'ammo_light' | 'ammo_heavy' | 'ammo_shells' | 'ammo_sniper', number> = {
    ammo_light: 45,
    ammo_heavy: 0,
    ammo_shells: 0,
    ammo_sniper: 0,
  };
  private medkits = 1;
  private bandages = 2;
  private reloadingUntil = 0;
  private lastShotMs = 0;
  private abilityReadyAt = 0;
  private abilityUntil = 0;

  // Feedback
  private hitmarkerAt = 0;
  private hitmarkerKilled = false;
  private damageFlashAt = 0;
  private killFeed: KillFeedItem[] = [];
  private matchPhase: 'active' | 'ended' = 'active';
  private winnerTeamId: number | null = null;
  private latestSnapshot: MatchSnapshot | null = null;

  // Entities
  private localRig: OperativeRig | null = null;
  private remotes = new Map<string, RemoteVisual>();
  private vehicles = new Map<string, VehicleVisual>();
  private loots = new Map<string, LootVisual>();
  private doorOpenMap = new Map<string, boolean>();
  private tracers: TracerFX[] = [];

  // Input state
  private keys = new Set<string>();
  private touchMove = { x: 0, z: 0 };
  private firingHeld = false;
  private pointerLocked = false;

  // Pre-allocated scratch math objects
  private _v1 = new THREE.Vector3();
  private _v2 = new THREE.Vector3();
  private _camLook = new THREE.Vector3();
  private _rayOrigin = new THREE.Vector3();
  private _rayDir = new THREE.Vector3();
  private _raycaster = new THREE.Raycaster();

  constructor(container: HTMLElement, onHud: (hud: PlayerHudState) => void) {
    this.container = container;
    this.onHud = onHud;
    this.initRenderer();
    this.bindInputs();
    this.startLoop();
  }

  private initRenderer() {
    const canvas = document.createElement('canvas');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    this.container.appendChild(canvas);

    // Detect software WebGL renderer before constructing WebGLRenderer
    const probe = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (probe) {
      const dbg = probe.getExtension('WEBGL_debug_renderer_info');
      const rName = dbg ? String(probe.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      if (/SwiftShader|llvmpipe|softpipe|Software Rasterizer|Microsoft Basic Render/i.test(rName)) {
        this.isSoftwareGl = true;
      }
    }

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xb8d8f0, 0.0022);

    this.camera = new THREE.PerspectiveCamera(
      68,
      (this.container.clientWidth || window.innerWidth) / (this.container.clientHeight || window.innerHeight),
      0.15,
      900
    );

    // Environment reflections for realistic PBR paint/metal/water
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Outdoor Daylight: Warm Sun + Cool Sky Hemisphere
    const hemi = new THREE.HemisphereLight(0xcbeafe, 0x5c5338, 0.72);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff5e0, 1.85);
    this.sunLight.position.set(60, 110, 45);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 260;
    const d = 75;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
  }

  private bindInputs() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (!this.pointerLocked) {
      this.firingHeld = false;
      this.ads = false;
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    if (e.target === this.renderer.domElement) e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys.add(e.code);
    if (e.code === 'Space') this.triggerJump();
    else if (e.code === 'KeyE') this.triggerInteract();
    else if (e.code === 'KeyF') this.triggerVehicle();
    else if (e.code === 'KeyR') this.triggerReload();
    else if (e.code === 'KeyH') this.triggerHeal();
    else if (e.code === 'KeyQ') this.triggerAbility();
    else if (e.code === 'KeyC') this.crouching = !this.crouching;
    else if (e.code === 'Digit1') this.switchSlot(0);
    else if (e.code === 'Digit2') this.switchSlot(1);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent) => {
    if (!this.pointerLocked) return;
    const sens = this.ads ? 0.0014 : 0.0024;
    this.yaw -= e.movementX * sens;
    this.pitch = Math.max(-1.15, Math.min(0.85, this.pitch - e.movementY * sens));
  };

  private onMouseDown = (e: MouseEvent) => {
    if (e.target !== this.renderer.domElement) return;
    if (!this.pointerLocked && this.alive && this.matchPhase === 'active') {
      this.renderer.domElement.requestPointerLock?.();
    }
    if (e.button === 0) {
      this.firingHeld = true;
    } else if (e.button === 2) {
      this.ads = true;
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) this.firingHeld = false;
    else if (e.button === 2) this.ads = false;
  };

  public requestLock() {
    this.renderer.domElement.requestPointerLock?.();
  }

  public setTouchMove(vx: number, vz: number) {
    this.touchMove.x = vx;
    this.touchMove.z = vz;
  }

  public addLookDelta(dx: number, dy: number) {
    const sens = this.ads ? 0.003 : 0.0052;
    this.yaw -= dx * sens;
    this.pitch = Math.max(-1.15, Math.min(0.85, this.pitch - dy * sens));
  }

  public setFiring(firing: boolean) {
    this.firingHeld = firing;
  }

  public toggleAds() {
    this.ads = !this.ads;
  }

  public switchSlot(idx: 0 | 1) {
    if (!this.slots[idx]) return;
    this.activeSlot = idx;
    this.reloadingUntil = 0;
    this.localRig?.setWeaponColor(this.slots[idx]!.weapon);
  }

  public connectAndStart(opts: {
    roomCode: string;
    mode: GameMode;
    name: string;
    charId: CharacterId;
  }) {
    this.roomCode = opts.roomCode;
    this.mode = opts.mode;
    this.playerName = opts.name;
    this.charId = opts.charId;

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      this.send({
        type: 'join',
        roomCode: opts.roomCode,
        mode: opts.mode,
        name: opts.name,
        charId: opts.charId,
      });
    };

    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data) as ServerMessage;
      this.handleServerMessage(msg);
    };
  }

  public restartMatch(opts: { mode: GameMode; charId: CharacterId; name: string }) {
    this.mode = opts.mode;
    this.charId = opts.charId;
    this.playerName = opts.name;
    this.send({
      type: 'restart',
      mode: opts.mode,
      charId: opts.charId,
      name: opts.name,
    });
  }

  private send(msg: ClientMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private clearDynamicEntities() {
    if (this.localRig) {
      this.scene.remove(this.localRig.root);
      this.localRig = null;
    }
    for (const r of this.remotes.values()) this.scene.remove(r.rig.root);
    this.remotes.clear();
    for (const v of this.vehicles.values()) this.scene.remove(v.group);
    this.vehicles.clear();
    for (const l of this.loots.values()) this.scene.remove(l.mesh);
    this.loots.clear();
    for (const t of this.tracers) this.scene.remove(t.mesh);
    this.tracers = [];
  }

  private handleServerMessage(msg: ServerMessage) {
    if (msg.type === 'welcome') {
      this.clearDynamicEntities();
      if (this.worldMeshes) {
        this.scene.remove(this.worldMeshes.group);
        this.worldMeshes.dispose();
      }

      this.playerId = msg.playerId;
      this.teamId = msg.teamId;
      this.roomCode = msg.roomCode;
      this.mode = msg.mode;
      this.humanPlayers = msg.humanPlayers;
      this.killFeed = [];
      this.matchPhase = 'active';
      this.winnerTeamId = null;

      // Reset local inventory
      this.slots = [{ weapon: 'pistol', mag: WEAPONS.pistol.magSize }, null];
      this.activeSlot = 0;
      this.ammoReserve = { ammo_light: 45, ammo_heavy: 0, ammo_shells: 0, ammo_sniper: 0 };
      this.medkits = 1;
      this.bandages = 2;
      this.reloadingUntil = 0;
      this.abilityReadyAt = 0;
      this.abilityUntil = 0;

      // Build deterministic 3D island & all 18 enterable buildings
      const layout = buildWorldLayout(msg.seed);
      this.worldLayout = layout;
      this.worldMeshes = buildThreeWorld(layout, this.textures);
      this.scene.add(this.worldMeshes.group);

      // Sync door states
      this.doorOpenMap.clear();
      for (const d of msg.doors) {
        this.doorOpenMap.set(d.id, d.open);
        const h = this.worldMeshes.doorHandles.get(d.id);
        if (h) {
          h.open = d.open;
          h.currentAngle = d.open ? h.spec.openAngle : h.spec.closedAngle;
          h.pivot.rotation.y = h.currentAngle;
        }
      }

      // Spawn loot meshes inside buildings
      for (const l of msg.loot) {
        if (l.taken) continue;
        const mesh = createLootMesh(l.kind);
        mesh.position.set(l.x, l.y, l.z);
        this.scene.add(mesh);
        this.loots.set(l.id, { data: l, mesh });
      }

      // Create local player rig
      const meSnap = msg.snapshot.combatants.find((c) => c.id === this.playerId);
      this.px = meSnap?.x ?? 0;
      this.py = meSnap?.y ?? 138;
      this.pz = meSnap?.z ?? 0;
      this.vy = 0;
      this.hp = 100;
      this.armor = 0;
      this.kills = 0;
      this.alive = true;
      this.parachuting = true;
      this.chuteOpen = false;
      this.inVehicleId = null;

      this.localRig = createOperativeRig(this.charId, true, this.playerId);
      this.localRig.hitCylinder.layers.set(2); // Do not raycast self
      this.localRig.setWeaponColor('pistol');
      this.scene.add(this.localRig.root);

      this.applySnapshot(msg.snapshot);

      if (!this.isSoftwareGl) {
        this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
      }
      return;
    }

    if (msg.type === 'snapshot') {
      this.applySnapshot(msg.snapshot);
      return;
    }

    if (msg.type === 'room_players') {
      this.humanPlayers = msg.humanPlayers;
      return;
    }

    if (msg.type === 'door_toggled') {
      this.doorOpenMap.set(msg.doorId, msg.open);
      const h = this.worldMeshes?.doorHandles.get(msg.doorId);
      if (h) {
        h.open = msg.open;
        soundEngine.playDoor();
      }
      return;
    }

    if (msg.type === 'loot_taken') {
      const lv = this.loots.get(msg.lootId);
      if (lv) {
        this.scene.remove(lv.mesh);
        this.loots.delete(msg.lootId);
      }
      return;
    }

    if (msg.type === 'shot_fx') {
      this.spawnTracer(msg.ox, msg.oy, msg.oz, msg.tx, msg.ty, msg.tz, msg.weapon);
      if (msg.shooterId !== this.playerId) {
        const d = Math.hypot(msg.ox - this.px, msg.oz - this.pz);
        if (d < 95) soundEngine.playShot(msg.weapon, d);
      }
      return;
    }

    if (msg.type === 'damage_event') {
      if (msg.attackerId === this.playerId) {
        this.hitmarkerAt = performance.now();
        this.hitmarkerKilled = msg.killed;
        soundEngine.playHitmarker(msg.killed);
      }
      if (msg.victimId === this.playerId) {
        this.damageFlashAt = performance.now();
      }
      return;
    }

    if (msg.type === 'kill_feed') {
      this.killFeed = [msg.item, ...this.killFeed].slice(0, 5);
    }
  }

  private applySnapshot(snap: MatchSnapshot) {
    this.latestSnapshot = snap;
    this.matchPhase = snap.phase;
    this.winnerTeamId = snap.winnerTeamId;

    // Update local authoritative stats
    const me = snap.combatants.find((c) => c.id === this.playerId);
    if (me) {
      this.hp = me.hp;
      this.armor = me.armor;
      this.kills = me.kills;
      this.alive = me.alive;
    }

    // Update Safe Zone 3D dome
    if (this.worldMeshes) {
      const sz = snap.safeZone;
      this.worldMeshes.safeZoneMesh.position.x = sz.cx;
      this.worldMeshes.safeZoneMesh.position.z = sz.cz;
      this.worldMeshes.safeZoneMesh.scale.set(sz.radius, 1, sz.radius);
    }

    // Sync vehicles
    for (const v of snap.vehicles) {
      let vv = this.vehicles.get(v.id);
      if (!vv) {
        const model = createVehicleModel(v.kind);
        model.group.position.set(v.x, v.y, v.z);
        model.group.rotation.y = v.yaw;
        this.scene.add(model.group);
        vv = {
          group: model.group,
          wheels: model.wheels,
          snap: v,
          targetPos: new THREE.Vector3(v.x, v.y, v.z),
          targetYaw: v.yaw,
        };
        this.vehicles.set(v.id, vv);
      } else {
        vv.snap = v;
        if (v.driverId !== this.playerId) {
          vv.targetPos.set(v.x, v.y, v.z);
          vv.targetYaw = v.yaw;
        }
      }
    }

    // Sync remote combatants (humans + bots)
    const seen = new Set<string>();
    for (const c of snap.combatants) {
      if (c.id === this.playerId) continue;
      seen.add(c.id);

      let rv = this.remotes.get(c.id);
      if (!rv) {
        const rig = createOperativeRig(c.charId, c.teamId === this.teamId, c.id);
        rig.root.position.set(c.x, c.y, c.z);
        rig.setWeaponColor(c.weapon);
        this.scene.add(rig.root);
        rv = {
          rig,
          targetPos: new THREE.Vector3(c.x, c.y, c.z),
          targetYaw: c.yaw,
          lastWeapon: c.weapon,
          snap: c,
        };
        this.remotes.set(c.id, rv);
      } else {
        rv.snap = c;
        rv.targetPos.set(c.x, c.y, c.z);
        rv.targetYaw = c.yaw;
        if (rv.lastWeapon !== c.weapon) {
          rv.lastWeapon = c.weapon;
          rv.rig.setWeaponColor(c.weapon);
        }
      }

      rv.rig.root.visible = c.alive && !c.inVehicleId;
      rv.rig.hitCylinder.visible = c.alive;
      rv.rig.chuteGroup.visible = c.alive && c.parachuting && c.chuteOpen;
      rv.rig.shieldAura.visible = c.alive && c.abilityActive;
    }

    for (const [id, rv] of this.remotes.entries()) {
      if (!seen.has(id)) {
        this.scene.remove(rv.rig.root);
        this.remotes.delete(id);
      }
    }
  }

  private spawnTracer(
    ox: number,
    oy: number,
    oz: number,
    tx: number,
    ty: number,
    tz: number,
    weapon: WeaponId
  ) {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(ox, oy, oz),
      new THREE.Vector3(tx, ty, tz),
    ]);
    const mat = new THREE.LineBasicMaterial({
      color: weapon === 'sniper' ? 0xfef08a : 0xfb923c,
      transparent: true,
      opacity: 0.9,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ mesh: line, expiresAt: performance.now() + 85 });
  }

  public triggerJump() {
    if (!this.alive || this.inVehicleId) return;
    if (this.parachuting) {
      if (!this.chuteOpen) this.chuteOpen = true;
      return;
    }
    if (!this.grounded || !this.worldLayout) return;

    // Check if facing a window opening -> Window Vault boost!
    let vaulted = false;
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    for (const win of this.worldLayout.windows) {
      const dist = Math.hypot(win.cx - this.px, win.cz - this.pz);
      if (dist < 1.65 && Math.abs(this.py - (win.sillY - 0.92)) < 0.75) {
        this.px += fx * 1.45;
        this.pz += fz * 1.45;
        this.vy = 7.4;
        this.grounded = false;
        vaulted = true;
        break;
      }
    }
    if (!vaulted) {
      this.vy = 7.6;
      this.grounded = false;
    }
  }

  public triggerInteract() {
    if (!this.alive || !this.worldLayout || this.parachuting) return;

    // Priority 1: Pick up nearest loot item within 3.2m
    let bestLoot: LootVisual | null = null;
    let bestDist = 3.2;
    for (const lv of this.loots.values()) {
      const d = Math.hypot(lv.data.x - this.px, lv.data.z - this.pz);
      if (d < bestDist && Math.abs(lv.data.y - this.py) < 2.2) {
        bestDist = d;
        bestLoot = lv;
      }
    }
    if (bestLoot) {
      this.applyLocalLootPickup(bestLoot.data);
      this.send({ type: 'pickup', lootId: bestLoot.data.id });
      soundEngine.playPickup();
      return;
    }

    // Priority 2: Open / Close nearest door within 3.0m
    let bestDoorId: string | null = null;
    let bestDoorDist = 3.0;
    for (const d of this.worldLayout.doors) {
      const cx = d.hingeX + Math.cos(d.closedAngle) * d.width * 0.5;
      const cz = d.hingeZ - Math.sin(d.closedAngle) * d.width * 0.5;
      const dist = Math.hypot(cx - this.px, cz - this.pz);
      if (dist < bestDoorDist && Math.abs(d.baseY - this.py) < 2.0) {
        bestDoorDist = dist;
        bestDoorId = d.id;
      }
    }
    if (bestDoorId) {
      this.send({ type: 'toggle_door', doorId: bestDoorId });
    }
  }

  private applyLocalLootPickup(item: LootSnapshot) {
    const k = item.kind;
    if (k === 'ar' || k === 'smg' || k === 'shotgun' || k === 'sniper' || k === 'pistol') {
      const wDef = WEAPONS[k];
      if (!this.slots[1]) {
        this.slots[1] = { weapon: k, mag: wDef.magSize };
        this.activeSlot = 1;
      } else {
        this.slots[this.activeSlot] = { weapon: k, mag: wDef.magSize };
      }
      this.ammoReserve[wDef.ammoType] += wDef.magSize * 2;
      this.localRig?.setWeaponColor(k);
    } else if (k === 'ammo_light') this.ammoReserve.ammo_light += 45;
    else if (k === 'ammo_heavy') this.ammoReserve.ammo_heavy += 40;
    else if (k === 'ammo_shells') this.ammoReserve.ammo_shells += 16;
    else if (k === 'ammo_sniper') this.ammoReserve.ammo_sniper += 10;
    else if (k === 'medkit') this.medkits += 1;
    else if (k === 'bandage') this.bandages += 1;
    else if (k === 'vest_lv2') this.armor = Math.max(this.armor, 55);
    else if (k === 'vest_lv3') this.armor = Math.max(this.armor, 85);
    else if (k === 'helmet') this.armor = Math.min(100, this.armor + 30);
  }

  public triggerVehicle() {
    if (!this.alive || this.parachuting) return;
    if (this.inVehicleId) {
      const v = this.vehicles.get(this.inVehicleId);
      if (v) {
        this.px = v.group.position.x + Math.cos(this.vehicleYaw) * 2.5;
        this.pz = v.group.position.z - Math.sin(this.vehicleYaw) * 2.5;
        this.py = terrainHeight(this.px, this.pz);
      }
      this.inVehicleId = null;
      this.vehicleSpeed = 0;
      this.send({ type: 'vehicle_action', action: 'exit' });
      return;
    }

    let bestV: VehicleVisual | null = null;
    let bestD = 4.5;
    for (const v of this.vehicles.values()) {
      if (v.snap.driverId && v.snap.driverId !== this.playerId) continue;
      const d = Math.hypot(v.group.position.x - this.px, v.group.position.z - this.pz);
      if (d < bestD) {
        bestD = d;
        bestV = v;
      }
    }
    if (bestV) {
      this.inVehicleId = bestV.snap.id;
      this.vehicleYaw = bestV.group.rotation.y;
      this.vehicleSpeed = 0;
      this.ads = false;
      this.send({ type: 'vehicle_action', action: 'enter', vehicleId: bestV.snap.id });
    }
  }

  public triggerReload() {
    const slot = this.slots[this.activeSlot];
    if (!slot || this.reloadingUntil > 0) return;
    const def = WEAPONS[slot.weapon];
    if (slot.mag >= def.magSize || this.ammoReserve[def.ammoType] <= 0) return;
    const fast = this.charId === 'vanguard' && performance.now() < this.abilityUntil;
    this.reloadingUntil = performance.now() + def.reloadMs * (fast ? 0.55 : 1);
    soundEngine.playReload();
  }

  public triggerHeal() {
    if (!this.alive || this.hp >= 100) return;
    if (this.medkits > 0) {
      this.medkits -= 1;
      this.send({ type: 'use_heal', amount: 60 });
      soundEngine.playPickup();
    } else if (this.bandages > 0) {
      this.bandages -= 1;
      this.send({ type: 'use_heal', amount: 25 });
      soundEngine.playPickup();
    }
  }

  public triggerAbility() {
    const now = performance.now();
    if (!this.alive || now < this.abilityReadyAt) return;
    const def = CHARACTERS[this.charId];
    this.abilityUntil = now + def.durationSec * 1000;
    this.abilityReadyAt = now + def.cooldownSec * 1000;
    this.send({ type: 'trigger_ability', charId: this.charId });
    soundEngine.playAbility();
  }

  private tryFire(now: number) {
    if (!this.firingHeld || !this.alive || this.parachuting || this.inVehicleId) return;
    const slot = this.slots[this.activeSlot];
    if (!slot) return;
    const def = WEAPONS[slot.weapon];
    if (now < this.reloadingUntil || now - this.lastShotMs < def.fireIntervalMs) return;

    if (slot.mag <= 0) {
      this.triggerReload();
      return;
    }

    slot.mag -= 1;
    this.lastShotMs = now;
    soundEngine.playShot(def.id, 0);

    // Raycast from camera center crosshair through world
    const hitMeshes: THREE.Object3D[] = [];
    for (const rv of this.remotes.values()) {
      if (rv.snap.alive && rv.snap.teamId !== this.teamId) {
        hitMeshes.push(rv.rig.hitCylinder);
      }
    }

    for (let p = 0; p < def.pellets; p++) {
      this._raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
      this._rayOrigin.copy(this._raycaster.ray.origin);
      this._rayDir.copy(this._raycaster.ray.direction);

      const spread = def.spread * (this.ads ? 0.42 : 1.0);
      this._rayDir.x += (Math.random() - 0.5) * spread;
      this._rayDir.y += (Math.random() - 0.5) * spread;
      this._rayDir.z += (Math.random() - 0.5) * spread;
      this._rayDir.normalize();

      this._raycaster.set(this._rayOrigin, this._rayDir);
      this._raycaster.far = def.range;

      const hits = this._raycaster.intersectObjects(hitMeshes, false);
      let wallDist = def.range;
      if (this.worldLayout) {
        wallDist = raycastWorldBlockingDist(
          this.worldLayout,
          this.doorOpenMap,
          this._rayOrigin.x,
          this._rayOrigin.y,
          this._rayOrigin.z,
          this._rayDir.x,
          this._rayDir.y,
          this._rayDir.z,
          def.range
        );
      }

      let hitTargetId: string | undefined;
      let hitDist: number | undefined;
      let headshot = false;
      if (hits.length > 0 && hits[0].distance <= wallDist + 0.35) {
        hitTargetId = hits[0].object.userData.combatantId as string;
        hitDist = hits[0].distance;
        const target = this.remotes.get(hitTargetId);
        if (target && hits[0].point.y > target.rig.root.position.y + 1.38) {
          headshot = true;
        }
      }

      this.send({
        type: 'shoot',
        ox: this._rayOrigin.x,
        oy: this._rayOrigin.y,
        oz: this._rayOrigin.z,
        dx: this._rayDir.x,
        dy: this._rayDir.y,
        dz: this._rayDir.z,
        weapon: def.id,
        hitTargetId,
        hitDist,
        headshot,
      });
    }

    // Subtle recoil kick
    this.pitch = Math.min(0.85, this.pitch + (def.id === 'sniper' ? 0.045 : 0.01));
  }

  private stepSimulation(dt: number, now: number) {
    // Reload completion
    if (this.reloadingUntil > 0 && now >= this.reloadingUntil) {
      this.reloadingUntil = 0;
      const slot = this.slots[this.activeSlot];
      if (slot) {
        const def = WEAPONS[slot.weapon];
        const need = def.magSize - slot.mag;
        const take = Math.min(need, this.ammoReserve[def.ammoType]);
        slot.mag += take;
        this.ammoReserve[def.ammoType] -= take;
      }
    }

    // Door smooth hinge animation
    if (this.worldMeshes) {
      for (const h of this.worldMeshes.doorHandles.values()) {
        const target = h.open ? h.spec.openAngle : h.spec.closedAngle;
        h.currentAngle += (target - h.currentAngle) * Math.min(1, dt * 10);
        h.pivot.rotation.y = h.currentAngle;
      }
      // Gentle water shimmer
      this.worldMeshes.waterMesh.position.y = -0.35 + Math.sin(now * 0.0014) * 0.06;
    }

    // Input axes
    let moveForward = 0;
    let moveRight = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;
    moveForward += this.touchMove.z;
    moveRight += this.touchMove.x;

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    let moving = false;

    if (this.alive && this.worldLayout) {
      if (this.parachuting) {
        // Parachute descent & horizontal glide
        if (this.py < 52) this.chuteOpen = true;
        const diving = this.keys.has('ShiftLeft') && !this.chuteOpen;
        const fallRate = this.chuteOpen ? 9.2 : diving ? 26 : 16;
        this.py -= fallRate * dt;

        const glideSpeed = this.chuteOpen ? 16 : 21;
        const mx = fwdX * Math.max(0.25, moveForward) + rightX * moveRight;
        const mz = fwdZ * Math.max(0.25, moveForward) + rightZ * moveRight;
        const len = Math.hypot(mx, mz) || 1;
        this.px += (mx / len) * glideSpeed * dt;
        this.pz += (mz / len) * glideSpeed * dt;

        const r = Math.hypot(this.px, this.pz);
        if (r > ISLAND_RADIUS - 12) {
          this.px *= (ISLAND_RADIUS - 12) / r;
          this.pz *= (ISLAND_RADIUS - 12) / r;
        }

        const ground = sampleSupportHeight(this.worldLayout, this.px, this.pz, this.py);
        if (this.py <= ground + 0.08) {
          this.py = ground;
          this.parachuting = false;
          this.chuteOpen = false;
          this.grounded = true;
        }
      } else if (this.inVehicleId) {
        // Vehicle Driving Physics
        const vv = this.vehicles.get(this.inVehicleId);
        if (vv) {
          const vDef = VEHICLE_DEFS[vv.snap.kind];
          if (moveForward > 0.1) this.vehicleSpeed += vDef.accel * dt;
          else if (moveForward < -0.1) this.vehicleSpeed -= vDef.accel * 0.85 * dt;
          else this.vehicleSpeed *= Math.pow(0.25, dt);

          this.vehicleSpeed = Math.max(-vDef.maxSpeed * 0.45, Math.min(vDef.maxSpeed, this.vehicleSpeed));

          if (Math.abs(this.vehicleSpeed) > 0.5) {
            const steerDir = this.vehicleSpeed >= 0 ? 1 : -1;
            this.vehicleYaw -= moveRight * vDef.turnSpeed * steerDir * dt;
          }

          const vx = Math.sin(this.vehicleYaw) * this.vehicleSpeed * dt;
          const vz = Math.cos(this.vehicleYaw) * this.vehicleSpeed * dt;
          const res = resolveHorizontalCollision(
            this.worldLayout,
            this.doorOpenMap,
            vv.group.position.x + vx,
            vv.group.position.y,
            vv.group.position.z + vz,
            vDef.radius,
            1.7
          );
          if (Math.hypot(res.x - (vv.group.position.x + vx), res.z - (vv.group.position.z + vz)) > 0.15) {
            this.vehicleSpeed *= 0.4;
          }

          const vy = terrainHeight(res.x, res.z);
          vv.group.position.set(res.x, vy, res.z);
          vv.group.rotation.y = this.vehicleYaw;
          for (const w of vv.wheels) {
            w.rotation.x += (this.vehicleSpeed * dt) / 0.42;
          }

          this.px = res.x;
          this.py = vy + 0.5;
          this.pz = res.z;

          this.send({
            type: 'vehicle_action',
            action: 'drive',
            vehicleId: this.inVehicleId,
            x: res.x,
            y: vy,
            z: res.z,
            yaw: this.vehicleYaw,
            speed: this.vehicleSpeed,
          });
        }
      } else {
        // On-Foot Movement + Indoor / Stair / Door Collision Physics
        const sprinting = this.keys.has('ShiftLeft') && !this.ads && !this.crouching;
        const speedBoost = this.charId === 'vanguard' && now < this.abilityUntil ? 1.35 : 1.0;
        const speed = (this.crouching ? 3.5 : sprinting ? 8.3 : 6.1) * speedBoost;

        const mx = fwdX * moveForward + rightX * moveRight;
        const mz = fwdZ * moveForward + rightZ * moveRight;
        const len = Math.hypot(mx, mz);
        if (len > 0.05) {
          moving = true;
          const stepX = (mx / len) * speed * dt;
          const stepZ = (mz / len) * speed * dt;
          const res = resolveHorizontalCollision(
            this.worldLayout,
            this.doorOpenMap,
            this.px + stepX,
            this.py,
            this.pz + stepZ,
            PLAYER_RADIUS,
            this.crouching ? 1.2 : PLAYER_HEIGHT
          );
          this.px = res.x;
          this.pz = res.z;
        }

        // Gravity & Stairs / Upper Floors
        const supportY = sampleSupportHeight(this.worldLayout, this.px, this.pz, this.py);
        if (this.py > supportY + 0.04 || this.vy > 0) {
          this.vy -= 21 * dt;
          this.py += this.vy * dt;
          if (this.py <= supportY) {
            this.py = supportY;
            this.vy = 0;
            this.grounded = true;
          } else {
            this.grounded = false;
          }
        } else {
          this.py = supportY;
          this.vy = 0;
          this.grounded = true;
        }

        this.tryFire(now);
      }
    }

    // Animate local rig
    if (this.localRig) {
      this.localRig.root.visible = this.alive && !this.inVehicleId;
      this.localRig.root.position.set(this.px, this.py, this.pz);
      this.localRig.root.rotation.y = this.yaw + Math.PI;
      this.localRig.chuteGroup.visible = this.parachuting && this.chuteOpen;
      this.localRig.shieldAura.visible = now < this.abilityUntil;
      this.localRig.body.position.y = this.crouching ? -0.35 : 0;

      const stride = moving && !this.parachuting ? Math.sin(now * 0.013) * 0.55 : 0;
      this.localRig.leftLeg.rotation.x = stride;
      this.localRig.rightLeg.rotation.x = -stride;
    }

    // Interpolate remote operatives & vehicles
    const alpha = Math.min(1, dt * 11);
    for (const rv of this.remotes.values()) {
      rv.rig.root.position.lerp(rv.targetPos, alpha);
      rv.rig.root.rotation.y = rv.targetYaw;
      const stride = rv.snap.moving && !rv.snap.parachuting ? Math.sin(now * 0.012) * 0.5 : 0;
      rv.rig.leftLeg.rotation.x = stride;
      rv.rig.rightLeg.rotation.x = -stride;
    }

    for (const vv of this.vehicles.values()) {
      if (vv.snap.driverId !== this.playerId) {
        vv.group.position.lerp(vv.targetPos, alpha);
        vv.group.rotation.y = vv.targetYaw;
        for (const w of vv.wheels) {
          w.rotation.x += (vv.snap.speed * dt) / 0.42;
        }
      }
    }

    // Spin loot items slightly for clear indoor visibility
    for (const lv of this.loots.values()) {
      lv.mesh.rotation.y += dt * 1.6;
    }

    // Expire tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      if (now >= this.tracers[i].expiresAt) {
        const t = this.tracers[i];
        this.scene.remove(t.mesh);
        t.mesh.geometry.dispose();
        (t.mesh.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      }
    }

    // Update Third-Person Camera (Over-the-shoulder aiming / Driving / Parachute)
    const activeWep = this.slots[this.activeSlot]?.weapon ?? 'pistol';
    const targetFov = this.ads ? 68 / WEAPONS[activeWep].adsZoom : this.inVehicleId ? 76 : 68;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 14);
      this.camera.updateProjectionMatrix();
    }

    const camDist = this.parachuting ? 6.8 : this.inVehicleId ? 7.6 : this.ads ? 2.1 : 3.9;
    const camHeight = this.parachuting ? 2.6 : this.inVehicleId ? 2.6 : this.crouching ? 1.35 : 1.78;
    const shoulder = this.parachuting || this.inVehicleId ? 0 : this.ads ? 0.62 : 0.52;

    this._v1.set(
      this.px + rightX * shoulder - fwdX * camDist * Math.cos(this.pitch),
      this.py + camHeight - Math.sin(this.pitch) * camDist,
      this.pz + rightZ * shoulder - fwdZ * camDist * Math.cos(this.pitch)
    );
    // Keep camera above terrain
    const camGround = terrainHeight(this._v1.x, this._v1.z) + 0.45;
    if (this._v1.y < camGround) this._v1.y = camGround;
    this.camera.position.copy(this._v1);

    this._camLook.set(
      this.px + rightX * shoulder + fwdX * 14,
      this.py + camHeight + Math.sin(this.pitch) * 14,
      this.pz + rightZ * shoulder + fwdZ * 14
    );
    this.camera.lookAt(this._camLook);

    // Move directional shadow frustum with player
    this.sunLight.position.set(this.px + 55, this.py + 95, this.pz + 40);
    this.sunLight.target.position.set(this.px, this.py, this.pz);
    this.sunLight.target.updateMatrixWorld();

    // Send network state at 20Hz
    if (now - this.lastNetSyncMs >= 50 && this.alive) {
      this.lastNetSyncMs = now;
      this.send({
        type: 'state',
        x: this.px,
        y: this.py,
        z: this.pz,
        yaw: this.yaw + Math.PI,
        weapon: activeWep,
        parachuting: this.parachuting,
        chuteOpen: this.chuteOpen,
        crouching: this.crouching,
        moving,
        abilityActive: now < this.abilityUntil,
        inVehicleId: this.inVehicleId,
      });
    }

    // Emit React HUD snapshot at ~15Hz
    if (now - this.lastHudMs >= 66) {
      this.lastHudMs = now;
      this.emitHud(now);
    }
  }

  private emitHud(now: number) {
    let promptText: string | null = null;
    if (this.alive && !this.parachuting && !this.inVehicleId && this.worldLayout) {
      // Check loot prompt
      for (const lv of this.loots.values()) {
        if (Math.hypot(lv.data.x - this.px, lv.data.z - this.pz) < 3.0 && Math.abs(lv.data.y - this.py) < 2.2) {
          promptText = `[E] Take ${lv.data.label}`;
          break;
        }
      }
      // Check vehicle prompt
      if (!promptText) {
        for (const v of this.vehicles.values()) {
          if (!v.snap.driverId && Math.hypot(v.group.position.x - this.px, v.group.position.z - this.pz) < 4.2) {
            promptText = `[F] Drive ${VEHICLE_DEFS[v.snap.kind].name}`;
            break;
          }
        }
      }
      // Check door prompt
      if (!promptText) {
        for (const d of this.worldLayout.doors) {
          const cx = d.hingeX + Math.cos(d.closedAngle) * d.width * 0.5;
          const cz = d.hingeZ - Math.sin(d.closedAngle) * d.width * 0.5;
          if (Math.hypot(cx - this.px, cz - this.pz) < 2.8 && Math.abs(d.baseY - this.py) < 2.0) {
            const isOpen = this.doorOpenMap.get(d.id);
            promptText = isOpen ? '[E] Close Door' : '[E] Open Door';
            break;
          }
        }
      }
      // Check window vault prompt
      if (!promptText) {
        for (const w of this.worldLayout.windows) {
          if (Math.hypot(w.cx - this.px, w.cz - this.pz) < 1.5 && Math.abs(this.py - (w.sillY - 0.92)) < 0.75) {
            promptText = '[SPACE] Vault Window';
            break;
          }
        }
      }
    } else if (this.parachuting && !this.chuteOpen) {
      promptText = '[SPACE] Open Parachute';
    } else if (this.inVehicleId) {
      promptText = '[F] Exit Vehicle';
    }

    const sz = this.latestSnapshot?.safeZone;
    const outsideZone = sz ? Math.hypot(this.px - sz.cx, this.pz - sz.cz) > sz.radius : false;
    const reconActive = this.charId === 'phantom' && now < this.abilityUntil;

    const enemiesRevealed: Array<{ x: number; z: number }> = [];
    const teammates: Array<{ id: string; name: string; hp: number; alive: boolean; x: number; z: number }> = [];
    if (this.latestSnapshot) {
      for (const c of this.latestSnapshot.combatants) {
        if (c.id === this.playerId) continue;
        if (c.teamId === this.teamId) {
          teammates.push({ id: c.id, name: c.name, hp: c.hp, alive: c.alive, x: c.x, z: c.z });
        } else if (reconActive && c.alive && Math.hypot(c.x - this.px, c.z - this.pz) < 85) {
          enemiesRevealed.push({ x: c.x, z: c.z });
        }
      }
    }

    const vv = this.inVehicleId ? this.vehicles.get(this.inVehicleId) : null;

    this.onHud({
      connected: Boolean(this.ws && this.ws.readyState === WebSocket.OPEN),
      playerId: this.playerId,
      teamId: this.teamId,
      roomCode: this.roomCode,
      mode: this.mode,
      humanPlayers: this.humanPlayers,
      aliveCount: this.latestSnapshot?.aliveCount ?? 50,
      totalCount: this.latestSnapshot?.totalCount ?? 50,
      hp: Math.round(this.hp),
      maxHp: 100,
      armor: Math.round(this.armor),
      maxArmor: 100,
      kills: this.kills,
      parachuting: this.parachuting,
      chuteOpen: this.chuteOpen,
      altitude: Math.max(0, Math.round(this.py - terrainHeight(this.px, this.pz))),
      inVehicleKind: vv ? VEHICLE_DEFS[vv.snap.kind].name : null,
      vehicleSpeedKmh: vv ? Math.abs(Math.round(this.vehicleSpeed * 3.6)) : 0,
      ads: this.ads,
      crouching: this.crouching,
      reloading: this.reloadingUntil > 0 && now < this.reloadingUntil,
      slots: this.slots,
      activeSlot: this.activeSlot,
      ammoReserve: { ...this.ammoReserve },
      medkits: this.medkits,
      bandages: this.bandages,
      abilityCooldownLeft: Math.max(0, Math.ceil((this.abilityReadyAt - now) / 1000)),
      abilityActiveLeft: Math.max(0, Math.ceil((this.abilityUntil - now) / 1000)),
      promptText,
      zonePhase: sz?.phase ?? 1,
      zoneTimerSec: Math.max(0, Math.ceil(sz?.timerSec ?? 20)),
      zoneShrinking: sz?.shrinking ?? false,
      outsideZone,
      hitmarkerAt: this.hitmarkerAt,
      hitmarkerKilled: this.hitmarkerKilled,
      damageFlashAt: this.damageFlashAt,
      pointerLocked: this.pointerLocked,
      phase: this.matchPhase,
      victory: this.matchPhase === 'ended' && this.winnerTeamId === this.teamId,
      eliminated: !this.alive,
      killFeed: this.killFeed,
      teammates,
      minimapData: {
        px: this.px,
        pz: this.pz,
        pyaw: this.yaw,
        zoneCx: sz?.cx ?? 0,
        zoneCz: sz?.cz ?? 0,
        zoneRadius: sz?.radius ?? 240,
        targetCx: sz?.targetCx ?? 0,
        targetCz: sz?.targetCz ?? 0,
        targetRadius: sz?.targetRadius ?? 155,
        buildings:
          this.worldLayout?.buildings.map((b) => ({
            x: b.x,
            z: b.z,
            w: b.width,
            d: b.depth,
            name: b.name,
          })) ?? [],
        vehicles: Array.from(this.vehicles.values()).map((v) => ({
          x: v.group.position.x,
          z: v.group.position.z,
          kind: v.snap.kind,
        })),
        enemiesRevealed,
        teammates: teammates.map((t) => ({ x: t.x, z: t.z, alive: t.alive })),
      },
    });
  }

  private afterDraw(tick: () => void) {
    if (!this.isSoftwareGl) {
      this.rafId = requestAnimationFrame(tick);
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    let timer = 0;
    const check = () => {
      if (this.disposed) return;
      const res = sync ? gl.clientWaitSync(sync, 0, 0) : gl.ALREADY_SIGNALED;
      if (res === gl.WAIT_FAILED || res === gl.ALREADY_SIGNALED || res === gl.CONDITION_SATISFIED) {
        if (sync) gl.deleteSync(sync);
        clearTimeout(timer);
        this.rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(check, 2);
      }
    };
    timer = window.setTimeout(() => {
      if (sync) gl.deleteSync(sync);
      if (!this.disposed) this.rafId = requestAnimationFrame(tick);
    }, 80);
    setTimeout(check, 0);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;

      this.stepSimulation(dt, now);
      this.renderer.render(this.scene, this.camera);
      this.afterDraw(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.ws?.close();
    this.worldMeshes?.dispose();
    this.textures.dispose();
    this.envRT?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
