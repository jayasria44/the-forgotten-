import type { LootKind, VehicleKind } from './protocol.ts';

export const ISLAND_RADIUS = 235;
export const FLOOR_HEIGHT = 3.55;
export const PLAYER_RADIUS = 0.46;
export const PLAYER_HEIGHT = 1.78;

export type BuildingArchetype =
  | 'village_house'
  | 'two_story_house'
  | 'apartment'
  | 'shop'
  | 'school'
  | 'abandoned';

export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  kind?: 'wall' | 'floor' | 'roof' | 'sill' | 'furniture' | 'rock';
  buildingId?: string;
}

export interface RampCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  axis: 'x' | 'z';
  yStart: number;
  yEnd: number;
  buildingId: string;
}

export interface DoorSpec {
  id: string;
  buildingId: string;
  hingeX: number;
  hingeZ: number;
  baseY: number;
  width: number;
  height: number;
  closedAngle: number;
  openAngle: number;
  isDouble?: boolean;
  materialKind: 'wood' | 'metal' | 'glass';
}

export interface WindowOpening {
  id: string;
  buildingId: string;
  cx: number;
  cz: number;
  sillY: number;
  topY: number;
  width: number;
  axis: 'x' | 'z';
}

export interface FurnitureSpec {
  kind: 'bed' | 'kitchen_counter' | 'table' | 'chair' | 'desk' | 'shelf' | 'crate' | 'sofa' | 'chalkboard';
  x: number;
  y: number;
  z: number;
  rotY: number;
  w: number;
  h: number;
  d: number;
  solid: boolean;
}

export interface BuildingBlueprint {
  id: string;
  name: string;
  district: string;
  archetype: BuildingArchetype;
  x: number;
  z: number;
  rotY: number; // 0, Math.PI/2, Math.PI, -Math.PI/2
  baseY: number;
  width: number;
  depth: number;
  floors: number;
  wallColor: number;
  trimColor: number;
  roofColor: number;
  colliders: AABB[];
  ramps: RampCollider[];
  doors: DoorSpec[];
  windows: WindowOpening[];
  furniture: FurnitureSpec[];
  wallsVisual: Array<{
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    role: 'exterior' | 'interior' | 'floor' | 'roof' | 'trim' | 'balcony';
  }>;
  stairVisuals: Array<{
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
  }>;
  lootSpots: Array<{
    x: number;
    y: number;
    z: number;
    tier: 1 | 2 | 3;
  }>;
}

export interface TreeSpec {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  variant: 'pine' | 'palm' | 'oak';
}

export interface RockSpec {
  x: number;
  y: number;
  z: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  rotY: number;
}

export interface InitialLootSpawn {
  id: string;
  kind: LootKind;
  x: number;
  y: number;
  z: number;
  label: string;
}

export interface InitialVehicleSpawn {
  id: string;
  kind: VehicleKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface WorldLayout {
  seed: number;
  buildings: BuildingBlueprint[];
  colliders: AABB[];
  ramps: RampCollider[];
  doors: DoorSpec[];
  windows: WindowOpening[];
  trees: TreeSpec[];
  rocks: RockSpec[];
  lootSpawns: InitialLootSpawn[];
  vehicleSpawns: InitialVehicleSpawn[];
}

interface BuildingAnchor {
  id: string;
  name: string;
  district: string;
  archetype: BuildingArchetype;
  x: number;
  z: number;
  rotY: number;
}

const BUILDING_ANCHORS: BuildingAnchor[] = [
  // Central Town — Clockwork Plaza (Apartments, Shops, Houses)
  { id: 'b_apt_1', name: 'North Plaza Apartments', district: 'Clockwork Plaza', archetype: 'apartment', x: -24, z: -26, rotY: 0 },
  { id: 'b_apt_2', name: 'Eastside Flats', district: 'Clockwork Plaza', archetype: 'apartment', x: 26, z: -24, rotY: -Math.PI / 2 },
  { id: 'b_shop_1', name: 'Armory & Provisions', district: 'Clockwork Plaza', archetype: 'shop', x: -22, z: 16, rotY: Math.PI / 2 },
  { id: 'b_shop_2', name: 'Corner Supply Mart', district: 'Clockwork Plaza', archetype: 'shop', x: 22, z: 18, rotY: -Math.PI / 2 },
  { id: 'b_house_c1', name: 'Plaza Manor', district: 'Clockwork Plaza', archetype: 'two_story_house', x: 0, z: 36, rotY: Math.PI },

  // Oakridge School District (NE)
  { id: 'b_school_1', name: 'Oakridge High School', district: 'Oakridge School', archetype: 'school', x: 96, z: -78, rotY: Math.PI },
  { id: 'b_school_house', name: 'Faculty Residence', district: 'Oakridge School', archetype: 'two_story_house', x: 128, z: -56, rotY: -Math.PI / 2 },
  { id: 'b_school_shop', name: 'Campus Bookshop', district: 'Oakridge School', archetype: 'shop', x: 72, z: -52, rotY: 0 },

  // Riverside Village (SW)
  { id: 'b_vil_1', name: 'Cottage Alpha', district: 'Riverside Village', archetype: 'village_house', x: -96, z: 68, rotY: 0 },
  { id: 'b_vil_2', name: 'Cottage Beta', district: 'Riverside Village', archetype: 'village_house', x: -120, z: 74, rotY: Math.PI / 2 },
  { id: 'b_vil_3', name: 'Millstone House', district: 'Riverside Village', archetype: 'two_story_house', x: -94, z: 98, rotY: Math.PI },
  { id: 'b_vil_4', name: 'Riverside Bungalow', district: 'Riverside Village', archetype: 'village_house', x: -124, z: 102, rotY: -Math.PI / 2 },
  { id: 'b_vil_shop', name: 'Village General Store', district: 'Riverside Village', archetype: 'shop', x: -72, z: 86, rotY: -Math.PI / 2 },

  // Abandoned Compound (NW)
  { id: 'b_aban_1', name: 'Abandoned Depot A', district: 'Abandoned Compound', archetype: 'abandoned', x: -102, z: -88, rotY: 0 },
  { id: 'b_aban_2', name: 'Ruined Tenement B', district: 'Abandoned Compound', archetype: 'abandoned', x: -132, z: -72, rotY: Math.PI / 2 },
  { id: 'b_aban_3', name: 'Old Watchhouse', district: 'Abandoned Compound', archetype: 'village_house', x: -78, z: -112, rotY: Math.PI },

  // Harbor Outpost (SE)
  { id: 'b_harbor_1', name: 'Harbor Apartments', district: 'Harbor Outpost', archetype: 'apartment', x: 96, z: 86, rotY: Math.PI },
  { id: 'b_harbor_2', name: 'Dockside Cottage', district: 'Harbor Outpost', archetype: 'village_house', x: 124, z: 96, rotY: -Math.PI / 2 },
  { id: 'b_harbor_3', name: 'Coastal Outfitter', district: 'Harbor Outpost', archetype: 'shop', x: 84, z: 118, rotY: 0 },
];

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rawTerrainHeight(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const beachStart = ISLAND_RADIUS - 30;
  const edgeT = Math.max(0, Math.min(1, (dist - beachStart) / 36));
  const hills =
    Math.sin(x * 0.022) * Math.cos(z * 0.02) * 3.6 +
    Math.sin(x * 0.055 + 1.2) * Math.sin(z * 0.048 - 0.5) * 1.4 +
    Math.cos((x + z) * 0.015) * 2.1;

  // Keep roads near axes flatter
  const onMainRoad = Math.min(Math.abs(x), Math.abs(z)) < 9;
  const roadFlatten = onMainRoad ? 0.25 : 1.0;

  const baseLand = 3.2 + hills * roadFlatten;
  const coastDrop = edgeT * edgeT * 8.2;
  return Math.max(-3.6, baseLand - coastDrop);
}

export function terrainHeight(x: number, z: number): number {
  let h = rawTerrainHeight(x, z);

  // Smoothly level foundation pads around every building so floors sit crisp and flush
  for (let i = 0; i < BUILDING_ANCHORS.length; i++) {
    const b = BUILDING_ANCHORS[i];
    const dx = Math.abs(x - b.x);
    const dz = Math.abs(z - b.z);
    const padRadius = b.archetype === 'school' ? 19 : b.archetype === 'apartment' ? 15 : 12;
    const d = Math.max(dx, dz);
    if (d < padRadius + 7) {
      const padH = rawTerrainHeight(b.x, b.z);
      const blend = d <= padRadius ? 1 : 1 - (d - padRadius) / 7;
      const smooth = blend * blend * (3 - 2 * blend);
      h = h * (1 - smooth) + padH * smooth;
    }
  }
  return h;
}

export function isOnRoad(x: number, z: number): boolean {
  const dist = Math.hypot(x, z);
  if (dist > ISLAND_RADIUS - 28) return false;
  if (Math.abs(x) < 4.5 && dist < 175) return true;
  if (Math.abs(z) < 4.5 && dist < 175) return true;
  if (Math.abs(dist - 118) < 4.2) return true;
  return false;
}

// Local-to-world coordinate helper for building pieces (rotY is multiple of 90 deg or arbitrary)
function toWorldXZ(bx: number, bz: number, rotY: number, lx: number, lz: number): { x: number; z: number } {
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return {
    x: bx + lx * c + lz * s,
    z: bz - lx * s + lz * c,
  };
}

function makeWorldAABB(
  bx: number,
  bz: number,
  baseY: number,
  rotY: number,
  lx: number,
  ly: number,
  lz: number,
  w: number,
  h: number,
  d: number,
  kind: AABB['kind'],
  buildingId: string
): { aabb: AABB; wx: number; wy: number; wz: number; ww: number; wh: number; wd: number } {
  const wp = toWorldXZ(bx, bz, rotY, lx, lz);
  const absCos = Math.abs(Math.cos(rotY));
  const absSin = Math.abs(Math.sin(rotY));
  const ww = w * absCos + d * absSin;
  const wd = w * absSin + d * absCos;
  const wy = baseY + ly;
  return {
    aabb: {
      minX: wp.x - ww * 0.5,
      maxX: wp.x + ww * 0.5,
      minY: wy - h * 0.5,
      maxY: wy + h * 0.5,
      minZ: wp.z - wd * 0.5,
      maxZ: wp.z + wd * 0.5,
      kind,
      buildingId,
    },
    wx: wp.x,
    wy,
    wz: wp.z,
    ww,
    wh: h,
    wd,
  };
}

interface WallOpeningDef {
  center: number; // offset along wall axis
  width: number;
  kind: 'door' | 'window';
  doorId?: string;
  double?: boolean;
  material?: 'wood' | 'metal' | 'glass';
}

function buildSegmentedWall(
  bp: BuildingBlueprint,
  wallCenterX: number,
  wallCenterZ: number,
  floorIdx: number,
  length: number,
  thickness: number,
  axis: 'x' | 'z',
  openings: WallOpeningDef[],
  role: 'exterior' | 'interior'
) {
  const floorBase = floorIdx * FLOOR_HEIGHT;
  const wallH = FLOOR_HEIGHT - 0.15;
  const sorted = [...openings].sort((a, b) => a.center - b.center);
  let cursor = -length * 0.5;

  const pushSeg = (segStart: number, segEnd: number, yBottom: number, yTop: number, kind: AABB['kind']) => {
    const segLen = segEnd - segStart;
    const segH = yTop - yBottom;
    if (segLen < 0.08 || segH < 0.08) return;
    const mid = (segStart + segEnd) * 0.5;
    const lx = axis === 'x' ? wallCenterX + mid : wallCenterX;
    const lz = axis === 'z' ? wallCenterZ + mid : wallCenterZ;
    const w = axis === 'x' ? segLen : thickness;
    const d = axis === 'z' ? segLen : thickness;
    const ly = yBottom + segH * 0.5;
    const res = makeWorldAABB(bp.x, bp.z, bp.baseY, bp.rotY, lx, ly, lz, w, segH, d, kind, bp.id);
    bp.colliders.push(res.aabb);
    bp.wallsVisual.push({
      x: res.wx,
      y: res.wy,
      z: res.wz,
      w: res.ww,
      h: res.wh,
      d: res.wd,
      role,
    });
  };

  for (const op of sorted) {
    const opStart = op.center - op.width * 0.5;
    const opEnd = op.center + op.width * 0.5;
    // Solid wall before opening
    pushSeg(cursor, opStart, floorBase, floorBase + wallH, 'wall');

    if (op.kind === 'door') {
      const doorH = 2.45;
      // Lintel above door
      pushSeg(opStart, opEnd, floorBase + doorH, floorBase + wallH, 'wall');
      const dId = op.doorId || `${bp.id}_d_${bp.doors.length}`;
      const hingeOffset = opStart;
      const hxLocal = axis === 'x' ? wallCenterX + hingeOffset : wallCenterX;
      const hzLocal = axis === 'z' ? wallCenterZ + hingeOffset : wallCenterZ;
      const hw = toWorldXZ(bp.x, bp.z, bp.rotY, hxLocal, hzLocal);
      const baseAngle = axis === 'x' ? -bp.rotY : Math.PI / 2 - bp.rotY;
      bp.doors.push({
        id: dId,
        buildingId: bp.id,
        hingeX: hw.x,
        hingeZ: hw.z,
        baseY: bp.baseY + floorBase,
        width: op.width,
        height: doorH,
        closedAngle: baseAngle,
        openAngle: baseAngle + Math.PI * 0.48,
        isDouble: op.double,
        materialKind: op.material || 'wood',
      });
    } else {
      // Window: waist-high sill + header above, jumpable opening in between
      const sillY = 0.92;
      const topY = 2.35;
      pushSeg(opStart, opEnd, floorBase, floorBase + sillY, 'sill');
      pushSeg(opStart, opEnd, floorBase + topY, floorBase + wallH, 'wall');
      const cxLocal = axis === 'x' ? wallCenterX + op.center : wallCenterX;
      const czLocal = axis === 'z' ? wallCenterZ + op.center : wallCenterZ;
      const wp = toWorldXZ(bp.x, bp.z, bp.rotY, cxLocal, czLocal);
      const worldAxis =
        Math.abs(Math.cos(bp.rotY)) > 0.5 ? axis : axis === 'x' ? 'z' : 'x';
      bp.windows.push({
        id: `${bp.id}_win_${bp.windows.length}`,
        buildingId: bp.id,
        cx: wp.x,
        cz: wp.z,
        sillY: bp.baseY + floorBase + sillY,
        topY: bp.baseY + floorBase + topY,
        width: op.width,
        axis: worldAxis,
      });
    }

    cursor = opEnd;
  }

  pushSeg(cursor, length * 0.5, floorBase, floorBase + wallH, 'wall');
}

function addFloorOrRoofSlab(
  bp: BuildingBlueprint,
  lx: number,
  ly: number,
  lz: number,
  w: number,
  h: number,
  d: number,
  role: 'floor' | 'roof' | 'balcony'
) {
  const res = makeWorldAABB(bp.x, bp.z, bp.baseY, bp.rotY, lx, ly, lz, w, h, d, role === 'roof' ? 'roof' : 'floor', bp.id);
  bp.colliders.push(res.aabb);
  bp.wallsVisual.push({
    x: res.wx,
    y: res.wy,
    z: res.wz,
    w: res.ww,
    h: res.wh,
    d: res.wd,
    role,
  });
}

function addStaircase(
  bp: BuildingBlueprint,
  lxCenter: number,
  lzStart: number,
  lzEnd: number,
  width: number,
  floorFrom: number
) {
  const yStart = bp.baseY + floorFrom * FLOOR_HEIGHT;
  const yEnd = bp.baseY + (floorFrom + 1) * FLOOR_HEIGHT;
  const steps = 10;
  const spanZ = lzEnd - lzStart;
  const stepD = Math.abs(spanZ) / steps;
  const stepH = (yEnd - yStart) / steps;

  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const lz = lzStart + spanZ * t;
    const ly = floorFrom * FLOOR_HEIGHT + stepH * (i + 0.5);
    const wp = toWorldXZ(bp.x, bp.z, bp.rotY, lxCenter, lz);
    const absCos = Math.abs(Math.cos(bp.rotY));
    const absSin = Math.abs(Math.sin(bp.rotY));
    bp.stairVisuals.push({
      x: wp.x,
      y: bp.baseY + ly,
      z: wp.z,
      w: width * absCos + stepD * absSin,
      h: stepH * (i + 1),
      d: width * absSin + stepD * absCos,
    });
  }

  // Smooth ramp collider in world coordinates
  const p0 = toWorldXZ(bp.x, bp.z, bp.rotY, lxCenter - width * 0.5, lzStart);
  const p1 = toWorldXZ(bp.x, bp.z, bp.rotY, lxCenter + width * 0.5, lzEnd);

  // Determine which world axis the ramp ascends along
  const c = Math.cos(bp.rotY);
  const worldAxis: 'x' | 'z' = Math.abs(c) > 0.5 ? 'z' : 'x';

  // Compute yStart/yEnd ordered along min -> max of the ramp axis
  const minX = Math.min(p0.x, p1.x);
  const maxX = Math.max(p0.x, p1.x);
  const minZ = Math.min(p0.z, p1.z);
  const maxZ = Math.max(p0.z, p1.z);

  const startCoord = worldAxis === 'z' ? p0.z : p0.x;
  const endCoord = worldAxis === 'z' ? p1.z : p1.x;
  const ascendingMinToMax = endCoord > startCoord;

  bp.ramps.push({
    minX,
    maxX,
    minZ,
    maxZ,
    axis: worldAxis,
    yStart: ascendingMinToMax ? yStart : yEnd,
    yEnd: ascendingMinToMax ? yEnd : yStart,
    buildingId: bp.id,
  });
}

function addFurniture(
  bp: BuildingBlueprint,
  kind: FurnitureSpec['kind'],
  lx: number,
  floorIdx: number,
  lz: number,
  w: number,
  h: number,
  d: number,
  localRotY = 0,
  solid = true
) {
  const wp = toWorldXZ(bp.x, bp.z, bp.rotY, lx, lz);
  const ly = floorIdx * FLOOR_HEIGHT + h * 0.5 + 0.08;
  bp.furniture.push({
    kind,
    x: wp.x,
    y: bp.baseY + ly,
    z: wp.z,
    rotY: bp.rotY + localRotY,
    w,
    h,
    d,
    solid,
  });
  if (solid) {
    const res = makeWorldAABB(bp.x, bp.z, bp.baseY, bp.rotY, lx, ly, lz, w, h, d, 'furniture', bp.id);
    bp.colliders.push(res.aabb);
  }
}

function addLootSpot(bp: BuildingBlueprint, lx: number, floorIdx: number, lz: number, heightOffset: number, tier: 1 | 2 | 3) {
  const wp = toWorldXZ(bp.x, bp.z, bp.rotY, lx, lz);
  bp.lootSpots.push({
    x: wp.x,
    y: bp.baseY + floorIdx * FLOOR_HEIGHT + heightOffset,
    z: wp.z,
    tier,
  });
}

function constructBlueprint(anchor: BuildingAnchor): BuildingBlueprint {
  const baseY = terrainHeight(anchor.x, anchor.z);
  const palettes: Record<BuildingArchetype, { wall: number; trim: number; roof: number; w: number; d: number; floors: number }> = {
    village_house: { wall: 0xe7d7c1, trim: 0x6b4423, roof: 0x9a3412, w: 10, d: 9, floors: 1 },
    two_story_house: { wall: 0xdbe4ee, trim: 0x334155, roof: 0x7c2d12, w: 11, d: 10, floors: 2 },
    apartment: { wall: 0xcbd5e1, trim: 0x475569, roof: 0x334155, w: 14, d: 12, floors: 2 },
    shop: { wall: 0xfef3c7, trim: 0x0f766e, roof: 0x1e293b, w: 12, d: 9, floors: 1 },
    school: { wall: 0xf1e5d1, trim: 0x7f1d1d, roof: 0x475569, w: 20, d: 13, floors: 2 },
    abandoned: { wall: 0x78716c, trim: 0x44403c, roof: 0x292524, w: 13, d: 11, floors: 2 },
  };
  const cfg = palettes[anchor.archetype];

  const bp: BuildingBlueprint = {
    id: anchor.id,
    name: anchor.name,
    district: anchor.district,
    archetype: anchor.archetype,
    x: anchor.x,
    z: anchor.z,
    rotY: anchor.rotY,
    baseY,
    width: cfg.w,
    depth: cfg.d,
    floors: cfg.floors,
    wallColor: cfg.wall,
    trimColor: cfg.trim,
    roofColor: cfg.roof,
    colliders: [],
    ramps: [],
    doors: [],
    windows: [],
    furniture: [],
    wallsVisual: [],
    stairVisuals: [],
    lootSpots: [],
  };

  const hw = cfg.w * 0.5;
  const hd = cfg.d * 0.5;
  const wt = 0.28;

  // Ground foundation slab
  addFloorOrRoofSlab(bp, 0, -0.05, 0, cfg.w + 0.8, 0.26, cfg.d + 0.8, 'floor');

  if (anchor.archetype === 'village_house') {
    // 1-story village home: Kitchen/living room + Bedroom separated by interior door
    buildSegmentedWall(bp, 0, hd, 0, cfg.w, wt, 'x', [
      { center: -2.2, width: 1.7, kind: 'door', material: 'wood' },
      { center: 2.3, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, 0, -hd, 0, cfg.w, wt, 'x', [
      { center: 2.2, width: 1.7, kind: 'door', material: 'wood' },
      { center: -2.3, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, -hw, 0, 0, cfg.d, wt, 'z', [
      { center: 0, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, hw, 0, 0, cfg.d, wt, 'z', [
      { center: 0, width: 1.7, kind: 'window' },
    ], 'exterior');
    // Interior partition dividing bedroom (x > 0.5) & kitchen/living (x < 0.5)
    buildSegmentedWall(bp, 0.4, 0, 0, cfg.d - 0.6, 0.2, 'z', [
      { center: 0.4, width: 1.6, kind: 'door', material: 'wood' },
    ], 'interior');

    // Roof
    addFloorOrRoofSlab(bp, 0, FLOOR_HEIGHT, 0, cfg.w + 0.7, 0.28, cfg.d + 0.7, 'roof');

    // Furniture: Kitchen counter, dining table, sofa, bedroom bed
    addFurniture(bp, 'kitchen_counter', -3.6, 0, -3.2, 2.2, 0.9, 0.9);
    addFurniture(bp, 'table', -2.3, 0, 0.2, 1.5, 0.75, 1.0);
    addFurniture(bp, 'sofa', -3.4, 0, 2.6, 2.1, 0.85, 0.95);
    addFurniture(bp, 'bed', 3.1, 0, -2.1, 2.1, 0.65, 1.5);
    addFurniture(bp, 'shelf', 3.8, 0, 2.8, 1.5, 1.6, 0.6);

    addLootSpot(bp, -2.3, 0, 0.2, 1.0, 1);
    addLootSpot(bp, 2.8, 0, 1.4, 0.35, 2);
    addLootSpot(bp, -3.5, 0, -2.3, 1.1, 1);
  } else if (anchor.archetype === 'two_story_house') {
    // Ground floor: Living/Kitchen + stairwell on right (x: 3.1..4.9, z: -2.6..2.2)
    buildSegmentedWall(bp, 0, hd, 0, cfg.w, wt, 'x', [
      { center: -2.2, width: 1.8, kind: 'door', material: 'wood' },
      { center: 1.8, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, 0, -hd, 0, cfg.w, wt, 'x', [
      { center: -1.8, width: 1.7, kind: 'window' },
      { center: 1.8, width: 1.7, kind: 'door', material: 'wood' },
    ], 'exterior');
    buildSegmentedWall(bp, -hw, 0, 0, cfg.d, wt, 'z', [
      { center: -1.8, width: 1.7, kind: 'window' },
      { center: 1.8, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, hw, 0, 0, cfg.d, wt, 'z', [
      { center: 0, width: 1.7, kind: 'window' },
    ], 'exterior');

    // Interior ground kitchen partition
    buildSegmentedWall(bp, -0.5, -1.6, 0, 4.2, 0.2, 'z', [
      { center: 0, width: 1.5, kind: 'door', material: 'wood' },
    ], 'interior');

    // 2nd Floor slabs with stairwell cutout on right side (x: 2.8..5.3, z: -2.8..2.6)
    addFloorOrRoofSlab(bp, -1.35, FLOOR_HEIGHT - 0.05, 0, 8.2, 0.22, cfg.d - 0.2, 'floor');
    addFloorOrRoofSlab(bp, 4.0, FLOOR_HEIGHT - 0.05, -3.7, 2.8, 0.22, 2.3, 'floor');
    addFloorOrRoofSlab(bp, 4.0, FLOOR_HEIGHT - 0.05, 3.7, 2.8, 0.22, 2.3, 'floor');

    // Stairs going from z=+2.3 up to z=-2.3 along x=4.0
    addStaircase(bp, 4.0, 2.3, -2.3, 2.1, 0);

    // 2nd Floor exterior walls
    buildSegmentedWall(bp, 0, hd, 1, cfg.w, wt, 'x', [
      { center: -2.6, width: 1.7, kind: 'window' },
      { center: 1.5, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, 0, -hd, 1, cfg.w, wt, 'x', [
      { center: -2.2, width: 1.7, kind: 'window' },
      { center: 2.2, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, -hw, 0, 1, cfg.d, wt, 'z', [
      { center: 0, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, hw, 0, 1, cfg.d, wt, 'z', [
      { center: 0, width: 1.7, kind: 'window' },
    ], 'exterior');

    // Upper bedroom divider
    buildSegmentedWall(bp, 0.5, 0, 1, cfg.d - 0.6, 0.2, 'z', [
      { center: -1.8, width: 1.6, kind: 'door', material: 'wood' },
    ], 'interior');

    // Roof
    addFloorOrRoofSlab(bp, 0, FLOOR_HEIGHT * 2, 0, cfg.w + 0.7, 0.28, cfg.d + 0.7, 'roof');

    // Furniture
    addFurniture(bp, 'kitchen_counter', -3.8, 0, -3.5, 2.6, 0.9, 0.9);
    addFurniture(bp, 'table', -2.6, 0, -1.3, 1.5, 0.75, 1.0);
    addFurniture(bp, 'sofa', -3.4, 0, 2.6, 2.2, 0.85, 0.95);
    addFurniture(bp, 'bed', -3.2, 1, -2.2, 2.2, 0.65, 1.5);
    addFurniture(bp, 'desk', -3.3, 1, 2.6, 1.6, 0.75, 0.8);

    addLootSpot(bp, -2.6, 0, -1.3, 1.0, 1);
    addLootSpot(bp, -2.5, 0, 2.0, 0.35, 2);
    addLootSpot(bp, -1.8, 1, -1.2, 0.35, 3);
    addLootSpot(bp, -3.0, 1, 2.1, 0.95, 2);
  } else if (anchor.archetype === 'apartment') {
    // 2-story multi-room Apartment building
    buildSegmentedWall(bp, 0, hd, 0, cfg.w, wt, 'x', [
      { center: 0, width: 2.0, kind: 'door', double: true, material: 'glass' },
      { center: -4.2, width: 1.7, kind: 'window' },
      { center: 4.2, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, 0, -hd, 0, cfg.w, wt, 'x', [
      { center: 0, width: 1.8, kind: 'door', material: 'metal' },
      { center: -4.2, width: 1.7, kind: 'window' },
      { center: 4.2, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, -hw, 0, 0, cfg.d, wt, 'z', [
      { center: -2.6, width: 1.7, kind: 'window' },
      { center: 2.6, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, hw, 0, 0, cfg.d, wt, 'z', [
      { center: -2.6, width: 1.7, kind: 'window' },
      { center: 2.6, width: 1.7, kind: 'window' },
    ], 'exterior');

    // Interior apartment unit walls on ground floor
    buildSegmentedWall(bp, -2.2, 0, 0, cfg.d - 0.6, 0.2, 'z', [
      { center: 1.6, width: 1.6, kind: 'door', material: 'wood' },
      { center: -2.4, width: 1.6, kind: 'door', material: 'wood' },
    ], 'interior');
    buildSegmentedWall(bp, 2.2, 0, 0, cfg.d - 0.6, 0.2, 'z', [
      { center: 1.6, width: 1.6, kind: 'door', material: 'wood' },
      { center: -2.4, width: 1.6, kind: 'door', material: 'wood' },
    ], 'interior');

    // 2nd Floor slabs with central stairwell void (x: -1.4..1.4, z: -2.6..2.6)
    addFloorOrRoofSlab(bp, -4.2, FLOOR_HEIGHT - 0.05, 0, 5.5, 0.22, cfg.d - 0.2, 'floor');
    addFloorOrRoofSlab(bp, 4.2, FLOOR_HEIGHT - 0.05, 0, 5.5, 0.22, cfg.d - 0.2, 'floor');
    addFloorOrRoofSlab(bp, 0, FLOOR_HEIGHT - 0.05, -4.3, 3.0, 0.22, 3.2, 'floor');
    addFloorOrRoofSlab(bp, 0, FLOOR_HEIGHT - 0.05, 4.3, 3.0, 0.22, 3.2, 'floor');

    addStaircase(bp, 0, 2.5, -2.5, 2.2, 0);

    // 2nd floor exterior & interior
    buildSegmentedWall(bp, 0, hd, 1, cfg.w, wt, 'x', [
      { center: -4.2, width: 1.7, kind: 'window' },
      { center: 0, width: 1.7, kind: 'window' },
      { center: 4.2, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, 0, -hd, 1, cfg.w, wt, 'x', [
      { center: -4.2, width: 1.7, kind: 'window' },
      { center: 0, width: 1.7, kind: 'window' },
      { center: 4.2, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, -hw, 0, 1, cfg.d, wt, 'z', [
      { center: -2.6, width: 1.7, kind: 'window' },
      { center: 2.6, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, hw, 0, 1, cfg.d, wt, 'z', [
      { center: -2.6, width: 1.7, kind: 'window' },
      { center: 2.6, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, -2.2, 0, 1, cfg.d - 0.6, 0.2, 'z', [
      { center: 0, width: 1.6, kind: 'door', material: 'wood' },
    ], 'interior');
    buildSegmentedWall(bp, 2.2, 0, 1, cfg.d - 0.6, 0.2, 'z', [
      { center: 0, width: 1.6, kind: 'door', material: 'wood' },
    ], 'interior');

    addFloorOrRoofSlab(bp, 0, FLOOR_HEIGHT * 2, 0, cfg.w + 0.6, 0.28, cfg.d + 0.6, 'roof');

    // Furniture across rooms
    addFurniture(bp, 'kitchen_counter', -5.1, 0, -4.4, 2.6, 0.9, 0.9);
    addFurniture(bp, 'bed', -4.8, 0, 3.8, 2.1, 0.65, 1.4);
    addFurniture(bp, 'table', 4.6, 0, -2.2, 1.6, 0.75, 1.1);
    addFurniture(bp, 'sofa', 4.8, 0, 3.2, 2.2, 0.85, 0.95);
    addFurniture(bp, 'bed', -4.8, 1, -3.5, 2.1, 0.65, 1.4);
    addFurniture(bp, 'kitchen_counter', 4.8, 1, 4.2, 2.4, 0.9, 0.9);
    addFurniture(bp, 'table', 4.6, 1, -2.4, 1.6, 0.75, 1.0);

    addLootSpot(bp, -4.5, 0, 0.4, 0.35, 1);
    addLootSpot(bp, 4.6, 0, -2.2, 1.0, 2);
    addLootSpot(bp, -4.5, 1, 1.8, 0.35, 3);
    addLootSpot(bp, 4.6, 1, -2.4, 1.0, 3);
    addLootSpot(bp, 0, 1, 4.2, 0.35, 2);
  } else if (anchor.archetype === 'shop') {
    // Storefront with checkout counter, shelves, back stockroom
    buildSegmentedWall(bp, 0, hd, 0, cfg.w, wt, 'x', [
      { center: 0, width: 2.0, kind: 'door', double: true, material: 'glass' },
      { center: -3.5, width: 2.0, kind: 'window' },
      { center: 3.5, width: 2.0, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, 0, -hd, 0, cfg.w, wt, 'x', [
      { center: 3.4, width: 1.7, kind: 'door', material: 'metal' },
      { center: -3.0, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, -hw, 0, 0, cfg.d, wt, 'z', [
      { center: 0, width: 1.7, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, hw, 0, 0, cfg.d, wt, 'z', [
      { center: 0, width: 1.7, kind: 'window' },
    ], 'exterior');

    // Back storage partition
    buildSegmentedWall(bp, 0, -1.6, 0, cfg.w - 0.6, 0.2, 'x', [
      { center: -2.2, width: 1.6, kind: 'door', material: 'metal' },
    ], 'interior');

    addFloorOrRoofSlab(bp, 0, FLOOR_HEIGHT, 0, cfg.w + 0.6, 0.28, cfg.d + 0.6, 'roof');

    addFurniture(bp, 'kitchen_counter', 2.8, 0, 1.2, 2.8, 0.95, 0.9);
    addFurniture(bp, 'shelf', -3.3, 0, 1.4, 2.4, 1.7, 0.7);
    addFurniture(bp, 'crate', -3.8, 0, -3.1, 1.2, 1.0, 1.2);
    addFurniture(bp, 'crate', 3.4, 0, -3.0, 1.3, 1.1, 1.3);

    addLootSpot(bp, 2.8, 0, 1.2, 1.15, 2);
    addLootSpot(bp, -1.2, 0, 1.8, 0.35, 1);
    addLootSpot(bp, 0.5, 0, -3.0, 0.35, 3);
  } else if (anchor.archetype === 'school') {
    // Grand 2-story Oakridge High School with classrooms, desks, chalkboards & central staircase
    buildSegmentedWall(bp, 0, hd, 0, cfg.w, wt, 'x', [
      { center: 0, width: 2.3, kind: 'door', double: true, material: 'glass' },
      { center: -6.2, width: 1.8, kind: 'window' },
      { center: -3.2, width: 1.8, kind: 'window' },
      { center: 3.2, width: 1.8, kind: 'window' },
      { center: 6.2, width: 1.8, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, 0, -hd, 0, cfg.w, wt, 'x', [
      { center: 0, width: 2.0, kind: 'door', double: true, material: 'metal' },
      { center: -6.2, width: 1.8, kind: 'window' },
      { center: 6.2, width: 1.8, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, -hw, 0, 0, cfg.d, wt, 'z', [
      { center: -2.8, width: 1.8, kind: 'window' },
      { center: 2.8, width: 1.8, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, hw, 0, 0, cfg.d, wt, 'z', [
      { center: -2.8, width: 1.8, kind: 'window' },
      { center: 2.8, width: 1.8, kind: 'window' },
    ], 'exterior');

    // Ground floor classroom wing dividers
    buildSegmentedWall(bp, -3.6, 0, 0, cfg.d - 0.6, 0.22, 'z', [
      { center: 0, width: 1.8, kind: 'door', material: 'wood' },
    ], 'interior');
    buildSegmentedWall(bp, 3.6, 0, 0, cfg.d - 0.6, 0.22, 'z', [
      { center: 0, width: 1.8, kind: 'door', material: 'wood' },
    ], 'interior');

    // 2nd Floor slab with central stairwell void (x: -1.6..1.6, z: -2.6..2.6)
    addFloorOrRoofSlab(bp, -5.8, FLOOR_HEIGHT - 0.05, 0, 8.2, 0.24, cfg.d - 0.2, 'floor');
    addFloorOrRoofSlab(bp, 5.8, FLOOR_HEIGHT - 0.05, 0, 8.2, 0.24, cfg.d - 0.2, 'floor');
    addFloorOrRoofSlab(bp, 0, FLOOR_HEIGHT - 0.05, -4.5, 3.4, 0.24, 3.8, 'floor');
    addFloorOrRoofSlab(bp, 0, FLOOR_HEIGHT - 0.05, 4.5, 3.4, 0.24, 3.8, 'floor');

    addStaircase(bp, 0, 2.5, -2.5, 2.6, 0);

    // 2nd floor exterior & classrooms
    buildSegmentedWall(bp, 0, hd, 1, cfg.w, wt, 'x', [
      { center: -6.2, width: 1.8, kind: 'window' },
      { center: -3.2, width: 1.8, kind: 'window' },
      { center: 0, width: 1.8, kind: 'window' },
      { center: 3.2, width: 1.8, kind: 'window' },
      { center: 6.2, width: 1.8, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, 0, -hd, 1, cfg.w, wt, 'x', [
      { center: -6.2, width: 1.8, kind: 'window' },
      { center: 0, width: 1.8, kind: 'window' },
      { center: 6.2, width: 1.8, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, -hw, 0, 1, cfg.d, wt, 'z', [
      { center: -2.8, width: 1.8, kind: 'window' },
      { center: 2.8, width: 1.8, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, hw, 0, 1, cfg.d, wt, 'z', [
      { center: -2.8, width: 1.8, kind: 'window' },
      { center: 2.8, width: 1.8, kind: 'window' },
    ], 'exterior');

    buildSegmentedWall(bp, -3.6, 0, 1, cfg.d - 0.6, 0.22, 'z', [
      { center: 0, width: 1.8, kind: 'door', material: 'wood' },
    ], 'interior');
    buildSegmentedWall(bp, 3.6, 0, 1, cfg.d - 0.6, 0.22, 'z', [
      { center: 0, width: 1.8, kind: 'door', material: 'wood' },
    ], 'interior');

    addFloorOrRoofSlab(bp, 0, FLOOR_HEIGHT * 2, 0, cfg.w + 0.8, 0.3, cfg.d + 0.8, 'roof');

    // Classroom desks & chalkboards
    for (const side of [-1, 1]) {
      const cx = side * 6.8;
      addFurniture(bp, 'chalkboard', cx, 0, -5.9, 3.2, 1.3, 0.12, 0, false);
      addFurniture(bp, 'desk', cx - 1.4, 0, -2.5, 1.2, 0.75, 0.7);
      addFurniture(bp, 'desk', cx + 1.4, 0, -2.5, 1.2, 0.75, 0.7);
      addFurniture(bp, 'desk', cx - 1.4, 0, 1.5, 1.2, 0.75, 0.7);
      addFurniture(bp, 'desk', cx + 1.4, 0, 1.5, 1.2, 0.75, 0.7);

      addFurniture(bp, 'chalkboard', cx, 1, -5.9, 3.2, 1.3, 0.12, 0, false);
      addFurniture(bp, 'desk', cx - 1.4, 1, -2.0, 1.2, 0.75, 0.7);
      addFurniture(bp, 'desk', cx + 1.4, 1, -2.0, 1.2, 0.75, 0.7);
      addFurniture(bp, 'desk', cx, 1, 2.2, 1.8, 0.75, 0.9);
    }

    addLootSpot(bp, -6.8, 0, -0.5, 0.35, 2);
    addLootSpot(bp, 6.8, 0, -0.5, 0.35, 2);
    addLootSpot(bp, 0, 0, 4.2, 0.35, 1);
    addLootSpot(bp, -6.8, 1, 0.2, 0.35, 3);
    addLootSpot(bp, 6.8, 1, 0.2, 0.35, 3);
    addLootSpot(bp, 0, 1, -4.5, 0.35, 3);
  } else {
    // Abandoned 2-story concrete warehouse / ruin
    buildSegmentedWall(bp, 0, hd, 0, cfg.w, wt, 'x', [
      { center: -2.5, width: 2.0, kind: 'door', material: 'metal' },
      { center: 2.6, width: 1.9, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, 0, -hd, 0, cfg.w, wt, 'x', [
      { center: 2.2, width: 1.9, kind: 'door', material: 'metal' },
      { center: -2.6, width: 1.9, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, -hw, 0, 0, cfg.d, wt, 'z', [
      { center: 0, width: 2.0, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, hw, 0, 0, cfg.d, wt, 'z', [
      { center: 0, width: 2.0, kind: 'window' },
    ], 'exterior');

    // Upper mezzanine floor & open stairwell
    addFloorOrRoofSlab(bp, -1.8, FLOOR_HEIGHT - 0.05, 0, 9.2, 0.22, cfg.d - 0.2, 'floor');
    addFloorOrRoofSlab(bp, 4.5, FLOOR_HEIGHT - 0.05, -3.9, 3.6, 0.22, 2.8, 'floor');
    addFloorOrRoofSlab(bp, 4.5, FLOOR_HEIGHT - 0.05, 3.9, 3.6, 0.22, 2.8, 'floor');
    addStaircase(bp, 4.5, 2.4, -2.4, 2.2, 0);

    buildSegmentedWall(bp, 0, hd, 1, cfg.w, wt, 'x', [
      { center: -3.0, width: 2.0, kind: 'window' },
      { center: 2.2, width: 2.0, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, 0, -hd, 1, cfg.w, wt, 'x', [
      { center: -2.5, width: 2.0, kind: 'window' },
      { center: 2.5, width: 2.0, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, -hw, 0, 1, cfg.d, wt, 'z', [
      { center: 0, width: 2.0, kind: 'window' },
    ], 'exterior');
    buildSegmentedWall(bp, hw, 0, 1, cfg.d, wt, 'z', [
      { center: 0, width: 2.0, kind: 'window' },
    ], 'exterior');

    addFloorOrRoofSlab(bp, 0, FLOOR_HEIGHT * 2, 0, cfg.w + 0.5, 0.26, cfg.d + 0.5, 'roof');

    addFurniture(bp, 'crate', -4.2, 0, -3.2, 1.4, 1.2, 1.4);
    addFurniture(bp, 'crate', -2.4, 0, 2.8, 1.3, 1.0, 1.3);
    addFurniture(bp, 'crate', -4.0, 1, -2.8, 1.5, 1.1, 1.5);
    addFurniture(bp, 'table', -1.8, 1, 2.5, 1.8, 0.75, 1.0);

    addLootSpot(bp, -2.6, 0, 0.4, 0.35, 2);
    addLootSpot(bp, -3.5, 1, 0.2, 0.35, 3);
    addLootSpot(bp, -1.8, 1, 2.5, 0.95, 3);
  }

  return bp;
}

const LOOT_LABELS: Record<LootKind, string> = {
  ar: 'M416 Striker AR',
  smg: 'MP5 Blitz SMG',
  shotgun: 'SPAS-12 Breacher',
  sniper: 'AWM Apex Sniper',
  pistol: 'G18 Tactical',
  ammo_light: 'Light Ammo (45)',
  ammo_heavy: 'Heavy Ammo (40)',
  ammo_shells: '12G Shells (16)',
  ammo_sniper: '.300 Mag (10)',
  medkit: 'Combat Medkit (+60 HP)',
  bandage: 'Field Bandage (+25 HP)',
  vest_lv2: 'Tactical Vest Lv.2',
  vest_lv3: 'Apex Armor Lv.3',
  helmet: 'Ballistic Helmet',
};

function pickLootForTier(tier: 1 | 2 | 3, rand: () => number): LootKind {
  const r = rand();
  if (tier === 3) {
    if (r < 0.22) return 'sniper';
    if (r < 0.48) return 'ar';
    if (r < 0.68) return 'vest_lv3';
    if (r < 0.84) return 'medkit';
    return 'ammo_sniper';
  }
  if (tier === 2) {
    if (r < 0.24) return 'ar';
    if (r < 0.44) return 'shotgun';
    if (r < 0.62) return 'smg';
    if (r < 0.76) return 'vest_lv2';
    if (r < 0.88) return 'helmet';
    return 'medkit';
  }
  // tier 1
  if (r < 0.24) return 'smg';
  if (r < 0.40) return 'shotgun';
  if (r < 0.56) return 'bandage';
  if (r < 0.72) return 'ammo_light';
  if (r < 0.88) return 'ammo_heavy';
  return 'ammo_shells';
}

export function buildWorldLayout(seed = 4242): WorldLayout {
  const rand = mulberry32(seed);
  const buildings: BuildingBlueprint[] = [];
  const colliders: AABB[] = [];
  const ramps: RampCollider[] = [];
  const doors: DoorSpec[] = [];
  const windows: WindowOpening[] = [];
  const lootSpawns: InitialLootSpawn[] = [];

  for (const anchor of BUILDING_ANCHORS) {
    const bp = constructBlueprint(anchor);
    buildings.push(bp);
    colliders.push(...bp.colliders);
    ramps.push(...bp.ramps);
    doors.push(...bp.doors);
    windows.push(...bp.windows);

    for (let i = 0; i < bp.lootSpots.length; i++) {
      const spot = bp.lootSpots[i];
      const kind = pickLootForTier(spot.tier, rand);
      lootSpawns.push({
        id: `loot_${bp.id}_${i}`,
        kind,
        x: spot.x,
        y: spot.y,
        z: spot.z,
        label: LOOT_LABELS[kind],
      });
    }
  }

  // Natural Trees & Rocks scattered outside buildings & roads
  const trees: TreeSpec[] = [];
  const rocks: RockSpec[] = [];

  const nearBuilding = (x: number, z: number, pad = 12): boolean => {
    for (const b of buildings) {
      if (Math.abs(x - b.x) < b.width * 0.5 + pad && Math.abs(z - b.z) < b.depth * 0.5 + pad) {
        return true;
      }
    }
    return false;
  };

  let attempts = 0;
  while (trees.length < 190 && attempts < 1400) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const rad = 20 + rand() * (ISLAND_RADIUS - 34);
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const y = terrainHeight(x, z);
    if (y < 0.7 || isOnRoad(x, z) || nearBuilding(x, z, 11)) continue;
    const variant: TreeSpec['variant'] = rad > ISLAND_RADIUS - 48 ? 'palm' : rand() > 0.42 ? 'pine' : 'oak';
    trees.push({
      x,
      y,
      z,
      scale: 0.85 + rand() * 0.55,
      rotY: rand() * Math.PI * 2,
      variant,
    });
  }

  attempts = 0;
  while (rocks.length < 75 && attempts < 800) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const rad = 18 + rand() * (ISLAND_RADIUS - 26);
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    const y = terrainHeight(x, z);
    if (y < 0.2 || isOnRoad(x, z) || nearBuilding(x, z, 10)) continue;
    const sx = 1.2 + rand() * 2.1;
    const sy = 0.9 + rand() * 1.4;
    const sz = 1.2 + rand() * 2.0;
    rocks.push({
      x,
      y,
      z,
      scaleX: sx,
      scaleY: sy,
      scaleZ: sz,
      rotY: rand() * Math.PI * 2,
    });
    colliders.push({
      minX: x - sx * 0.75,
      maxX: x + sx * 0.75,
      minY: y - 0.5,
      maxY: y + sy * 1.1,
      minZ: z - sz * 0.75,
      maxZ: z + sz * 0.75,
      kind: 'rock',
    });
  }

  // Drivable Cars, Bikes & Jeeps parked along roads & compounds
  const vehiclePlacements: Array<{ kind: VehicleKind; x: number; z: number; yaw: number }> = [
    { kind: 'jeep', x: 7.5, z: -48, yaw: 0.1 },
    { kind: 'car', x: -7.5, z: 4, yaw: Math.PI * 0.5 },
    { kind: 'bike', x: 10, z: 24, yaw: -0.4 },
    { kind: 'jeep', x: 66, z: -72, yaw: 1.2 },
    { kind: 'car', x: -64, z: 76, yaw: 0.7 },
    { kind: 'bike', x: -82, z: -78, yaw: -0.8 },
    { kind: 'jeep', x: 78, z: 74, yaw: 2.1 },
    { kind: 'bike', x: 0, z: -115, yaw: Math.PI * 0.5 },
    { kind: 'car', x: -118, z: -4, yaw: 0 },
    { kind: 'jeep', x: 118, z: 4, yaw: Math.PI },
    { kind: 'bike', x: 42, z: 110, yaw: 1.5 },
    { kind: 'car', x: -42, z: -112, yaw: -1.4 },
  ];

  const vehicleSpawns: InitialVehicleSpawn[] = vehiclePlacements.map((vp, idx) => ({
    id: `veh_${idx}_${vp.kind}`,
    kind: vp.kind,
    x: vp.x,
    y: terrainHeight(vp.x, vp.z),
    z: vp.z,
    yaw: vp.yaw,
  }));

  return {
    seed,
    buildings,
    colliders,
    ramps,
    doors,
    windows,
    trees,
    rocks,
    lootSpawns,
    vehicleSpawns,
  };
}

// Compute supporting surface Y beneath (x, z) given current feetY
export function sampleSupportHeight(
  world: WorldLayout,
  x: number,
  z: number,
  currentFeetY: number
): number {
  let supportY = terrainHeight(x, z);

  // Check staircase ramps
  for (let i = 0; i < world.ramps.length; i++) {
    const r = world.ramps[i];
    if (x >= r.minX - 0.35 && x <= r.maxX + 0.35 && z >= r.minZ - 0.35 && z <= r.maxZ + 0.35) {
      const t =
        r.axis === 'z'
          ? Math.max(0, Math.min(1, (z - r.minZ) / Math.max(0.01, r.maxZ - r.minZ)))
          : Math.max(0, Math.min(1, (x - r.minX) / Math.max(0.01, r.maxX - r.minX)));
      const rampY = r.yStart + (r.yEnd - r.yStart) * t;
      if (rampY <= currentFeetY + 0.95 && rampY > supportY) {
        supportY = rampY;
      }
    }
  }

  // Check floor / roof / sturdy crate slabs
  for (let i = 0; i < world.colliders.length; i++) {
    const c = world.colliders[i];
    if (c.kind === 'floor' || c.kind === 'roof' || c.kind === 'furniture') {
      if (x >= c.minX - 0.15 && x <= c.maxX + 0.15 && z >= c.minZ - 0.15 && z <= c.maxZ + 0.15) {
        if (c.maxY <= currentFeetY + 0.72 && c.maxY > supportY) {
          supportY = c.maxY;
        }
      }
    }
  }

  return supportY;
}

// Compute active closed-door AABBs dynamically
export function getDoorAABB(door: DoorSpec, open: boolean): AABB | null {
  if (open) return null; // Open doors let players walk freely through
  const ang = door.closedAngle;
  const ex = door.hingeX + Math.cos(ang) * door.width;
  const ez = door.hingeZ - Math.sin(ang) * door.width;
  const minX = Math.min(door.hingeX, ex) - 0.14;
  const maxX = Math.max(door.hingeX, ex) + 0.14;
  const minZ = Math.min(door.hingeZ, ez) - 0.14;
  const maxZ = Math.max(door.hingeZ, ez) + 0.14;
  return {
    minX,
    maxX,
    minY: door.baseY,
    maxY: door.baseY + door.height,
    minZ,
    maxZ,
    kind: 'wall',
    buildingId: door.buildingId,
  };
}

// Push cylinder (x, feetY..feetY+height, radius) out of horizontal AABBs
export function resolveHorizontalCollision(
  world: WorldLayout,
  doorOpenMap: Map<string, boolean>,
  x: number,
  feetY: number,
  z: number,
  radius: number,
  height: number
): { x: number; z: number } {
  let nx = x;
  let nz = z;

  const pushBox = (c: AABB) => {
    // Only collide if vertically overlapping body (leave small step tolerance 0.38m)
    if (feetY + 0.38 >= c.maxY || feetY + height - 0.1 <= c.minY) return;
    const closestX = Math.max(c.minX, Math.min(nx, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(nz, c.maxZ));
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq > 0.000001) {
        const dist = Math.sqrt(distSq);
        const pen = radius - dist;
        nx += (dx / dist) * pen;
        nz += (dz / dist) * pen;
      } else {
        // Inside AABB: push out nearest edge
        const toLeft = Math.abs(nx - c.minX);
        const toRight = Math.abs(c.maxX - nx);
        const toTop = Math.abs(nz - c.minZ);
        const toBot = Math.abs(c.maxZ - nz);
        const m = Math.min(toLeft, toRight, toTop, toBot);
        if (m === toLeft) nx = c.minX - radius;
        else if (m === toRight) nx = c.maxX + radius;
        else if (m === toTop) nz = c.minZ - radius;
        else nz = c.maxZ + radius;
      }
    }
  };

  for (let i = 0; i < world.colliders.length; i++) {
    const c = world.colliders[i];
    if (c.kind === 'floor' || c.kind === 'roof') continue;
    pushBox(c);
  }

  for (let i = 0; i < world.doors.length; i++) {
    const d = world.doors[i];
    if (Math.abs(d.hingeX - nx) > 5 || Math.abs(d.hingeZ - nz) > 5) continue;
    const aabb = getDoorAABB(d, doorOpenMap.get(d.id) ?? false);
    if (aabb) pushBox(aabb);
  }

  // Clamp to island outer coast
  const r = Math.hypot(nx, nz);
  if (r > ISLAND_RADIUS - 4) {
    const s = (ISLAND_RADIUS - 4) / r;
    nx *= s;
    nz *= s;
  }

  return { x: nx, z: nz };
}

// Ray vs AABB slab check for bullet occlusion against buildings/closed doors/rocks
export function raycastWorldBlockingDist(
  world: WorldLayout,
  doorOpenMap: Map<string, boolean>,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number
): number {
  let closest = maxDist;
  const invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
  const invY = Math.abs(dy) > 1e-6 ? 1 / dy : 1e9;
  const invZ = Math.abs(dz) > 1e-6 ? 1 / dz : 1e9;

  const testBox = (b: AABB) => {
    const t1 = (b.minX - ox) * invX;
    const t2 = (b.maxX - ox) * invX;
    const t3 = (b.minY - oy) * invY;
    const t4 = (b.maxY - oy) * invY;
    const t5 = (b.minZ - oz) * invZ;
    const t6 = (b.maxZ - oz) * invZ;
    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));
    if (tmax >= 0 && tmin <= tmax && tmin >= 0 && tmin < closest) {
      closest = tmin;
    }
  };

  for (let i = 0; i < world.colliders.length; i++) {
    testBox(world.colliders[i]);
  }
  for (let i = 0; i < world.doors.length; i++) {
    const d = world.doors[i];
    const box = getDoorAABB(d, doorOpenMap.get(d.id) ?? false);
    if (box) testBox(box);
  }
  return closest;
}
