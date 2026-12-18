import * as THREE from 'three';
import {
  CHARACTERS,
  VEHICLE_DEFS,
  WEAPONS,
  type CharacterId,
  type LootKind,
  type VehicleKind,
  type WeaponId,
} from '../shared/protocol';
import type { FurnitureSpec } from '../shared/worldSpec';

export interface OperativeRig {
  root: THREE.Group;
  body: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  rightArm: THREE.Group;
  gunMesh: THREE.Mesh;
  chuteGroup: THREE.Group;
  shieldAura: THREE.Mesh;
  hitCylinder: THREE.Mesh;
  setWeaponColor: (w: WeaponId) => void;
}

export function createOperativeRig(
  charId: CharacterId,
  isTeammate: boolean,
  combatantId: string
): OperativeRig {
  const def = CHARACTERS[charId];
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: def.primaryColor,
    roughness: 0.52,
    metalness: 0.12,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: def.secondaryColor,
    roughness: 0.65,
    metalness: 0.15,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: def.accentColor,
    roughness: 0.35,
    metalness: 0.4,
    emissive: def.accentColor,
    emissiveIntensity: 0.12,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: def.skinColor,
    roughness: 0.7,
  });

  // Legs (articulated)
  const legGeo = new THREE.BoxGeometry(0.18, 0.72, 0.2);
  const leftLeg = new THREE.Mesh(legGeo, secondaryMat);
  leftLeg.position.set(-0.14, 0.36, 0);
  leftLeg.castShadow = true;
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, secondaryMat);
  rightLeg.position.set(0.14, 0.36, 0);
  rightLeg.castShadow = true;
  body.add(rightLeg);

  // Torso jacket + tactical vest
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.66, 0.3), primaryMat);
  torso.position.set(0, 1.03, 0);
  torso.castShadow = true;
  body.add(torso);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.34), secondaryMat);
  vest.position.set(0, 1.07, 0);
  body.add(vest);

  // Tactical backpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.18), secondaryMat);
  pack.position.set(0, 1.06, -0.22);
  pack.castShadow = true;
  body.add(pack);

  // Left arm
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.56, 0.16), primaryMat);
  leftArm.position.set(-0.34, 1.04, 0.08);
  leftArm.rotation.x = -0.35;
  leftArm.castShadow = true;
  body.add(leftArm);

  // Right arm + weapon mount
  const rightArm = new THREE.Group();
  rightArm.position.set(0.33, 1.24, 0.04);
  const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.54, 0.16), primaryMat);
  armMesh.position.set(0, -0.18, 0.18);
  armMesh.rotation.x = -Math.PI * 0.42;
  rightArm.add(armMesh);

  const gunMat = new THREE.MeshStandardMaterial({
    color: WEAPONS.ar.color,
    roughness: 0.35,
    metalness: 0.65,
  });
  const gunMesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.72), gunMat);
  gunMesh.position.set(-0.04, -0.16, 0.54);
  gunMesh.castShadow = true;
  rightArm.add(gunMesh);
  body.add(rightArm);

  // Head + distinct character headgear
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.3), skinMat);
  head.position.set(0, 1.54, 0);
  head.castShadow = true;
  body.add(head);

  if (charId === 'aegis') {
    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.35), accentMat);
    helmet.position.set(0, 1.66, 0);
    body.add(helmet);
  } else if (charId === 'phantom') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.34, 6), primaryMat);
    hood.position.set(0, 1.72, -0.02);
    body.add(hood);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.12), accentMat);
    visor.position.set(0, 1.56, 0.13);
    body.add(visor);
  } else if (charId === 'lifeline') {
    const headband = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.32), accentMat);
    headband.position.set(0, 1.62, 0);
    body.add(headband);
  } else {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.1, 10), accentMat);
    beret.position.set(0.03, 1.7, 0);
    beret.rotation.z = -0.18;
    body.add(beret);
  }

  // Parachute Canopy (hidden unless gliding)
  const chuteGroup = new THREE.Group();
  chuteGroup.visible = false;
  chuteGroup.position.set(0, 3.2, 0);
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.48),
    new THREE.MeshStandardMaterial({
      color: isTeammate ? 0x38bdf8 : def.accentColor,
      roughness: 0.65,
      side: THREE.DoubleSide,
    })
  );
  chuteGroup.add(canopy);
  const cordMat = new THREE.LineBasicMaterial({ color: 0xe2e8f0 });
  const cordPts = [
    new THREE.Vector3(-1.3, 0.1, 0),
    new THREE.Vector3(-0.25, -1.9, 0),
    new THREE.Vector3(1.3, 0.1, 0),
    new THREE.Vector3(0.25, -1.9, 0),
  ];
  const cords = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cordPts), cordMat);
  chuteGroup.add(cords);
  root.add(chuteGroup);

  // Ability aura ring
  const shieldAura = new THREE.Mesh(
    new THREE.TorusGeometry(0.65, 0.04, 8, 24),
    new THREE.MeshBasicMaterial({ color: def.accentColor, transparent: true, opacity: 0.75 })
  );
  shieldAura.rotation.x = Math.PI / 2;
  shieldAura.position.y = 0.95;
  shieldAura.visible = false;
  root.add(shieldAura);

  // Invisible raycast target cylinder for crisp third-person shooting hit detection
  const hitCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 1.82, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitCylinder.position.y = 0.91;
  hitCylinder.userData.combatantId = combatantId;
  root.add(hitCylinder);

  return {
    root,
    body,
    leftLeg,
    rightLeg,
    rightArm,
    gunMesh,
    chuteGroup,
    shieldAura,
    hitCylinder,
    setWeaponColor(w: WeaponId) {
      gunMat.color.setHex(WEAPONS[w].color);
    },
  };
}

export function createVehicleModel(kind: VehicleKind): { group: THREE.Group; wheels: THREE.Mesh[] } {
  const def = VEHICLE_DEFS[kind];
  const group = new THREE.Group();
  const wheels: THREE.Mesh[] = [];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: def.color,
    roughness: 0.32,
    metalness: 0.65,
    clearcoat: 0.7,
    clearcoatRoughness: 0.2,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.7,
    metalness: 0.35,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.1,
    metalness: 0.1,
    transparent: true,
    opacity: 0.6,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
  });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 0.85,
  });

  if (kind === 'bike') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 1.85), bodyMat);
    frame.position.set(0, 0.68, 0);
    frame.castShadow = true;
    group.add(frame);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.75), trimMat);
    seat.position.set(0, 0.94, -0.18);
    group.add(seat);

    const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.08), trimMat);
    handlebar.position.set(0, 1.12, 0.56);
    group.add(handlebar);

    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.12), lampMat);
    headlight.position.set(0, 0.96, 0.82);
    group.add(headlight);

    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.18, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const z of [0.75, -0.75]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(0, 0.36, z);
      w.castShadow = true;
      group.add(w);
      wheels.push(w);
    }
  } else if (kind === 'car') {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.65, 4.15), bodyMat);
    chassis.position.set(0, 0.68, 0);
    chassis.castShadow = true;
    group.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.62, 2.05), bodyMat);
    cabin.position.set(0, 1.25, -0.18);
    cabin.castShadow = true;
    group.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.5, 2.1), glassMat);
    windshield.position.set(0, 1.24, -0.18);
    group.add(windshield);

    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.24, 0.18), trimMat);
    bumperF.position.set(0, 0.45, 2.1);
    group.add(bumperF);

    for (const lx of [-0.68, 0.68]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.1), lampMat);
      hl.position.set(lx, 0.72, 2.08);
      group.add(hl);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.26, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.98, 1.32],
      [0.98, 1.32],
      [-0.98, -1.32],
      [0.98, -1.32],
    ]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.38, wz);
      w.castShadow = true;
      group.add(w);
      wheels.push(w);
    }
  } else {
    // Rugged Military 4x4 Jeep
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.76, 4.25), bodyMat);
    chassis.position.set(0, 0.85, 0);
    chassis.castShadow = true;
    group.add(chassis);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.22, 1.3), trimMat);
    hood.position.set(0, 1.26, 1.35);
    group.add(hood);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.62, 0.12), glassMat);
    windshield.position.set(0, 1.52, 0.58);
    windshield.rotation.x = -0.18;
    group.add(windshield);

    const roofCage = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.1, 2.2), trimMat);
    roofCage.position.set(0, 1.92, -0.58);
    group.add(roofCage);

    for (const [px, pz] of [
      [-0.86, 0.42],
      [0.86, 0.42],
      [-0.86, -1.62],
      [0.86, -1.62],
    ]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.1), trimMat);
      pillar.position.set(px, 1.55, pz);
      group.add(pillar);
    }

    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 14), tireMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 1.0, -2.22);
    group.add(spare);

    for (const lx of [-0.72, 0.72]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 10), lampMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(lx, 0.92, 2.15);
      group.add(hl);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-1.06, 1.38],
      [1.06, 1.38],
      [-1.06, -1.38],
      [1.06, -1.38],
    ]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.48, wz);
      w.castShadow = true;
      group.add(w);
      wheels.push(w);
    }
  }

  return { group, wheels };
}

export function createFurnitureMesh(f: FurnitureSpec): THREE.Group {
  const g = new THREE.Group();
  g.position.set(f.x, f.y, f.z);
  g.rotation.y = f.rotY;

  const wood = new THREE.MeshStandardMaterial({ color: 0x784824, roughness: 0.75 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 });
  const fabric = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.85 });
  const sheet = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });

  if (f.kind === 'bed') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(f.w, f.h * 0.45, f.d), wood);
    frame.position.y = -f.h * 0.25;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(f.w * 0.94, f.h * 0.38, f.d * 0.92), sheet);
    mattress.position.y = 0.05;
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(f.w * 0.65, f.h * 0.41, f.d * 0.94), fabric);
    blanket.position.set(f.w * 0.14, 0.07, 0);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, f.d * 0.55), sheet);
    pillow.position.set(-f.w * 0.34, 0.22, 0);
    g.add(frame, mattress, blanket, pillow);
  } else if (f.kind === 'kitchen_counter') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(f.w, f.h * 0.86, f.d), wood);
    base.position.y = -f.h * 0.07;
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(f.w + 0.08, f.h * 0.14, f.d + 0.08),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 })
    );
    top.position.y = f.h * 0.43;
    const stove = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.65), darkMetal);
    stove.position.set(f.w * 0.2, f.h * 0.51, 0);
    g.add(base, top, stove);
  } else if (f.kind === 'sofa') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(f.w, f.h * 0.5, f.d), fabric);
    base.position.y = -f.h * 0.22;
    const back = new THREE.Mesh(new THREE.BoxGeometry(f.w, f.h * 0.55, f.d * 0.26), fabric);
    back.position.set(0, f.h * 0.18, -f.d * 0.36);
    g.add(base, back);
  } else if (f.kind === 'table' || f.kind === 'desk') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(f.w, 0.1, f.d), wood);
    top.position.y = f.h * 0.44;
    const legGeo = new THREE.BoxGeometry(0.1, f.h * 0.88, 0.1);
    for (const [lx, lz] of [
      [-f.w * 0.42, -f.d * 0.4],
      [f.w * 0.42, -f.d * 0.4],
      [-f.w * 0.42, f.d * 0.4],
      [f.w * 0.42, f.d * 0.4],
    ]) {
      const leg = new THREE.Mesh(legGeo, darkMetal);
      leg.position.set(lx, -0.05, lz);
      g.add(leg);
    }
    g.add(top);
  } else if (f.kind === 'chalkboard') {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(f.w, f.h, f.d),
      new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.9 })
    );
    const frame = new THREE.Mesh(new THREE.BoxGeometry(f.w + 0.12, 0.08, f.d + 0.08), wood);
    frame.position.y = -f.h * 0.5;
    g.add(board, frame);
  } else if (f.kind === 'crate') {
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(f.w, f.h, f.d),
      new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.85 })
    );
    const band = new THREE.Mesh(new THREE.BoxGeometry(f.w + 0.04, 0.12, f.d + 0.04), darkMetal);
    g.add(crate, band);
  } else {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(f.w, f.h, f.d), wood);
    g.add(shelf);
  }

  g.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return g;
}

export function createLootMesh(kind: LootKind): THREE.Group {
  const g = new THREE.Group();
  let color = 0x94a3b8;
  if (kind === 'sniper') color = 0xfacc15;
  else if (kind === 'ar' || kind === 'vest_lv3') color = 0xa855f7;
  else if (kind === 'shotgun' || kind === 'smg' || kind === 'vest_lv2') color = 0x38bdf8;
  else if (kind === 'medkit' || kind === 'bandage') color = 0xef4444;
  else if (kind === 'helmet') color = 0x3b82f6;
  else color = 0x4ade80;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.38, 16),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  g.add(ring);

  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.32,
    metalness: 0.45,
    emissive: color,
    emissiveIntensity: 0.25,
  });

  if (kind === 'ar' || kind === 'smg' || kind === 'shotgun' || kind === 'sniper' || kind === 'pistol') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.75), mat);
    body.position.y = 0.22;
    body.rotation.z = 0.2;
    g.add(body);
  } else if (kind === 'medkit' || kind === 'bandage') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.32), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    box.position.y = 0.2;
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.08), mat);
    cross.position.y = 0.33;
    g.add(box, cross);
  } else if (kind === 'vest_lv2' || kind === 'vest_lv3' || kind === 'helmet') {
    const gear = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.28), mat);
    gear.position.y = 0.26;
    g.add(gear);
  } else {
    const ammo = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.22), mat);
    ammo.position.y = 0.18;
    g.add(ammo);
  }

  return g;
}
