import * as THREE from 'three';
import {
  ISLAND_RADIUS,
  isOnRoad,
  terrainHeight,
  type BuildingBlueprint,
  type DoorSpec,
  type WorldLayout,
} from '../shared/worldSpec';
import { createFurnitureMesh } from './models';
import type { ProceduralTextureSet } from './textures';

export interface DoorVisualHandle {
  spec: DoorSpec;
  pivot: THREE.Group;
  open: boolean;
  currentAngle: number;
}

export interface BuiltWorldMeshes {
  group: THREE.Group;
  doorHandles: Map<string, DoorVisualHandle>;
  waterMesh: THREE.Mesh;
  safeZoneMesh: THREE.Mesh;
  dispose: () => void;
}

export function buildThreeWorld(
  layout: WorldLayout,
  textures: ProceduralTextureSet
): BuiltWorldMeshes {
  const group = new THREE.Group();
  const doorHandles = new Map<string, DoorVisualHandle>();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Sky Dome (smooth atmospheric zenith-to-horizon gradient)
  const skyGeo = new THREE.SphereGeometry(720, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1d4ed8) },
      horizonColor: { value: new THREE.Color(0xbae6fd) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y * 1.4, 0.0, 1.0);
        gl_FragColor = vec4(mix(horizonColor, topColor, pow(h, 0.65)), 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // 2. Island Terrain with Vertex Colors (Beach Sand, Grass, Hills, Asphalt Roads)
  const terrainSize = 540;
  const segs = 120;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(0xe6d2a2);
  const cGrass = new THREE.Color(0x4d7c38);
  const cHill = new THREE.Color(0x3f622c);
  const cRoad = new THREE.Color(0x333842);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = terrainHeight(x, z);
    pos.setY(i, y);

    const dist = Math.hypot(x, z);
    if (isOnRoad(x, z)) {
      cTmp.copy(cRoad);
    } else if (dist > ISLAND_RADIUS - 32 || y < 0.85) {
      cTmp.copy(cSand);
    } else {
      const hBlend = Math.max(0, Math.min(1, (y - 2.0) / 5.5));
      cTmp.copy(cGrass).lerp(cHill, hBlend);
    }
    colors[i * 3] = cTmp.r;
    colors[i * 3 + 1] = cTmp.g;
    colors[i * 3 + 2] = cTmp.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // 3. Surrounding Ocean Water
  const waterGeo = new THREE.PlaneGeometry(1600, 1600);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0369a1,
    roughness: 0.16,
    metalness: 0.15,
    clearcoat: 0.8,
    transparent: true,
    opacity: 0.92,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -0.35;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);
  disposables.push(waterGeo, waterMat);

  // 4. Shared Building Materials
  const sharedFloorMat = new THREE.MeshStandardMaterial({
    map: textures.floorWood,
    roughness: 0.78,
  });
  const sharedTileMat = new THREE.MeshStandardMaterial({
    map: textures.floorTile,
    roughness: 0.52,
  });
  const sharedRoofMat = new THREE.MeshStandardMaterial({
    map: textures.roofShingle,
    roughness: 0.86,
  });
  const sharedStairMat = new THREE.MeshStandardMaterial({
    color: 0x78553a,
    roughness: 0.8,
  });
  const doorWoodMat = new THREE.MeshStandardMaterial({
    map: textures.doorWood,
    roughness: 0.65,
  });
  const doorMetalMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.45,
    metalness: 0.65,
  });
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.15,
    transparent: true,
    opacity: 0.55,
  });
  disposables.push(
    sharedFloorMat,
    sharedTileMat,
    sharedRoofMat,
    sharedStairMat,
    doorWoodMat,
    doorMetalMat,
    doorGlassMat
  );

  // 5. Construct all 18 Enterable Buildings
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  disposables.push(unitBox);

  const buildWalls = (bp: BuildingBlueprint) => {
    const extTex =
      bp.archetype === 'abandoned'
        ? textures.wallConcrete
        : bp.archetype === 'school' || bp.archetype === 'apartment'
        ? textures.wallBrick
        : textures.wallStucco;

    const extMat = new THREE.MeshStandardMaterial({
      color: bp.wallColor,
      map: extTex,
      roughness: 0.85,
    });
    const intMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.9,
    });
    const roofTintMat = sharedRoofMat.clone();
    roofTintMat.color.setHex(bp.roofColor);
    disposables.push(extMat, intMat, roofTintMat);

    for (const seg of bp.wallsVisual) {
      let mat = extMat;
      if (seg.role === 'interior') mat = intMat;
      else if (seg.role === 'floor' || seg.role === 'balcony') {
        mat = bp.archetype === 'shop' || bp.archetype === 'school' || bp.archetype === 'abandoned'
          ? sharedTileMat
          : sharedFloorMat;
      } else if (seg.role === 'roof') {
        mat = roofTintMat;
      }
      const mesh = new THREE.Mesh(unitBox, mat);
      mesh.position.set(seg.x, seg.y, seg.z);
      mesh.scale.set(seg.w, seg.h, seg.d);
      mesh.castShadow = seg.role !== 'floor';
      mesh.receiveShadow = true;
      group.add(mesh);
    }

    // Stair steps
    for (const st of bp.stairVisuals) {
      const m = new THREE.Mesh(unitBox, sharedStairMat);
      m.position.set(st.x, st.y, st.z);
      m.scale.set(st.w, st.h, st.d);
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }

    // Furniture inside rooms
    for (const f of bp.furniture) {
      group.add(createFurnitureMesh(f));
    }

    // Interactive Doors
    for (const d of bp.doors) {
      const pivot = new THREE.Group();
      pivot.position.set(d.hingeX, d.baseY, d.hingeZ);
      pivot.rotation.y = d.closedAngle;

      const mat =
        d.materialKind === 'metal'
          ? doorMetalMat
          : d.materialKind === 'glass'
          ? doorGlassMat
          : doorWoodMat;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(d.width, d.height - 0.04, 0.1), mat);
      leaf.position.set(d.width * 0.5, d.height * 0.5, 0);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      pivot.add(leaf);
      group.add(pivot);

      doorHandles.set(d.id, {
        spec: d,
        pivot,
        open: false,
        currentAngle: d.closedAngle,
      });
    }
  };

  for (const bp of layout.buildings) {
    buildWalls(bp);
  }

  // 6. InstancedMesh Trees (Trunks + Foliage Crowns)
  const treeCount = layout.trees.length;
  if (treeCount > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 3.6, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
    const crownGeo = new THREE.ConeGeometry(2.05, 5.2, 8);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x2d6a36, roughness: 0.82 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    trunks.castShadow = true;
    crowns.castShadow = true;
    crowns.receiveShadow = true;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < treeCount; i++) {
      const t = layout.trees[i];
      dummy.position.set(t.x, t.y + 1.7 * t.scale, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, t.y + 4.9 * t.scale, t.z);
      dummy.scale.set(
        t.variant === 'palm' ? t.scale * 1.25 : t.scale,
        t.variant === 'palm' ? t.scale * 0.65 : t.scale,
        t.variant === 'palm' ? t.scale * 1.25 : t.scale
      );
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    group.add(trunks, crowns);
    disposables.push(trunkGeo, trunkMat, crownGeo, crownMat);
  }

  // 7. InstancedMesh Rocks
  const rockCount = layout.rocks.length;
  if (rockCount > 0) {
    const rockGeo = new THREE.DodecahedronGeometry(0.95, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.92 });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rocks.castShadow = true;
    rocks.receiveShadow = true;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < rockCount; i++) {
      const r = layout.rocks[i];
      dummy.position.set(r.x, r.y + r.scaleY * 0.35, r.z);
      dummy.rotation.set(0.2, r.rotY, 0.15);
      dummy.scale.set(r.scaleX, r.scaleY, r.scaleZ);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.instanceMatrix.needsUpdate = true;
    rocks.computeBoundingSphere();
    group.add(rocks);
    disposables.push(rockGeo, rockMat);
  }

  // 8. Electromagnetic Safe Zone Barrier Dome
  const zoneGeo = new THREE.CylinderGeometry(1, 1, 190, 56, 1, true);
  const zoneMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const safeZoneMesh = new THREE.Mesh(zoneGeo, zoneMat);
  safeZoneMesh.position.y = 75;
  group.add(safeZoneMesh);
  disposables.push(zoneGeo, zoneMat);

  return {
    group,
    doorHandles,
    waterMesh,
    safeZoneMesh,
    dispose() {
      for (const d of disposables) d.dispose();
    },
  };
}
