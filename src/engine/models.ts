import * as THREE from 'three';
import {
  createCharacterFaceTexture,
  createPlasterTexture,
  createShingleTextures,
  createStoneWallTextures,
  FaceCharacter,
} from './textures';
import { NpcId } from '../types/game';

export interface NpcRig {
  group: THREE.Group;
  head: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  swordOnBack?: THREE.Group;
}

export interface MonsterRig {
  group: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Mesh;
  hitFlashMeshes: THREE.Mesh[];
  // Boss-only Phase 2 & Tail-Sweep components
  bossFacePhase1Tex?: THREE.Texture;
  bossFacePhase2Tex?: THREE.Texture;
  bossRedEyeGroup?: THREE.Group;
  bossRedLight?: THREE.PointLight;
  bossShieldMesh?: THREE.Mesh;
  tailPivot?: THREE.Group;
  sweepTelegraphMesh?: THREE.Mesh;
}

export interface ChestRig {
  group: THREE.Group;
  lidPivot: THREE.Group;
  glowMesh: THREE.Group;
}

export interface CookerRig {
  group: THREE.Group;
  steamGroup: THREE.Group;
  indicatorMat: THREE.MeshStandardMaterial;
}

export interface HutRig {
  group: THREE.Group;
  doorPosLocal: THREE.Vector3;
  bedPosLocal: THREE.Vector3;
  lanternLight: THREE.PointLight;
}

export interface ViewModelRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightPivot: THREE.Group;
  stickGroup: THREE.Group;
  swordGroup: THREE.Group;
  starTipMat: THREE.MeshStandardMaterial;
}

function addContactShadow(parent: THREE.Group, radius: number, shadowTex: THREE.Texture) {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const shadow = new THREE.Mesh(geo, mat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  parent.add(shadow);
}

function createHeartShape(size: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -size * 0.45);
  s.bezierCurveTo(size * 0.65, -size * 0.05, size * 0.65, size * 0.55, 0, size * 0.25);
  s.bezierCurveTo(-size * 0.65, size * 0.55, -size * 0.65, -size * 0.05, 0, -size * 0.45);
  return s;
}

export function createNpcRig(
  npcId: NpcId,
  anisotropy: number,
  shadowTex: THREE.Texture
): NpcRig {
  const group = new THREE.Group();
  addContactShadow(group, 0.9, shadowTex);

  const palette: Record<NpcId, { body: number; ear: number; accent: number; foot: number }> = {
    hachiware: { body: 0xffffff, ear: 0x75b3d8, accent: 0x75b3d8, foot: 0xffffff },
    chiikawa: { body: 0xffffff, ear: 0xffffff, accent: 0xff9ec2, foot: 0xffffff },
    shisa: { body: 0xfef7d6, ear: 0xfef7d6, accent: 0xe69567, foot: 0xfef7d6 },
    rakko: { body: 0xfdedcf, ear: 0x231f20, accent: 0xffffff, foot: 0x231f20 },
  };
  const pal = palette[npcId];

  const furMat = new THREE.MeshStandardMaterial({
    color: pal.body,
    roughness: 0.86,
    metalness: 0.0,
  });
  const earMat = new THREE.MeshStandardMaterial({
    color: pal.ear,
    roughness: 0.8,
    metalness: 0.0,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: pal.accent,
    roughness: 0.55,
    metalness: 0.04,
  });
  const footMat = new THREE.MeshStandardMaterial({
    color: pal.foot,
    roughness: 0.82,
    metalness: 0.0,
  });
  const innerEarMat = new THREE.MeshStandardMaterial({
    color: npcId === 'hachiware' ? 0x5c96bc : npcId === 'shisa' ? 0xe8b991 : 0xffcfd9,
    roughness: 0.88,
  });

  // 1. Plump cohesive bean-round torso
  const torsoGeo = new THREE.SphereGeometry(0.46, 28, 22);
  torsoGeo.scale(1.05, 1.06, 0.95);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.position.y = 0.52;
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);

  // 2. Detailed stubby feet with toe rounding
  const footGeo = new THREE.SphereGeometry(npcId === 'rakko' ? 0.1 : 0.128, 16, 12);
  footGeo.scale(1.0, 0.72, 1.25);
  const footL = new THREE.Mesh(footGeo, footMat);
  footL.position.set(-0.18, 0.09, 0.09);
  const footR = new THREE.Mesh(footGeo, footMat);
  footR.position.set(0.18, 0.09, 0.09);
  footL.castShadow = true;
  footR.castShadow = true;
  group.add(footL, footR);

  // 3. Articulated stubby arms with paw tips
  const armGeo = new THREE.CapsuleGeometry(0.095, 0.17, 8, 12);
  const leftArm = new THREE.Mesh(armGeo, npcId === 'rakko' ? footMat : furMat);
  leftArm.position.set(-0.45, 0.6, 0.13);
  leftArm.rotation.z = 0.72;
  leftArm.castShadow = true;

  const rightArm = new THREE.Mesh(armGeo, npcId === 'rakko' ? footMat : furMat);
  rightArm.position.set(0.45, 0.6, 0.13);
  rightArm.rotation.z = -0.72;
  rightArm.castShadow = true;
  group.add(leftArm, rightArm);

  // 4. Oversized round expressive head
  const faceTex = createCharacterFaceTexture(npcId as FaceCharacter, anisotropy);
  const headMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.76,
    metalness: 0.0,
  });
  const headGeo = new THREE.SphereGeometry(0.51, 32, 26);
  headGeo.scale(1.1, 0.96, 1.0);
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 1.09;
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  head.receiveShadow = true;
  group.add(head);

  // 5. Character-specific sculpted 3D anatomy & props
  if (npcId === 'hachiware') {
    // Pointed cat ears with sculpted inner ear pockets
    const catEarGeo = new THREE.ConeGeometry(0.175, 0.31, 16);
    const innerGeo = new THREE.ConeGeometry(0.095, 0.18, 12);
    const earL = new THREE.Mesh(catEarGeo, earMat);
    earL.position.set(-0.34, 1.5, 0.02);
    earL.rotation.z = 0.42;
    const inL = new THREE.Mesh(innerGeo, innerEarMat);
    inL.position.set(-0.33, 1.48, 0.08);
    inL.rotation.z = 0.42;

    const earR = new THREE.Mesh(catEarGeo, earMat);
    earR.position.set(0.34, 1.5, 0.02);
    earR.rotation.z = -0.42;
    const inR = new THREE.Mesh(innerGeo, innerEarMat);
    inR.position.set(0.33, 1.48, 0.08);
    inR.rotation.z = -0.42;
    group.add(earL, inL, earR, inR);

    // Cross-body strap + detailed sky-blue pochette bag with flap & silver snap button
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.38, 0.78, 0.2),
      new THREE.Vector3(0.0, 0.56, 0.43),
      new THREE.Vector3(0.38, 0.44, 0.24),
      new THREE.Vector3(0.38, 0.48, -0.24),
      new THREE.Vector3(-0.32, 0.78, -0.22),
    ]);
    const strap = new THREE.Mesh(
      new THREE.TubeGeometry(strapCurve, 28, 0.028, 8, true),
      new THREE.MeshStandardMaterial({ color: 0x6b4b38, roughness: 0.78 })
    );
    group.add(strap);

    const pouchGroup = new THREE.Group();
    pouchGroup.position.set(0.36, 0.4, 0.26);
    pouchGroup.rotation.y = 0.45;
    const pouchBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.21, 0.11), accentMat);
    const pouchFlap = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.1, 0.125),
      new THREE.MeshStandardMaterial({ color: 0x5c9ac4, roughness: 0.55 })
    );
    pouchFlap.position.set(0, 0.06, 0.005);
    const button = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10),
      new THREE.MeshStandardMaterial({ color: 0xfff5d6, metalness: 0.6, roughness: 0.25 })
    );
    button.rotation.x = Math.PI / 2;
    button.position.set(0, 0.02, 0.072);
    pouchGroup.add(pouchBody, pouchFlap, button);
    group.add(pouchGroup);

    // Curved cat tail
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.28, -0.43),
      new THREE.Vector3(0.14, 0.36, -0.64),
      new THREE.Vector3(0.25, 0.57, -0.6),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.056, 10, false), furMat);
    group.add(tail);
  } else if (npcId === 'chiikawa') {
    const roundEarGeo = new THREE.SphereGeometry(0.13, 16, 12);
    const innerEarGeo = new THREE.SphereGeometry(0.075, 12, 10);
    const earL = new THREE.Mesh(roundEarGeo, earMat);
    earL.position.set(-0.35, 1.5, 0.02);
    const inL = new THREE.Mesh(innerEarGeo, innerEarMat);
    inL.position.set(-0.35, 1.5, 0.085);

    const earR = new THREE.Mesh(roundEarGeo, earMat);
    earR.position.set(0.35, 1.5, 0.02);
    const inR = new THREE.Mesh(innerEarGeo, innerEarMat);
    inR.position.set(0.35, 1.5, 0.085);
    group.add(earL, inL, earR, inR);

    // Pink bear pochette with little bear ears + strap
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.024, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x7c5540, roughness: 0.78 })
    );
    strap.position.set(0, 0.56, 0);
    strap.rotation.set(0.38, 0.2, 0.52);
    group.add(strap);

    const pouchGroup = new THREE.Group();
    pouchGroup.position.set(0.34, 0.43, 0.28);
    pouchGroup.rotation.y = 0.45;
    const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), accentMat);
    pouch.scale.set(1.1, 0.95, 0.6);
    const bEarL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), accentMat);
    bEarL.position.set(-0.09, 0.1, 0);
    const bEarR = bEarL.clone();
    bEarR.position.x = 0.09;
    pouchGroup.add(pouch, bEarL, bEarR);
    group.add(pouchGroup);

    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), furMat);
    tail.position.set(0, 0.28, -0.45);
    group.add(tail);
  } else if (npcId === 'shisa') {
    const earGeo = new THREE.ConeGeometry(0.145, 0.23, 14);
    const inGeo = new THREE.ConeGeometry(0.075, 0.14, 10);
    const earL = new THREE.Mesh(earGeo, earMat);
    earL.position.set(-0.37, 1.48, 0.03);
    earL.rotation.z = 0.55;
    const inL = new THREE.Mesh(inGeo, innerEarMat);
    inL.position.set(-0.36, 1.46, 0.08);
    inL.rotation.z = 0.55;

    const earR = new THREE.Mesh(earGeo, earMat);
    earR.position.set(0.37, 1.48, 0.03);
    earR.rotation.z = -0.55;
    const inR = new THREE.Mesh(inGeo, innerEarMat);
    inR.position.set(0.36, 1.46, 0.08);
    inR.rotation.z = -0.55;
    group.add(earL, inL, earR, inR);

    // 4-lobe sculpted scalloped coral-apricot mane ruffles on each side + collar tufts
    const heights = [1.34, 1.15, 0.95, 0.78];
    const xPos = [0.47, 0.55, 0.54, 0.45];
    for (let i = 0; i < 4; i++) {
      const puffL = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 12), accentMat);
      puffL.scale.set(0.9, 1.02, 0.85);
      puffL.position.set(-xPos[i], heights[i], -0.02);
      puffL.castShadow = true;

      const puffR = puffL.clone();
      puffR.position.x = xPos[i];
      group.add(puffL, puffR);
    }

    // Curly lion tail with curved stem & flame-like puff
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.04, 0.28, -0.44),
      new THREE.Vector3(0.24, 0.34, -0.64),
      new THREE.Vector3(0.3, 0.54, -0.56),
    ]);
    const tailStem = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.045, 8, false), furMat);
    const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), accentMat);
    tailTuft.scale.set(1.0, 1.25, 0.9);
    tailTuft.position.set(0.3, 0.6, -0.55);
    group.add(tailStem, tailTuft);

    // Detailed Ramen Bento Box with sky-blue lid & ramen toppings inside
    const bentoGroup = new THREE.Group();
    bentoGroup.position.set(0.06, 0.44, 0.47);
    const bowl = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.16, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xf8f8f5, roughness: 0.35 })
    );
    const noodles = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.05, 14),
      new THREE.MeshStandardMaterial({ color: 0xf5cf6b, roughness: 0.7 })
    );
    noodles.position.y = 0.07;
    const chashu = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.025, 10),
      new THREE.MeshStandardMaterial({ color: 0xb86646, roughness: 0.65 })
    );
    chashu.position.set(0.05, 0.1, 0.02);
    const naruto = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.025, 10),
      new THREE.MeshStandardMaterial({ color: 0xffa6be, roughness: 0.5 })
    );
    naruto.position.set(-0.06, 0.1, -0.02);
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.045, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x6ec3f0, roughness: 0.4 })
    );
    lid.position.set(-0.28, 0.03, 0);
    lid.rotation.z = 0.35;
    bentoGroup.add(bowl, noodles, chashu, naruto, lid);
    group.add(bentoGroup);
  } else if (npcId === 'rakko') {
    const tinyEarGeo = new THREE.SphereGeometry(0.082, 12, 10);
    const earL = new THREE.Mesh(tinyEarGeo, earMat);
    earL.position.set(-0.51, 1.1, 0.02);
    const earR = new THREE.Mesh(tinyEarGeo, earMat);
    earR.position.set(0.51, 1.1, 0.02);
    group.add(earL, earR);

    // Multi-piece crisp white warrior cape & upturned collar + black clasp
    const capeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.58,
      side: THREE.DoubleSide,
    });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.078, 12, 26), capeMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.73;

    const capeBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.64, 0.66, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9),
      capeMat
    );
    capeBack.position.set(0, 0.44, -0.06);
    capeBack.castShadow = true;

    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), footMat);
    clasp.scale.set(1.3, 0.85, 0.7);
    clasp.position.set(0, 0.69, 0.46);

    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), furMat);
    tail.position.set(0, 0.28, -0.45);
    group.add(collar, capeBack, clasp, tail);
  }

  let swordOnBack: THREE.Group | undefined;
  if (npcId === 'rakko') {
    swordOnBack = createRakkoSwordMesh();
    swordOnBack.scale.setScalar(0.88);
    swordOnBack.position.set(0.16, 0.72, -0.49);
    swordOnBack.rotation.set(0.15, 0, -0.42);
    group.add(swordOnBack);
  }

  return { group, head, leftArm, rightArm, swordOnBack };
}

export function createRakkoSwordMesh(): THREE.Group {
  const sword = new THREE.Group();

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe6eef8,
    metalness: 0.88,
    roughness: 0.18,
    emissive: 0x3b6ea5,
    emissiveIntensity: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf4c44e,
    metalness: 0.85,
    roughness: 0.22,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x5d3528,
    roughness: 0.82,
    metalness: 0.05,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xe2495b,
    roughness: 0.55,
  });

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.34, 10), gripMat);
  handle.position.y = 0.17;
  sword.add(handle);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), goldMat);
  pommel.position.y = 0.0;
  sword.add(pommel);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.08), goldMat);
  guard.position.y = 0.36;
  sword.add(guard);

  const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.11), ribbonMat);
  ribbon.position.set(0, 0.36, 0);
  sword.add(ribbon);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.055, 0);
  bladeShape.lineTo(0.055, 0);
  bladeShape.lineTo(0.045, 0.92);
  bladeShape.lineTo(0, 1.12);
  bladeShape.lineTo(-0.045, 0.92);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  bladeGeo.center();
  const blade = new THREE.Mesh(bladeGeo, steelMat);
  blade.position.y = 0.94;
  blade.castShadow = true;
  sword.add(blade);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.78, 0.055), goldMat);
  ridge.position.y = 0.82;
  sword.add(ridge);

  return sword;
}

export function createSubjugationStickMesh(): { group: THREE.Group; starMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xe3b87d,
    roughness: 0.65,
    metalness: 0.05,
  });
  const tapeMat = new THREE.MeshStandardMaterial({
    color: 0xf48fb1,
    roughness: 0.72,
    metalness: 0.0,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xf6d55c,
    roughness: 0.32,
    metalness: 0.45,
  });
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffe46b,
    emissive: 0xffb703,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.55,
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.032, 0.95, 14), woodMat);
  shaft.position.y = 0.48;
  shaft.castShadow = true;
  group.add(shaft);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.036, 0.28, 14), tapeMat);
  grip.position.y = 0.16;
  group.add(grip);

  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), capMat);
  pommel.position.y = 0.02;
  group.add(pommel);

  const topDome = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 12), capMat);
  topDome.position.y = 0.95;
  group.add(topDome);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.016, 8, 18), starMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.88;
  group.add(ring);

  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), starMat);
  star.position.y = 1.07;
  group.add(star);

  return { group, starMat };
}

export function createFirstPersonViewmodel(): ViewModelRig {
  const root = new THREE.Group();

  const pawMat = new THREE.MeshStandardMaterial({
    color: 0xfff0a5,
    roughness: 0.82,
    metalness: 0.0,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xffa6be,
    roughness: 0.7,
  });

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.42, -0.34, -0.52);
  leftArm.rotation.set(0.35, 0.25, -0.25);

  const lForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 8, 12), pawMat);
  lForearm.rotation.x = Math.PI / 2.2;
  leftArm.add(lForearm);

  const lPaw = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), pawMat);
  lPaw.position.set(0, 0.06, -0.18);
  leftArm.add(lPaw);

  const lPad = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), padMat);
  lPad.position.set(0.02, 0.08, -0.24);
  leftArm.add(lPad);
  root.add(leftArm);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(0.42, -0.34, -0.48);

  const rArm = new THREE.Group();
  const rForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.26, 8, 12), pawMat);
  rForearm.rotation.set(Math.PI / 2.3, 0, 0.2);
  rArm.add(rForearm);

  const rPaw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), pawMat);
  rPaw.position.set(-0.04, 0.06, -0.17);
  rArm.add(rPaw);
  rightPivot.add(rArm);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(-0.05, 0.06, -0.19);
  weaponMount.rotation.set(-0.55, 0.15, 0.18);

  const stickBuilt = createSubjugationStickMesh();
  const stickGroup = stickBuilt.group;
  stickGroup.scale.setScalar(0.68);
  weaponMount.add(stickGroup);

  const swordGroup = createRakkoSwordMesh();
  swordGroup.scale.setScalar(0.68);
  swordGroup.visible = false;
  weaponMount.add(swordGroup);

  rightPivot.add(weaponMount);
  root.add(rightPivot);

  return {
    root,
    leftArm,
    rightPivot,
    stickGroup,
    swordGroup,
    starTipMat: stickBuilt.starMat,
  };
}

export function createMonsterRig(
  isBoss: boolean,
  anisotropy: number,
  shadowTex: THREE.Texture
): MonsterRig {
  if (!isBoss) {
    return createNightChimeraRig(anisotropy, shadowTex);
  }
  return createAnokoBossRig(anisotropy, shadowTex);
}

function createNightChimeraRig(anisotropy: number, shadowTex: THREE.Texture): MonsterRig {
  const group = new THREE.Group();
  addContactShadow(group, 1.0, shadowTex);

  const body = new THREE.Group();
  group.add(body);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x524263,
    roughness: 0.78,
    metalness: 0.08,
  });
  const hornMat = new THREE.MeshStandardMaterial({
    color: 0xcfb997,
    roughness: 0.35,
    metalness: 0.3,
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0x1e1924,
    roughness: 0.3,
    metalness: 0.4,
  });

  const hitFlashMeshes: THREE.Mesh[] = [];

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), bodyMat);
  torso.scale.set(1.05, 1.15, 0.95);
  torso.position.y = 0.82;
  torso.castShadow = true;
  body.add(torso);
  hitFlashMeshes.push(torso);

  const legGeo = new THREE.CapsuleGeometry(0.145, 0.28, 6, 10);
  const legL = new THREE.Mesh(legGeo, bodyMat);
  legL.position.set(-0.26, 0.26, 0);
  const legR = new THREE.Mesh(legGeo, bodyMat);
  legR.position.set(0.26, 0.26, 0);
  legL.castShadow = true;
  legR.castShadow = true;
  body.add(legL, legR);
  hitFlashMeshes.push(legL, legR);

  const faceTex = createCharacterFaceTexture('monster', anisotropy);
  const headMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.68,
    metalness: 0.05,
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 22, 18), headMat);
  head.position.set(0, 1.54, 0.1);
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  body.add(head);
  hitFlashMeshes.push(head);

  const hornGeo = new THREE.ConeGeometry(0.11, 0.48, 10);
  const hornL = new THREE.Mesh(hornGeo, hornMat);
  hornL.position.set(-0.28, 1.98, 0.05);
  hornL.rotation.z = 0.38;
  const hornR = new THREE.Mesh(hornGeo, hornMat);
  hornR.position.set(0.28, 1.98, 0.05);
  hornR.rotation.z = -0.38;
  body.add(hornL, hornR);

  for (let i = 0; i < 4; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 8), hornMat);
    spike.position.set(0, 1.32 - i * 0.22, -0.38 - i * 0.04);
    spike.rotation.x = -1.1;
    body.add(spike);
  }

  const makeArm = (side: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.58, 1.02, 0.05);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 6, 10), bodyMat);
    upper.position.set(side * 0.06, -0.18, 0.16);
    upper.rotation.x = -0.7;
    upper.castShadow = true;
    armGroup.add(upper);
    hitFlashMeshes.push(upper);

    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 8), clawMat);
    claw.position.set(side * 0.08, -0.34, 0.36);
    claw.rotation.x = Math.PI * 0.65;
    armGroup.add(claw);
    return armGroup;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  return { group, body, leftArm, rightArm, head, hitFlashMeshes };
}

// Boss modeled directly on 142_4d32c619.jfif:
// Black round ears with coral-red heart patches, black cowl over white face (turns black w/ blazing red eyes in Phase 2),
// white belly, pink waistband, burnt-orange scalloped 4-tier lower skirt, outstretched white clawed paws, and articulated sweeping tail!
function createAnokoBossRig(anisotropy: number, shadowTex: THREE.Texture): MonsterRig {
  const group = new THREE.Group();
  const S = 2.15;
  addContactShadow(group, 2.2 * S, shadowTex);

  const body = new THREE.Group();
  group.add(body);

  const whitePlushMat = new THREE.MeshStandardMaterial({
    color: 0xfbf9f6,
    roughness: 0.85,
    metalness: 0.0,
  });
  const blackFurMat = new THREE.MeshStandardMaterial({
    color: 0x111015,
    roughness: 0.82,
    metalness: 0.05,
  });
  const heartRedMat = new THREE.MeshStandardMaterial({
    color: 0xd94b2b,
    roughness: 0.72,
    metalness: 0.0,
  });
  const pinkBandMat = new THREE.MeshStandardMaterial({
    color: 0xf4b5c2,
    roughness: 0.78,
  });
  const orangeSkirtMat = new THREE.MeshStandardMaterial({
    color: 0xc45328,
    roughness: 0.82,
    metalness: 0.02,
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0x151319,
    roughness: 0.4,
  });

  const hitFlashMeshes: THREE.Mesh[] = [];

  // 1. Burnt-Orange Scalloped 4-Tier Lower Body (matching 142.jfif)
  const skirtBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72 * S, 0.78 * S, 0.75 * S, 24),
    orangeSkirtMat
  );
  skirtBase.position.y = 0.44 * S;
  skirtBase.castShadow = true;
  skirtBase.receiveShadow = true;
  body.add(skirtBase);
  hitFlashMeshes.push(skirtBase);

  for (let row = 0; row < 4; row++) {
    const ry = (0.18 + row * 0.17) * S;
    const rad = (0.76 - row * 0.02) * S;
    const lobeCount = 12;
    for (let i = 0; i < lobeCount; i++) {
      const a = (i / lobeCount) * Math.PI * 2 + row * 0.25;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.19 * S, 10, 10), orangeSkirtMat);
      lobe.scale.set(1.15, 0.82, 0.9);
      lobe.position.set(Math.cos(a) * rad, ry, Math.sin(a) * rad);
      body.add(lobe);
    }
  }

  // 2. Soft Pink Waistband
  const waistBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.7 * S, 0.73 * S, 0.14 * S, 24),
    pinkBandMat
  );
  waistBand.position.y = 0.86 * S;
  body.add(waistBand);
  hitFlashMeshes.push(waistBand);

  // 3. White Upper Chest
  const upperChest = new THREE.Mesh(
    new THREE.SphereGeometry(0.68 * S, 22, 18),
    whitePlushMat
  );
  upperChest.scale.set(1.08, 0.78, 0.95);
  upperChest.position.y = 1.06 * S;
  upperChest.castShadow = true;
  body.add(upperChest);
  hitFlashMeshes.push(upperChest);

  // 4. Head (swappable Phase 1 white face / Phase 2 pitch-black face)
  const bossFacePhase1Tex = createCharacterFaceTexture('boss_phase1', anisotropy);
  const bossFacePhase2Tex = createCharacterFaceTexture('boss_phase2', anisotropy);
  const headMat = new THREE.MeshStandardMaterial({
    map: bossFacePhase1Tex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.68 * S, 28, 24), headMat);
  head.scale.set(1.06, 0.94, 0.96);
  head.position.set(0, 1.62 * S, 0.04 * S);
  head.rotation.y = -Math.PI / 2;
  head.castShadow = true;
  body.add(head);
  hitFlashMeshes.push(head);

  // 5. Black Rounded Ears with Coral-Red Heart Inner Patches (142.jfif)
  const earGeo = new THREE.SphereGeometry(0.24 * S, 18, 14);
  earGeo.scale(1.0, 1.0, 0.58);
  const heartGeo = new THREE.ExtrudeGeometry(createHeartShape(0.22 * S), {
    depth: 0.04 * S,
    bevelEnabled: false,
  });

  const makeBossEar = (side: number) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.48 * S, 2.22 * S, 0.0);
    earGroup.rotation.z = -side * 0.25;
    const outer = new THREE.Mesh(earGeo, blackFurMat);
    outer.castShadow = true;
    const heart = new THREE.Mesh(heartGeo, heartRedMat);
    heart.position.set(0, -0.01 * S, 0.12 * S);
    earGroup.add(outer, heart);
    return earGroup;
  };
  body.add(makeBossEar(-1), makeBossEar(1));

  // 6. Outstretched Stubby White Arms with 3 Black Claw Stripes
  const makeBossArm = (side: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.66 * S, 1.12 * S, 0.08 * S);

    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.18 * S, 0.36 * S, 8, 12), whitePlushMat);
    paw.rotation.z = side * (Math.PI * 0.42);
    paw.position.set(side * 0.22 * S, 0.02 * S, 0.08 * S);
    paw.castShadow = true;
    armGroup.add(paw);
    hitFlashMeshes.push(paw);

    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.12 * S, 0.035 * S, 0.04 * S), clawMat);
      claw.position.set(side * 0.45 * S, (0.04 + c * 0.07) * S, 0.12 * S);
      armGroup.add(claw);
    }
    return armGroup;
  };
  const leftArm = makeBossArm(-1);
  const rightArm = makeBossArm(1);
  body.add(leftArm, rightArm);

  // 7. Phase 2 Glowing Red Eyes & Aura Light (hidden in Phase 1)
  const bossRedEyeGroup = new THREE.Group();
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff1e3a, toneMapped: false });
  const eyeOrbL = new THREE.Mesh(new THREE.SphereGeometry(0.085 * S, 12, 10), eyeGlowMat);
  eyeOrbL.position.set(-0.22 * S, 1.66 * S, 0.64 * S);
  const eyeOrbR = eyeOrbL.clone();
  eyeOrbR.position.x = 0.22 * S;
  bossRedEyeGroup.add(eyeOrbL, eyeOrbR);
  bossRedEyeGroup.visible = false;
  body.add(bossRedEyeGroup);

  const bossRedLight = new THREE.PointLight(0xff1e3a, 0, 20, 1.4);
  bossRedLight.position.set(0, 1.7 * S, 0.9 * S);
  body.add(bossRedLight);

  // 8. Phase 2 Transformation Invulnerability Shield Bubble
  const bossShieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.55 * S, 24, 20),
    new THREE.MeshBasicMaterial({
      color: 0xff2a4d,
      transparent: true,
      opacity: 0.3,
      wireframe: true,
    })
  );
  bossShieldMesh.position.y = 1.2 * S;
  bossShieldMesh.visible = false;
  group.add(bossShieldMesh);

  // 9. Articulated Sweeping Boss Tail for Phase 2 Frontal Wide Sweep Pattern
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.48 * S, -0.55 * S);
  for (let seg = 0; seg < 6; seg++) {
    const segMat = seg % 2 === 0 ? orangeSkirtMat : blackFurMat;
    const radius = (0.28 - seg * 0.025) * S;
    const sMesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), segMat);
    sMesh.position.set(0, seg * 0.06 * S, -seg * 0.42 * S);
    sMesh.castShadow = true;
    tailPivot.add(sMesh);
  }
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.24 * S, 0.52 * S, 8), heartRedMat);
  tailTip.rotation.x = -Math.PI / 2;
  tailTip.position.set(0, 0.34 * S, -2.55 * S);
  tailPivot.add(tailTip);
  body.add(tailPivot);

  // 10. Ground Frontal Tail-Sweep Telegraph Fan (-78° to +78° in front of Boss along +Z)
  const fanGeo = new THREE.RingGeometry(1.2, 9.6, 36, 1, Math.PI * 1.5 - 1.35, 2.7);
  fanGeo.rotateX(-Math.PI / 2);
  const fanMat = new THREE.MeshBasicMaterial({
    color: 0xff2644,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sweepTelegraphMesh = new THREE.Mesh(fanGeo, fanMat);
  sweepTelegraphMesh.position.y = 0.14;
  sweepTelegraphMesh.visible = false;
  group.add(sweepTelegraphMesh);

  return {
    group,
    body,
    leftArm,
    rightArm,
    head,
    hitFlashMeshes,
    bossFacePhase1Tex,
    bossFacePhase2Tex,
    bossRedEyeGroup,
    bossRedLight,
    bossShieldMesh,
    tailPivot,
    sweepTelegraphMesh,
  };
}

export function createHutRig(
  woodTex: THREE.Texture,
  woodBump: THREE.Texture,
  anisotropy: number,
  shadowTex: THREE.Texture
): HutRig {
  const group = new THREE.Group();
  addContactShadow(group, 4.9, shadowTex);

  const stoneMaps = createStoneWallTextures(anisotropy);
  const shingleMaps = createShingleTextures(anisotropy);
  const plasterMap = createPlasterTexture(anisotropy);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneMaps.map,
    bumpMap: stoneMaps.bumpMap,
    bumpScale: 0.06,
    roughness: 0.92,
    metalness: 0.04,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: plasterMap,
    roughness: 0.86,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const shingleMat = new THREE.MeshStandardMaterial({
    map: shingleMaps.map,
    bumpMap: shingleMaps.bumpMap,
    bumpScale: 0.08,
    roughness: 0.78,
    metalness: 0.05,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    bumpMap: woodBump,
    bumpScale: 0.04,
    roughness: 0.74,
    metalness: 0.04,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.45,
    metalness: 0.82,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffad42,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });

  // 1. Stone foundation plinth + wooden interior floor + porch step
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.7, 0.34, 24), stoneMat);
  plinth.position.y = 0.17;
  plinth.receiveShadow = true;
  group.add(plinth);

  const interiorFloor = new THREE.Mesh(new THREE.CylinderGeometry(3.08, 3.08, 0.06, 24), woodMat);
  interiorFloor.position.y = 0.35;
  interiorFloor.receiveShadow = true;
  group.add(interiorFloor);

  const step = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 1.0), stoneMat);
  step.position.set(0, 0.11, 3.45);
  step.receiveShadow = true;
  group.add(step);

  // 2. Curved Cottage Plaster Walls with open doorway facing +Z
  const wallGeo = new THREE.CylinderGeometry(
    3.12,
    3.12,
    2.65,
    24,
    1,
    false,
    Math.PI * 0.22,
    Math.PI * 1.56
  );
  const walls = new THREE.Mesh(wallGeo, wallMat);
  walls.position.y = 1.65;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);

  // Half-timbered vertical oak posts around the exterior
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * 0.28 + (i / 7) * Math.PI * 1.44;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.68, 0.18), woodMat);
    beam.position.set(Math.sin(a) * 3.12, 1.65, Math.cos(a) * 3.12);
    beam.rotation.y = a;
    beam.castShadow = true;
    group.add(beam);
  }

  // Top timber ring beam
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.12, 8, 28), woodMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 2.96;
  group.add(topRing);

  // 3. Detailed Doorway Framing + Porch Awning + Hanging Lantern
  const pillarGeo = new THREE.BoxGeometry(0.32, 2.62, 0.34);
  const pillarL = new THREE.Mesh(pillarGeo, woodMat);
  pillarL.position.set(-1.14, 1.6, 2.78);
  const pillarR = new THREE.Mesh(pillarGeo, woodMat);
  pillarR.position.set(1.14, 1.6, 2.78);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.42, 0.46), woodMat);
  lintel.position.set(0, 2.78, 2.82);

  // Wooden porch overhang roof
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.25), shingleMat);
  awning.position.set(0, 2.94, 3.4);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  group.add(pillarL, pillarR, lintel, awning);

  // Porch wrought-iron lantern
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.45), ironMat);
  hook.position.set(0.95, 2.68, 3.22);
  const porchLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.28, 8), windowMat);
  porchLantern.position.set(0.95, 2.46, 3.42);
  group.add(hook, porchLantern);

  // 4. Pitched Shingled Roof with Eaves Rim & Stone Chimney
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.1, 2.65, 24), shingleMat);
  roof.position.y = 4.18;
  roof.castShadow = true;
  group.add(roof);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.85, 0.72), stoneMat);
  chimney.position.set(1.42, 4.25, -0.85);
  chimney.castShadow = true;
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 0.88), stoneMat);
  chimneyCap.position.set(1.42, 5.2, -0.85);
  group.add(chimney, chimneyCap);

  // 5. Mullioned Glass Windows with Wooden Frames & Shutters
  const buildWindow = (x: number, rotY: number) => {
    const winGroup = new THREE.Group();
    winGroup.position.set(x, 1.72, 0);
    winGroup.rotation.y = rotY;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.78), windowMat);
    const frameH = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.88), woodMat);
    const frameV = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.86, 0.08), woodMat);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.98), woodMat);
    sill.position.y = -0.43;
    winGroup.add(pane, frameH, frameV, sill);
    group.add(winGroup);
  };
  buildWindow(-3.12, 0);
  buildWindow(3.12, 0);

  // 6. Detailed Cozy Interior: Bed, Quilt, Pillow, Woven Rug, Table & Hanging Lantern
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 0.03, 20),
    new THREE.MeshStandardMaterial({ color: 0xa64d3c, roughness: 0.92 })
  );
  rug.position.set(0.35, 0.39, 0.25);
  group.add(rug);

  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.38, 2.05), woodMat);
  bedFrame.position.set(-1.28, 0.56, -1.05);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.82, 0.14), woodMat);
  headboard.position.set(-1.28, 0.85, -2.02);
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.22, 1.48),
    new THREE.MeshStandardMaterial({ color: 0x6f9cb5, roughness: 0.88 })
  );
  blanket.position.set(-1.28, 0.8, -0.82);
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.18, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xf7f1e3, roughness: 0.85 })
  );
  pillow.position.set(-1.28, 0.84, -1.72);
  group.add(bedFrame, headboard, blanket, pillow);

  // Interior bedside wooden table & warm lantern
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 14), woodMat);
  tableTop.position.set(1.35, 1.0, -0.95);
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.62, 10), woodMat);
  tableLeg.position.set(1.35, 0.68, -0.95);
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.18, 8), windowMat);
  candle.position.set(1.35, 1.13, -0.95);
  group.add(tableTop, tableLeg, candle);

  const lanternLight = new THREE.PointLight(0xffb85c, 2.6, 16, 1.4);
  lanternLight.position.set(0, 2.35, 0.8);
  group.add(lanternLight);

  return {
    group,
    doorPosLocal: new THREE.Vector3(0, 0, 3.1),
    bedPosLocal: new THREE.Vector3(-1.28, 0.7, -1.05),
    lanternLight,
  };
}

export function createRiceCookerRig(shadowTex: THREE.Texture): CookerRig {
  const group = new THREE.Group();
  addContactShadow(group, 0.85, shadowTex);

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xd6dce2,
    roughness: 0.24,
    metalness: 0.82,
  });
  const enamelMat = new THREE.MeshStandardMaterial({
    color: 0xf5f2ea,
    roughness: 0.3,
    metalness: 0.08,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2c3036,
    roughness: 0.5,
    metalness: 0.3,
  });
  const indicatorMat = new THREE.MeshStandardMaterial({
    color: 0xff8a47,
    emissive: 0xff6b2b,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.47, 0.64, 24), steelMat);
  pot.position.y = 0.34;
  pot.castShadow = true;
  pot.receiveShadow = true;
  group.add(pot);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.525, 0.515, 0.14, 24), enamelMat);
  band.position.y = 0.52;
  group.add(band);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.036, 10, 26), darkTrimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.66;
  group.add(rim);

  const lid = new THREE.Mesh(
    new THREE.SphereGeometry(0.51, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.48),
    enamelMat
  );
  lid.position.y = 0.65;
  lid.castShadow = true;
  group.add(lid);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.11), darkTrimMat);
  handle.position.set(0, 1.16, 0);
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.09, 12), steelMat);
  vent.position.set(0, 1.07, -0.22);
  group.add(handle, vent);

  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.1), darkTrimMat);
  panel.position.set(0, 0.32, 0.48);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), indicatorMat);
  lamp.position.set(0, 0.34, 0.53);
  group.add(panel, lamp);

  const steamGroup = new THREE.Group();
  steamGroup.position.set(0, 1.2, -0.18);
  const steamMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.55,
    roughness: 0.9,
  });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.085 + i * 0.028, 10, 10), steamMat);
    puff.position.set((i - 1) * 0.07, i * 0.22, 0);
    steamGroup.add(puff);
  }
  group.add(steamGroup);

  return { group, steamGroup, indicatorMat };
}

export function createChestRig(
  woodTex: THREE.Texture,
  woodBump: THREE.Texture,
  shadowTex: THREE.Texture
): ChestRig {
  const group = new THREE.Group();
  addContactShadow(group, 1.0, shadowTex);

  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    bumpMap: woodBump,
    bumpScale: 0.05,
    roughness: 0.66,
    metalness: 0.05,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f46,
    roughness: 0.42,
    metalness: 0.85,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a841,
    roughness: 0.26,
    metalness: 0.88,
  });
  const velvetMat = new THREE.MeshStandardMaterial({
    color: 0x6e1f2e,
    roughness: 0.92,
  });

  // 1. Main oak chest walls + corner iron brackets
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.78), woodMat);
  base.position.y = 0.28;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const innerVelvet = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.1, 0.64), velvetMat);
  innerVelvet.position.y = 0.53;
  group.add(innerVelvet);

  // Iron bands + brass rivets & front escutcheon lock
  const bandPositions = [-0.46, 0.46];
  for (const bx of bandPositions) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.58, 0.82), ironMat);
    band.position.set(bx, 0.29, 0);
    group.add(band);
  }
  const bottomTrim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.82), ironMat);
  bottomTrim.position.y = 0.04;
  const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.08), brassMat);
  lockPlate.position.set(0, 0.46, 0.4);
  const keyhole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.09, 8), ironMat);
  keyhole.rotation.x = Math.PI / 2;
  keyhole.position.set(0, 0.45, 0.41);
  group.add(bottomTrim, lockPlate, keyhole);

  // 2. Arched hinged wooden lid with iron ribs
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.56, -0.39);

  const lidArch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.39, 0.39, 1.18, 16, 1, false, 0, Math.PI),
    woodMat
  );
  lidArch.rotation.z = Math.PI / 2;
  lidArch.position.set(0, 0, 0.39);
  lidArch.castShadow = true;
  lidPivot.add(lidArch);

  for (const bx of bandPositions) {
    const lidBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.41, 0.11, 16, 1, false, 0, Math.PI),
      ironMat
    );
    lidBand.rotation.z = Math.PI / 2;
    lidBand.position.set(bx, 0, 0.39);
    lidPivot.add(lidBand);
  }
  const lidClasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.06), brassMat);
  lidClasp.position.set(0, 0.04, 0.79);
  lidPivot.add(lidClasp);

  group.add(lidPivot);

  // 3. Detailed gleaming crystal & gold loot cluster inside
  const glowMesh = new THREE.Group();
  glowMesh.position.set(0, 0.62, 0);
  const gemMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    emissive: 0xffb703,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.7,
  });
  const gem1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), gemMat);
  const gem2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), gemMat);
  gem2.position.set(-0.22, -0.04, 0.04);
  const gem3 = gem2.clone();
  gem3.position.set(0.22, -0.04, -0.04);
  glowMesh.add(gem1, gem2, gem3);
  glowMesh.visible = false;
  group.add(glowMesh);

  return { group, lidPivot, glowMesh };
}
