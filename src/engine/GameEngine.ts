import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CompassMarker,
  DialogueChoice,
  DialogueState,
  FloatingCry,
  GamePhase,
  HudState,
  InteractPrompt,
  NpcId,
  QuestStage,
  WeaponType,
} from '../types/game';
import { soundEngine } from './audio';
import { buildNpcDialogue } from './dialogues';
import {
  ChestRig,
  CookerRig,
  createChestRig,
  createFirstPersonViewmodel,
  createHutRig,
  createMonsterRig,
  createNpcRig,
  createRiceCookerRig,
  HutRig,
  MonsterRig,
  NpcRig,
  ViewModelRig,
} from './models';
import {
  CHESTS,
  groundHeightAt,
  HUTS,
  LANDMARKS,
  RICE_COOKERS,
  WORLD_RADIUS,
} from './terrain';
import {
  createContactShadowTexture,
  createRealisticBarkTextures,
  createRealisticGroundTextures,
  createRealisticWoodTextures,
} from './textures';

interface NpcEntity {
  id: NpcId;
  rig: NpcRig;
  pos: THREE.Vector3;
  basePos: THREE.Vector3;
  rescued: boolean;
  campPos: THREE.Vector3;
}

interface ChestEntity {
  id: string;
  rig: ChestRig;
  pos: THREE.Vector3;
  opened: boolean;
  openProgress: number;
}

interface CookerEntity {
  id: string;
  rig: CookerRig;
  pos: THREE.Vector3;
  cooldown: number;
}

interface HutEntity {
  id: string;
  name: string;
  rig: HutRig;
  pos: THREE.Vector3;
  rotY: number;
}

interface MonsterEntity {
  id: string;
  isBoss: boolean;
  rig: MonsterRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackCooldown: number;
  hitFlash: number;
  alive: boolean;
  patrolCenter: THREE.Vector3;
  patrolAngle: number;
  // Boss Phase 2 & Tail-Sweep AoE state
  bossPhase: 1 | 2;
  bossInvulnTimer: number;
  tailSweepCooldown: number;
  tailSweepState: 'idle' | 'telegraph' | 'sweep';
  tailSweepTimer: number;
  tailSweepHitDealt: boolean;
  tailSweepLockedYaw: number;
}

interface ObstacleCollider {
  x: number;
  z: number;
  radius: number;
}

const USAGI_CRIES = ['야하!', '우라!', '히야아!', '우캬!', '푸루루야하!'];

// Pre-allocated scratch math helpers (zero GC inside render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _c1 = new THREE.Color();
const _c2 = new THREE.Color();
const _c3 = new THREE.Color();
const _dummy = new THREE.Object3D();

const DAY_SKY = new THREE.Color(0x9fd8f5);
const DUSK_SKY = new THREE.Color(0xd9846a);
const NIGHT_SKY = new THREE.Color(0x0d1326);

const DAY_FOG = new THREE.Color(0xaedec8);
const DUSK_FOG = new THREE.Color(0xa66b63);
const NIGHT_FOG = new THREE.Color(0x0c1122);

export interface EngineCallbacks {
  onHudUpdate: (hud: HudState) => void;
  onDialogueChange: (dialogue: DialogueState | null) => void;
  onFloatingCry: (cry: FloatingCry) => void;
  onToast: (message: string) => void;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private pmremEnvTex: THREE.Texture | null = null;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private playerLantern!: THREE.PointLight;
  private fog!: THREE.FogExp2;
  private starField!: THREE.Points;
  private sunDisc!: THREE.Mesh;
  private moonDisc!: THREE.Mesh;
  private cloudInst!: THREE.InstancedMesh;
  private cloudMat!: THREE.MeshBasicMaterial;
  private mountainMat!: THREE.MeshStandardMaterial;
  private shadowTex!: THREE.Texture;

  private viewModel!: ViewModelRig;
  private swingProgress = 0;
  private isSwinging = false;
  private swingCooldown = 0;
  private weaponBobTime = 0;
  private cryCounter = 0;

  // World collections
  private npcs = new Map<NpcId, NpcEntity>();
  private chests: ChestEntity[] = [];
  private cookers: CookerEntity[] = [];
  private huts: HutEntity[] = [];
  private monsters: MonsterEntity[] = [];
  private obstacles: ObstacleCollider[] = [];
  private disposableGeos: THREE.BufferGeometry[] = [];
  private disposableMats: THREE.Material[] = [];
  private disposableTexs: THREE.Texture[] = [];

  // Player state
  private playerPos = new THREE.Vector3(0, 0, 8.5);
  private playerVelY = 0;
  private onGround = true;
  private yaw = 0; // looking toward -Z (north toward Hachiware at 0,0,0)
  private pitch = -0.05;
  private eyeHeight = 1.38;

  private hp = 100;
  private maxHp = 100;
  private hunger = 100;
  private maxHunger = 100;
  private stamina = 100;

  // Progression state
  private phase: GamePhase = 'title';
  private weapon: WeaponType = 'stick';
  private stickLevel = 1;
  private materials = 0;
  private hasSword = false;
  private questStage: QuestStage = 'tutorial_hachiware';
  private rescuedChiikawa = false;
  private rescuedShisa = false;
  private metRakko = false;
  private preparedSupplies = false;
  private chestsOpened = 0;
  private monstersDefeated = 0;

  // Day/Night cycle: 140s full cycle (0..0.58 Day, 0.58..1.0 Night)
  private dayCount = 1;
  private timeOfDay = 0.18; // Start in bright morning
  private readonly cycleDuration = 140;
  private wasNight = false;

  // Opening Hachiware sprint-in animation
  private hachiwareIntroActive = false;

  // Visual feedback flashes
  private damageFlash = 0;
  private healFlash = 0;
  private tauntingBoost = 0;

  // Input state
  private keys: Record<string, boolean> = {};
  private pointerLocked = false;
  private isDraggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private activeDialogue: DialogueState | null = null;
  private activePrompt: InteractPrompt | null = null;

  // Loop management
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private hudEmitTimer = 0;
  private monsterSpawnTimer = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = this.detectSoftwareWebGL();

    this.initRenderer();
    this.initScene();
    this.buildWorld();
    this.bindEvents();
    this.emitHud();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.clock.start();
    this.tick();
  }

  private detectSoftwareWebGL(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
    this.container.appendChild(canvas);
  }

  private initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = DAY_SKY.clone();
    this.fog = new THREE.FogExp2(DAY_FOG.getHex(), 0.011);
    this.scene.fog = this.fog;

    const aspect = (this.container.clientWidth || window.innerWidth) / (this.container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(72, aspect, 0.1, 220);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // Studio RoomEnvironment reflection for metallic props & Rakko's Sword
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremEnvTex;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    // Warm/cool 3-point outdoor lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xbbe6ff, 0x4c683d, 0.82);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d0, 1.85);
    this.sunLight.position.set(36, 52, 24);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 160;
    const d = 48;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Player warm lantern (turns up during night)
    this.playerLantern = new THREE.PointLight(0xffca7a, 0, 22, 1.5);
    this.playerLantern.position.set(0, 0.2, 0);
    this.camera.add(this.playerLantern);

    // Night stars dome
    const starCount = 450;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 135;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 8;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfff5d6,
      size: 0.9,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    this.starField = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starField);
    this.disposableGeos.push(starGeo);
    this.disposableMats.push(starMat);

    // 1st-Person Viewmodel attached to camera
    this.viewModel = createFirstPersonViewmodel();
    this.camera.add(this.viewModel.root);
  }

  private buildWorld() {
    const anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const groundMaps = createRealisticGroundTextures(anisotropy);
    const barkMaps = createRealisticBarkTextures(anisotropy);
    const woodMaps = createRealisticWoodTextures(anisotropy);
    this.shadowTex = createContactShadowTexture(anisotropy);
    this.disposableTexs.push(
      groundMaps.map,
      groundMaps.bumpMap,
      barkMaps.map,
      barkMaps.bumpMap,
      woodMaps.map,
      woodMaps.bumpMap,
      this.shadowTex
    );

    // 1. Sculpted Realistic Forest Terrain with bump-mapped moss & soil
    const terrainSize = 290;
    const segs = 128;
    const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      posAttr.setY(i, groundHeightAt(x, z));
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshStandardMaterial({
      map: groundMaps.map,
      bumpMap: groundMaps.bumpMap,
      bumpScale: 0.14,
      roughness: 0.94,
      metalness: 0.0,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    this.scene.add(terrainMesh);
    this.disposableGeos.push(terrainGeo);
    this.disposableMats.push(terrainMat);

    // 2. Realistic Sky Sun/Moon, Drifting Clouds & Distant Mountain Ridge Horizon
    this.buildSkyAndHorizon();

    // 3. Dirt footpaths connecting Base Camp to POIs
    this.buildFootpaths();

    // 4. Realistic Multi-Cluster Branching Forest Trees, Undergrowth & Cliff Boulders
    this.buildForestInstancing(barkMaps.map, barkMaps.bumpMap);

    // 5. Landmark Signposts / Environmental Storytelling
    this.buildLandmarkProps(woodMaps.map, woodMaps.bumpMap);

    // 6. Safe Huts (walkable realistic cottage interior + bed)
    for (const h of HUTS) {
      const rig = createHutRig(woodMaps.map, woodMaps.bumpMap, anisotropy, this.shadowTex);
      const y = groundHeightAt(h.x, h.z);
      rig.group.position.set(h.x, y, h.z);
      rig.group.rotation.y = h.rotY;
      this.scene.add(rig.group);
      this.huts.push({
        id: h.id,
        name: h.name,
        rig,
        pos: new THREE.Vector3(h.x, y, h.z),
        rotY: h.rotY,
      });
    }

    // 7. Rice Cookers
    for (const c of RICE_COOKERS) {
      const rig = createRiceCookerRig(this.shadowTex);
      const y = groundHeightAt(c.x, c.z);
      rig.group.position.set(c.x, y, c.z);
      this.scene.add(rig.group);
      this.cookers.push({
        id: c.id,
        rig,
        pos: new THREE.Vector3(c.x, y, c.z),
        cooldown: 0,
      });
      this.obstacles.push({ x: c.x, z: c.z, radius: 0.65 });
    }

    // 8. Realistic Iron-Strapped Treasure Chests
    for (const ch of CHESTS) {
      const rig = createChestRig(woodMaps.map, woodMaps.bumpMap, this.shadowTex);
      const y = groundHeightAt(ch.x, ch.z);
      rig.group.position.set(ch.x, y, ch.z);
      rig.group.rotation.y = ch.rotY;
      this.scene.add(rig.group);
      this.chests.push({
        id: ch.id,
        rig,
        pos: new THREE.Vector3(ch.x, y, ch.z),
        opened: false,
        openProgress: 0,
      });
      this.obstacles.push({ x: ch.x, z: ch.z, radius: 0.75 });
    }

    // 8. NPCs: Hachiware, Chiikawa, Shisa, Rakko
    const npcConfigs: Array<{ id: NpcId; x: number; z: number; campX: number; campZ: number }> = [
      { id: 'hachiware', x: 0, z: -2.2, campX: 0, campZ: -2.2 },
      {
        id: 'chiikawa',
        x: LANDMARKS.berryGrove.x,
        z: LANDMARKS.berryGrove.z,
        campX: -2.8,
        campZ: -2.4,
      },
      {
        id: 'shisa',
        x: LANDMARKS.ramenShrine.x,
        z: LANDMARKS.ramenShrine.z,
        campX: 2.8,
        campZ: -2.4,
      },
      {
        id: 'rakko',
        x: LANDMARKS.mistyRidge.x,
        z: LANDMARKS.mistyRidge.z,
        campX: 0,
        campZ: -4.2,
      },
    ];

    for (const cfg of npcConfigs) {
      const rig = createNpcRig(cfg.id, anisotropy, this.shadowTex);
      const y = groundHeightAt(cfg.x, cfg.z);
      rig.group.position.set(cfg.x, y, cfg.z);
      this.scene.add(rig.group);
      this.npcs.set(cfg.id, {
        id: cfg.id,
        rig,
        pos: new THREE.Vector3(cfg.x, y, cfg.z),
        basePos: new THREE.Vector3(cfg.x, y, cfg.z),
        rescued: cfg.id === 'hachiware',
        campPos: new THREE.Vector3(cfg.campX, groundHeightAt(cfg.campX, cfg.campZ), cfg.campZ),
      });
    }

    // 9. Final Boss at Deep Forest Altar (0, 62)
    this.spawnBoss(anisotropy, this.shadowTex);
  }

  private buildSkyAndHorizon() {
    // Glowing Sun & Moon discs
    const sunGeo = new THREE.SphereGeometry(5.5, 16, 12);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff2c2, fog: false, toneMapped: false });
    this.sunDisc = new THREE.Mesh(sunGeo, sunMat);
    this.scene.add(this.sunDisc);

    const moonGeo = new THREE.SphereGeometry(4.2, 16, 12);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xdbe6ff, fog: false });
    this.moonDisc = new THREE.Mesh(moonGeo, moonMat);
    this.scene.add(this.moonDisc);
    this.disposableGeos.push(sunGeo, moonGeo);
    this.disposableMats.push(sunMat, moonMat);

    // Distant Layered Mountain Ridge Silhouette around perimeter
    const mtnGeo = new THREE.ConeGeometry(28, 34, 6);
    this.mountainMat = new THREE.MeshStandardMaterial({
      color: 0x4b635e,
      roughness: 0.96,
      metalness: 0.0,
    });
    this.disposableGeos.push(mtnGeo);
    this.disposableMats.push(this.mountainMat);

    const mtnCount = 34;
    const mtns = new THREE.InstancedMesh(mtnGeo, this.mountainMat, mtnCount);
    for (let i = 0; i < mtnCount; i++) {
      const a = (i / mtnCount) * Math.PI * 2;
      const dist = 128 + (i % 3) * 14;
      const sx = Math.cos(a) * dist;
      const sz = Math.sin(a) * dist;
      const hScale = 0.85 + ((i * 7) % 5) * 0.25;
      _dummy.position.set(sx, 11 * hScale, sz);
      _dummy.rotation.set(0, a + i * 0.5, 0);
      _dummy.scale.set(1.3 + (i % 3) * 0.35, hScale, 1.15);
      _dummy.updateMatrix();
      mtns.setMatrixAt(i, _dummy.matrix);
    }
    mtns.computeBoundingSphere();
    this.scene.add(mtns);

    // Soft Drifting Cloud Bank
    const cloudGeo = new THREE.IcosahedronGeometry(6.5, 1);
    this.cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      fog: false,
    });
    this.disposableGeos.push(cloudGeo);
    this.disposableMats.push(this.cloudMat);

    const cloudCount = 36;
    this.cloudInst = new THREE.InstancedMesh(cloudGeo, this.cloudMat, cloudCount);
    for (let i = 0; i < cloudCount; i++) {
      const a = (i / cloudCount) * Math.PI * 2;
      const r = 45 + (i % 4) * 24;
      _dummy.position.set(Math.cos(a) * r, 46 + (i % 3) * 5, Math.sin(a) * r);
      _dummy.rotation.set(0, a, 0);
      _dummy.scale.set(2.2 + (i % 3) * 0.6, 0.36, 1.35 + (i % 2) * 0.5);
      _dummy.updateMatrix();
      this.cloudInst.setMatrixAt(i, _dummy.matrix);
    }
    this.cloudInst.computeBoundingSphere();
    this.scene.add(this.cloudInst);
  }

  private buildFootpaths() {
    const pathMat = new THREE.MeshStandardMaterial({
      color: 0xc2a97e,
      roughness: 0.95,
      metalness: 0.0,
    });
    this.disposableMats.push(pathMat);

    const targets = [
      LANDMARKS.berryGrove,
      LANDMARKS.ramenShrine,
      LANDMARKS.mistyRidge,
      LANDMARKS.bossAltar,
      LANDMARKS.hutNorth,
      LANDMARKS.hutEast,
    ];

    const stepGeo = new THREE.CylinderGeometry(1.1, 1.25, 0.08, 10);
    this.disposableGeos.push(stepGeo);

    const stones: THREE.Matrix4[] = [];
    for (const t of targets) {
      const dist = Math.hypot(t.x, t.z);
      const count = Math.floor(dist / 3.4);
      for (let i = 2; i < count - 2; i++) {
        const frac = i / count;
        const px = t.x * frac + Math.sin(frac * 9) * 1.6;
        const pz = t.z * frac + Math.cos(frac * 7) * 1.4;
        const py = groundHeightAt(px, pz) + 0.025;
        _dummy.position.set(px, py, pz);
        _dummy.rotation.set(0, frac * 6, 0);
        _dummy.scale.set(0.9 + (i % 3) * 0.18, 1, 0.8 + (i % 2) * 0.2);
        _dummy.updateMatrix();
        stones.push(_dummy.matrix.clone());
      }
    }

    const inst = new THREE.InstancedMesh(stepGeo, pathMat, stones.length);
    stones.forEach((m, idx) => inst.setMatrixAt(idx, m));
    inst.receiveShadow = true;
    inst.computeBoundingSphere();
    this.scene.add(inst);
  }

  private buildForestInstancing(barkTex: THREE.Texture, barkBump: THREE.Texture) {
    const treeCount = 215;

    // Realistic flared tree trunk + twin organic boughs
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.48, 3.8, 10);
    trunkGeo.translate(0, 1.9, 0);
    const branchLGeo = new THREE.CylinderGeometry(0.08, 0.16, 1.9, 7);
    branchLGeo.translate(0, 0.95, 0);
    branchLGeo.rotateZ(0.62);
    branchLGeo.translate(-0.12, 2.75, 0.08);
    const branchRGeo = new THREE.CylinderGeometry(0.08, 0.15, 1.7, 7);
    branchRGeo.translate(0, 0.85, 0);
    branchRGeo.rotateZ(-0.56);
    branchRGeo.translate(0.14, 3.0, -0.1);

    const trunkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      bumpMap: barkBump,
      bumpScale: 0.12,
      roughness: 0.92,
      metalness: 0.02,
    });

    // Multi-lobe organic woodland leaf canopy clusters
    const crownMainGeo = new THREE.IcosahedronGeometry(2.05, 1);
    crownMainGeo.scale(1.12, 0.86, 1.08);
    crownMainGeo.translate(0, 4.7, 0);

    const crownSideLGeo = new THREE.IcosahedronGeometry(1.42, 1);
    crownSideLGeo.scale(1.1, 0.82, 1.0);
    crownSideLGeo.translate(-1.15, 4.1, 0.55);

    const crownTopGeo = new THREE.IcosahedronGeometry(1.48, 1);
    crownTopGeo.scale(1.0, 0.92, 1.05);
    crownTopGeo.translate(0.65, 5.75, -0.35);

    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.0,
    });

    this.disposableGeos.push(trunkGeo, branchLGeo, branchRGeo, crownMainGeo, crownSideLGeo, crownTopGeo);
    this.disposableMats.push(trunkMat, crownMat);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const branchesL = new THREE.InstancedMesh(branchLGeo, trunkMat, treeCount);
    const branchesR = new THREE.InstancedMesh(branchRGeo, trunkMat, treeCount);
    const crownsMain = new THREE.InstancedMesh(crownMainGeo, crownMat, treeCount);
    const crownsSide = new THREE.InstancedMesh(crownSideLGeo, crownMat, treeCount);
    const crownsTop = new THREE.InstancedMesh(crownTopGeo, crownMat, treeCount);

    for (const im of [trunks, branchesL, branchesR, crownsMain, crownsSide, crownsTop]) {
      im.castShadow = !this.isSoftwareGl;
      im.receiveShadow = true;
    }

    let placed = 0;
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const isClear = (x: number, z: number) => {
      for (const lm of Object.values(LANDMARKS)) {
        if (Math.hypot(x - lm.x, z - lm.z) < lm.radius + 1.6) return false;
      }
      for (const h of HUTS) {
        if (Math.hypot(x - h.x, z - h.z) < 7.2) return false;
      }
      return true;
    };

    let attempts = 0;
    while (placed < treeCount && attempts < 2600) {
      attempts++;
      const angle = rand() * Math.PI * 2;
      const isPerimeter = placed < 90;
      const r = isPerimeter ? 80 + rand() * 24 : 15 + rand() * 64;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      if (!isClear(x, z)) continue;

      const y = groundHeightAt(x, z);
      const scale = 0.88 + rand() * 0.52;
      _dummy.position.set(x, y, z);
      _dummy.rotation.set((rand() - 0.5) * 0.05, rand() * Math.PI * 2, (rand() - 0.5) * 0.05);
      _dummy.scale.set(scale, scale * (0.94 + rand() * 0.2), scale);
      _dummy.updateMatrix();

      trunks.setMatrixAt(placed, _dummy.matrix);
      branchesL.setMatrixAt(placed, _dummy.matrix);
      branchesR.setMatrixAt(placed, _dummy.matrix);
      crownsMain.setMatrixAt(placed, _dummy.matrix);
      crownsSide.setMatrixAt(placed, _dummy.matrix);
      crownsTop.setMatrixAt(placed, _dummy.matrix);

      const nearBoss = Math.hypot(x, z - LANDMARKS.bossAltar.z) < 28;
      if (nearBoss) {
        _c1.setHSL(0.41 + rand() * 0.06, 0.32, 0.21 + rand() * 0.07);
      } else {
        _c1.setHSL(0.27 + rand() * 0.08, 0.44, 0.31 + rand() * 0.13);
      }
      crownsMain.setColorAt(placed, _c1);
      crownsSide.setColorAt(placed, _c1.clone().offsetHSL(0.01, -0.04, -0.04));
      crownsTop.setColorAt(placed, _c1.clone().offsetHSL(-0.01, 0.03, 0.06));

      if (!isPerimeter) {
        this.obstacles.push({ x, z, radius: 0.58 * scale });
      }
      placed++;
    }

    for (const im of [trunks, branchesL, branchesR, crownsMain, crownsSide, crownsTop]) {
      im.count = placed;
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      this.scene.add(im);
    }

    // Scattered Forest Undergrowth Ferns & Mossy Rocks for Ground Realism
    const fernGeo = new THREE.ConeGeometry(0.65, 0.45, 5);
    fernGeo.scale(1.2, 0.6, 1.2);
    const fernMat = new THREE.MeshStandardMaterial({ color: 0x3f6e34, roughness: 0.9 });
    this.disposableGeos.push(fernGeo);
    this.disposableMats.push(fernMat);

    const fernCount = 240;
    const ferns = new THREE.InstancedMesh(fernGeo, fernMat, fernCount);
    for (let i = 0; i < fernCount; i++) {
      const a = rand() * Math.PI * 2;
      const rad = 10 + rand() * 68;
      const fx = Math.cos(a) * rad;
      const fz = Math.sin(a) * rad;
      _dummy.position.set(fx, groundHeightAt(fx, fz) + 0.14, fz);
      _dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      _dummy.scale.setScalar(0.65 + rand() * 0.75);
      _dummy.updateMatrix();
      ferns.setMatrixAt(i, _dummy.matrix);
    }
    ferns.computeBoundingSphere();
    this.scene.add(ferns);

    // Perimeter Cliff Boulders (natural outdoor barrier)
    const rockCount = 96;
    const rockGeo = new THREE.DodecahedronGeometry(3.2, 1);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5c6461, roughness: 0.94 });
    this.disposableGeos.push(rockGeo);
    this.disposableMats.push(rockMat);

    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    for (let i = 0; i < rockCount; i++) {
      const a = (i / rockCount) * Math.PI * 2;
      const r = WORLD_RADIUS + 4 + (i % 3) * 2.5;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      _dummy.position.set(x, groundHeightAt(x, z) + 0.8, z);
      _dummy.rotation.set(i * 0.4, i * 1.1, 0);
      _dummy.scale.set(1.2 + (i % 4) * 0.2, 0.9 + (i % 3) * 0.35, 1.1);
      _dummy.updateMatrix();
      rocks.setMatrixAt(i, _dummy.matrix);
    }
    rocks.computeBoundingSphere();
    this.scene.add(rocks);
  }

  private buildLandmarkProps(woodTex: THREE.Texture, woodBump: THREE.Texture) {
    // Berry bushes around Berry Grove (Chiikawa)
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x45803d, roughness: 0.85 });
    const berryMat = new THREE.MeshStandardMaterial({ color: 0xef476f, roughness: 0.4 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bx = LANDMARKS.berryGrove.x + Math.cos(a) * 6.5;
      const bz = LANDMARKS.berryGrove.z + Math.sin(a) * 6.5;
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), bushMat);
      bush.position.set(bx, groundHeightAt(bx, bz) + 0.55, bz);
      this.scene.add(bush);
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), berryMat);
      berry.position.set(bx + 0.4, groundHeightAt(bx, bz) + 1.0, bz + 0.4);
      this.scene.add(berry);
    }

    // Ramen Shrine Torii / Stand (Shisa)
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      bumpMap: woodBump,
      bumpScale: 0.04,
      roughness: 0.72,
    });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc94238, roughness: 0.65 });
    const sx = LANDMARKS.ramenShrine.x;
    const sz = LANDMARKS.ramenShrine.z - 4.2;
    const sy = groundHeightAt(sx, sz);
    const gate = new THREE.Group();
    gate.position.set(sx, sy, sz);
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 3.6, 10), redMat);
    p1.position.set(-1.8, 1.8, 0);
    const p2 = p1.clone();
    p2.position.set(1.8, 1.8, 0);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.38, 0.45), redMat);
    topBeam.position.set(0, 3.55, 0);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.22), woodMat);
    signBoard.position.set(0, 2.9, 0);
    gate.add(p1, p2, topBeam, signBoard);
    this.scene.add(gate);

    // Boss Altar Stone Pillars & Eerie Torchlight (0, 62)
    const altarMat = new THREE.MeshStandardMaterial({ color: 0x3b3545, roughness: 0.85 });
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xff5470,
      emissive: 0xff2a55,
      emissiveIntensity: 1.2,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = LANDMARKS.bossAltar.x + Math.cos(a) * 11;
      const pz = LANDMARKS.bossAltar.z + Math.sin(a) * 11;
      const py = groundHeightAt(px, pz);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 4.4, 8), altarMat);
      pillar.position.set(px, py + 2.2, pz);
      pillar.castShadow = true;
      this.scene.add(pillar);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), flameMat);
      orb.position.set(px, py + 4.7, pz);
      this.scene.add(orb);
    }
    const altarLight = new THREE.PointLight(0xff3e64, 3.2, 26, 1.4);
    altarLight.position.set(LANDMARKS.bossAltar.x, groundHeightAt(0, LANDMARKS.bossAltar.z) + 5.5, LANDMARKS.bossAltar.z);
    this.scene.add(altarLight);
  }

  private spawnBoss(anisotropy: number, shadowTex: THREE.Texture) {
    const rig = createMonsterRig(true, anisotropy, shadowTex);
    const bx = LANDMARKS.bossAltar.x;
    const bz = LANDMARKS.bossAltar.z;
    const by = groundHeightAt(bx, bz);
    rig.group.position.set(bx, by, bz);
    this.scene.add(rig.group);

    this.monsters.push({
      id: 'final_boss',
      isBoss: true,
      rig,
      pos: new THREE.Vector3(bx, by, bz),
      vel: new THREE.Vector3(),
      hp: 750,
      maxHp: 750,
      speed: 4.8,
      damage: 25,
      attackCooldown: 0,
      hitFlash: 0,
      alive: true,
      patrolCenter: new THREE.Vector3(bx, by, bz),
      patrolAngle: 0,
      bossPhase: 1,
      bossInvulnTimer: 0,
      tailSweepCooldown: 4.2,
      tailSweepState: 'idle',
      tailSweepTimer: 0,
      tailSweepHitDealt: false,
      tailSweepLockedYaw: 0,
    });
  }

  private spawnNightMonster() {
    const activeNormal = this.monsters.filter((m) => !m.isBoss && m.alive).length;
    if (activeNormal >= 7) return;

    const anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const rig = createMonsterRig(false, anisotropy, this.shadowTex);

    // Spawn 18-32m away from player, outside Safe Huts
    let sx = 0;
    let sz = 0;
    for (let attempt = 0; attempt < 15; attempt++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 18 + Math.random() * 14;
      sx = THREE.MathUtils.clamp(this.playerPos.x + Math.cos(a) * dist, -74, 74);
      sz = THREE.MathUtils.clamp(this.playerPos.z + Math.sin(a) * dist, -74, 74);
      const nearHut = this.huts.some((h) => Math.hypot(sx - h.pos.x, sz - h.pos.z) < 8);
      if (!nearHut) break;
    }

    const sy = groundHeightAt(sx, sz);
    rig.group.position.set(sx, sy, sz);
    this.scene.add(rig.group);

    this.monsters.push({
      id: `chimera_${Date.now()}_${Math.random()}`,
      isBoss: false,
      rig,
      pos: new THREE.Vector3(sx, sy, sz),
      vel: new THREE.Vector3(),
      hp: 85 + (this.dayCount - 1) * 15,
      maxHp: 85 + (this.dayCount - 1) * 15,
      speed: 4.1 + Math.min(1.5, this.dayCount * 0.2),
      damage: 13,
      attackCooldown: 0.5,
      hitFlash: 0,
      alive: true,
      patrolCenter: new THREE.Vector3(sx, sy, sz),
      patrolAngle: Math.random() * Math.PI * 2,
      bossPhase: 1,
      bossInvulnTimer: 0,
      tailSweepCooldown: 0,
      tailSweepState: 'idle',
      tailSweepTimer: 0,
      tailSweepHitDealt: false,
      tailSweepLockedYaw: 0,
    });
  }

  // Public lifecycle actions called by React UI
  public startNewGame() {
    soundEngine.unlock();
    this.resetWorldState();
    this.phase = 'playing';

    // Opening Hachiware sprint-in scene!
    const hachi = this.npcs.get('hachiware');
    if (hachi) {
      hachi.pos.set(0, groundHeightAt(0, -10), -10);
      hachi.rig.group.position.copy(hachi.pos);
      this.hachiwareIntroActive = true;
    }

    this.requestLock();
    this.emitHud();
  }

  private resetWorldState() {
    this.hp = 100;
    this.maxHp = 100;
    this.hunger = 100;
    this.maxHunger = 100;
    this.stamina = 100;
    this.dayCount = 1;
    this.timeOfDay = 0.16;
    this.wasNight = false;

    this.playerPos.set(0, groundHeightAt(0, 7.5), 7.5);
    this.playerVelY = 0;
    this.yaw = 0;
    this.pitch = -0.04;

    this.weapon = 'stick';
    this.stickLevel = 1;
    this.materials = 0;
    this.hasSword = false;
    this.questStage = 'tutorial_hachiware';
    this.rescuedChiikawa = false;
    this.rescuedShisa = false;
    this.metRakko = false;
    this.preparedSupplies = false;
    this.chestsOpened = 0;
    this.monstersDefeated = 0;
    this.damageFlash = 0;
    this.healFlash = 0;

    this.viewModel.stickGroup.visible = true;
    this.viewModel.swordGroup.visible = false;

    // Reset chests
    for (const ch of this.chests) {
      ch.opened = false;
      ch.openProgress = 0;
      ch.rig.lidPivot.rotation.x = 0;
      ch.rig.glowMesh.visible = false;
    }
    for (const ck of this.cookers) {
      ck.cooldown = 0;
    }
    // Reset NPCs
    for (const npc of this.npcs.values()) {
      npc.rescued = npc.id === 'hachiware';
      npc.pos.copy(npc.basePos);
      npc.rig.group.position.copy(npc.pos);
      if (npc.rig.swordOnBack) npc.rig.swordOnBack.visible = true;
    }
    // Remove spawned normal monsters & reset Boss
    const kept: MonsterEntity[] = [];
    for (const m of this.monsters) {
      if (m.isBoss) {
        m.alive = true;
        m.maxHp = 750;
        m.hp = 750;
        m.speed = 4.8;
        m.damage = 25;
        m.bossPhase = 1;
        m.bossInvulnTimer = 0;
        m.tailSweepCooldown = 4.2;
        m.tailSweepState = 'idle';
        m.tailSweepTimer = 0;
        m.tailSweepHitDealt = false;
        m.pos.copy(m.patrolCenter);
        m.rig.group.visible = true;
        m.rig.group.position.copy(m.pos);
        if (m.rig.bossFacePhase1Tex) {
          const headMat = m.rig.head.material as THREE.MeshStandardMaterial;
          headMat.map = m.rig.bossFacePhase1Tex;
          headMat.needsUpdate = true;
        }
        if (m.rig.bossRedEyeGroup) m.rig.bossRedEyeGroup.visible = false;
        if (m.rig.bossRedLight) m.rig.bossRedLight.intensity = 0;
        if (m.rig.bossShieldMesh) m.rig.bossShieldMesh.visible = false;
        if (m.rig.sweepTelegraphMesh) m.rig.sweepTelegraphMesh.visible = false;
        if (m.rig.tailPivot) m.rig.tailPivot.rotation.y = 0;
        kept.push(m);
      } else {
        this.scene.remove(m.rig.group);
      }
    }
    this.monsters = kept;
    this.activeDialogue = null;
    this.callbacks.onDialogueChange(null);
  }

  public requestLock() {
    if (this.phase !== 'playing' || this.activeDialogue) return;
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Fallback drag look remains active
    }
  }

  public resumeGame() {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.requestLock();
      this.emitHud();
    }
  }

  public toggleMute() {
    soundEngine.setMuted(!soundEngine.isMuted());
    this.emitHud();
  }

  public selectWeapon(w: WeaponType) {
    if (w === 'sword' && !this.hasSword) return;
    this.weapon = w;
    this.viewModel.stickGroup.visible = w === 'stick';
    this.viewModel.swordGroup.visible = w === 'sword';
    this.emitHud();
  }

  public upgradeStick() {
    const cost = this.stickLevel;
    if (this.materials < cost) {
      this.callbacks.onToast(`강화 재료가 부족합니다 (필요: ${cost}개)`);
      return;
    }
    this.materials -= cost;
    this.stickLevel += 1;
    soundEngine.playChestOpen();
    this.viewModel.starTipMat.emissiveIntensity = Math.min(1.5, 0.35 + this.stickLevel * 0.2);
    this.callbacks.onToast(`토벌봉 Lv.${this.stickLevel} 강화 완료! (공격력 증가)`);
    this.spawnFloatingCry('강화!', 50, 44, 'usagi');
    this.emitHud();
  }

  public handleDialogueChoice(choice: DialogueChoice) {
    if (!this.activeDialogue) return;
    soundEngine.playNpcChirp();

    if (choice.action === 'tutorial_step') {
      this.activeDialogue = buildNpcDialogue(
        this.activeDialogue.npcId,
        choice.nextStep ?? 1,
        this.getDialogueContext()
      );
      this.callbacks.onDialogueChange(this.activeDialogue);
      return;
    }

    if (choice.action === 'heal') {
      if (this.activeDialogue.npcId === 'chiikawa' && !this.rescuedChiikawa) {
        this.rescuedChiikawa = true;
        this.maxHp += 30;
        this.hp = Math.min(this.maxHp, this.hp + 50);
        this.healFlash = 0.7;
        const chii = this.npcs.get('chiikawa');
        if (chii) {
          chii.rescued = true;
          chii.pos.copy(chii.campPos);
          chii.rig.group.position.copy(chii.pos);
        }
        soundEngine.playChestOpen();
        this.callbacks.onToast('치이카와 구출! 최대 체력 +30 & 체력 회복!');
      } else if (this.activeDialogue.npcId === 'shisa' && !this.rescuedShisa) {
        this.rescuedShisa = true;
        this.stamina = 100;
        this.hp = Math.min(this.maxHp, this.hp + 30);
        this.healFlash = 0.7;
        const shisa = this.npcs.get('shisa');
        if (shisa) {
          shisa.rescued = true;
          shisa.pos.copy(shisa.campPos);
          shisa.rig.group.position.copy(shisa.pos);
        }
        soundEngine.playChestOpen();
        this.callbacks.onToast('시사 합류! 특제 라멘 파워로 공격력 +8!');
      }
      this.advanceQuestProgress();
      this.closeDialogue();
      return;
    }

    if (choice.action === 'claim_sword') {
      this.hasSword = true;
      this.metRakko = true;
      const rakko = this.npcs.get('rakko');
      if (rakko) {
        rakko.rescued = true;
        if (rakko.rig.swordOnBack) rakko.rig.swordOnBack.visible = false;
        rakko.pos.copy(rakko.campPos);
        rakko.rig.group.position.copy(rakko.pos);
      }
      this.selectWeapon('sword');
      this.questStage = 'stage4_boss';
      soundEngine.playVictoryFanfare();
      this.spawnFloatingCry('야하!!', 50, 40, 'critical');
      this.callbacks.onToast('전설의 무기 [랏코의 검] 획득 및 장착 완료!');
      this.closeDialogue();
      return;
    }

    // Close / end tutorial
    if (this.activeDialogue.npcId === 'hachiware' && this.questStage === 'tutorial_hachiware') {
      this.questStage = this.preparedSupplies ? 'stage2_companions' : 'stage1_prepare';
    }
    this.closeDialogue();
  }

  private closeDialogue() {
    this.activeDialogue = null;
    this.callbacks.onDialogueChange(null);
    this.requestLock();
    this.emitHud();
  }

  private getDialogueContext() {
    return {
      questStage: this.questStage,
      rescuedChiikawa: this.rescuedChiikawa,
      rescuedShisa: this.rescuedShisa,
      hasSword: this.hasSword,
      preparedSupplies: this.preparedSupplies,
    };
  }

  private advanceQuestProgress() {
    if (this.questStage === 'stage1_prepare' && this.preparedSupplies) {
      this.questStage = 'stage2_companions';
      this.callbacks.onToast('보급 준비 완료! 치이카와와 시사를 찾아 숲을 탐험하세요.');
    }
    if (this.questStage === 'stage2_companions' && this.rescuedChiikawa && this.rescuedShisa) {
      this.questStage = 'stage3_rakko';
      this.callbacks.onToast('모든 동료 구출! 북쪽 안개 언덕에서 랏코 씨를 만나세요.');
    }
    this.emitHud();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mouseup', this.onMouseUp);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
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
    this.emitHud();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.code] = true;

    if (this.phase !== 'playing') return;

    if (e.code === 'Escape') {
      if (this.activeDialogue) {
        this.closeDialogue();
      } else if (!this.pointerLocked) {
        this.phase = 'paused';
        this.emitHud();
      }
      return;
    }

    if (this.activeDialogue) {
      if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') {
        const firstChoice = this.activeDialogue.choices[0];
        if (firstChoice) this.handleDialogueChoice(firstChoice);
      }
      return;
    }

    if (e.code === 'KeyE') {
      this.triggerInteract();
    } else if (e.code === 'Digit1') {
      this.selectWeapon('stick');
    } else if (e.code === 'Digit2') {
      this.selectWeapon('sword');
    } else if (e.code === 'KeyU') {
      this.upgradeStick();
    } else if (e.code === 'KeyQ') {
      this.triggerUsagiCheer();
    } else if (e.code === 'KeyM') {
      this.toggleMute();
    } else if (e.code === 'Space' && this.onGround) {
      this.playerVelY = 6.2;
      this.onGround = false;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'playing' || this.activeDialogue) return;
    soundEngine.unlock();

    if (!this.pointerLocked) {
      this.isDraggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.requestLock();
    }

    if (e.button === 0) {
      this.triggerAttack();
    } else if (e.button === 2) {
      this.triggerUsagiCheer();
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.phase !== 'playing' || this.activeDialogue) return;

    const sens = 0.0022;
    if (this.pointerLocked) {
      this.yaw -= e.movementX * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * sens, -1.2, 1.2);
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.yaw -= dx * 0.004;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.004, -1.2, 1.2);
    }
  };

  private onMouseUp = () => {
    this.isDraggingLook = false;
  };

  private triggerUsagiCheer() {
    if (this.tauntingBoost > 0) return;
    this.tauntingBoost = 1.2;
    this.stamina = Math.min(100, this.stamina + 25);
    const cry = USAGI_CRIES[Math.floor(Math.random() * USAGI_CRIES.length)];
    soundEngine.playUsagiCry(this.cryCounter++);
    this.spawnFloatingCry(cry, 48 + (Math.random() - 0.5) * 14, 38, 'usagi');
  }

  private triggerAttack() {
    if (this.swingCooldown > 0) return;

    const isSword = this.weapon === 'sword';
    this.isSwinging = true;
    this.swingProgress = 0;
    this.swingCooldown = isSword ? 0.36 : 0.42;

    soundEngine.playSwing(isSword);
    soundEngine.playUsagiCry(this.cryCounter);
    const cry = USAGI_CRIES[this.cryCounter % USAGI_CRIES.length];
    this.cryCounter++;
    this.spawnFloatingCry(cry, 55 + (Math.random() - 0.5) * 16, 46 + (Math.random() - 0.5) * 10, 'usagi');

    // Hit detection along forward cone
    const forward = _v1.set(0, 0, -1).applyAxisAngle(_v2.set(0, 1, 0), this.yaw);
    const reach = isSword ? 4.2 : 3.2;
    const baseDamage = isSword
      ? 48 + (this.rescuedShisa ? 8 : 0)
      : 18 + (this.stickLevel - 1) * 9 + (this.rescuedShisa ? 8 : 0);

    let hitSomething = false;
    for (const m of this.monsters) {
      if (!m.alive) continue;
      const toMonster = _v3.subVectors(m.pos, this.playerPos);
      toMonster.y = 0;
      const dist = toMonster.length();
      const hitRadius = m.isBoss ? reach + 1.4 : reach;
      if (dist > hitRadius) continue;

      toMonster.normalize();
      const dot = forward.dot(toMonster);
      if (dot < 0.35 && dist > 1.4) continue;

      hitSomething = true;

      // Boss momentary invulnerability during Phase 2 awakening!
      if (m.isBoss && m.bossInvulnTimer > 0) {
        this.spawnFloatingCry('무적!', 50 + (Math.random() - 0.5) * 10, 34, 'critical');
        this.callbacks.onToast('거대 괴물이 각성 중이라 공격이 통하지 않습니다!');
        continue;
      }

      let dmg = baseDamage;

      // Boss armor resists normal stick!
      if (m.isBoss && !isSword) {
        dmg = 2;
        this.callbacks.onToast('거대 괴물의 단단한 껍질에 토벌봉이 튕겨나갑니다! 랏코의 검이 필요합니다!');
      }

      m.hp -= dmg;
      m.hitFlash = 0.22;

      // Knockback
      m.pos.addScaledVector(toMonster, m.isBoss ? 0.28 : 1.15);

      this.spawnFloatingCry(
        `-${dmg}`,
        50 + (Math.random() - 0.5) * 12,
        34,
        isSword ? 'critical' : 'damage'
      );

      // Phase 2 Awakening Trigger at <= 30% HP!
      if (m.isBoss && m.bossPhase === 1 && m.hp > 0 && m.hp <= m.maxHp * 0.3) {
        m.bossPhase = 2;
        m.bossInvulnTimer = 2.6;
        m.maxHp = 820;
        m.hp = m.maxHp; // Full HP refill!
        m.speed = 6.3;
        m.damage = 32;
        m.tailSweepCooldown = 2.2;
        m.tailSweepState = 'idle';

        if (m.rig.bossFacePhase2Tex) {
          const headMat = m.rig.head.material as THREE.MeshStandardMaterial;
          headMat.map = m.rig.bossFacePhase2Tex;
          headMat.needsUpdate = true;
        }
        if (m.rig.bossRedEyeGroup) m.rig.bossRedEyeGroup.visible = true;
        if (m.rig.bossRedLight) m.rig.bossRedLight.intensity = 7.5;
        if (m.rig.bossShieldMesh) m.rig.bossShieldMesh.visible = true;

        soundEngine.playBossRoar();
        this.spawnFloatingCry('2페이즈 각성!!', 50, 28, 'critical');
        this.callbacks.onToast('보스 각성! 순간 무적 후 체력을 모두 회복하고 광폭화합니다!');
        this.emitHud();
        continue;
      }

      if (m.hp <= 0) {
        m.alive = false;
        m.rig.group.visible = false;
        if (m.rig.sweepTelegraphMesh) m.rig.sweepTelegraphMesh.visible = false;
        this.monstersDefeated++;

        if (m.isBoss) {
          this.questStage = 'completed';
          this.phase = 'victory';
          soundEngine.playVictoryFanfare();
          if (document.pointerLockElement) document.exitPointerLock();
          this.emitHud();
        } else {
          this.materials += 1;
          this.callbacks.onToast('괴물 토벌! 강화 재료 +1 획득!');
        }
      }
    }

    if (hitSomething) {
      soundEngine.playHit(isSword);
    }
  }

  private triggerInteract() {
    if (!this.activePrompt) return;
    const prompt = this.activePrompt;

    if (prompt.kind === 'npc') {
      const npcId = prompt.id as NpcId;
      soundEngine.playNpcChirp();
      this.activeDialogue = buildNpcDialogue(npcId, 0, this.getDialogueContext());
      if (document.pointerLockElement) document.exitPointerLock();
      this.callbacks.onDialogueChange(this.activeDialogue);
      this.emitHud();
      return;
    }

    if (prompt.kind === 'chest') {
      const ch = this.chests.find((c) => c.id === prompt.id);
      if (ch && !ch.opened) {
        ch.opened = true;
        ch.rig.glowMesh.visible = true;
        this.chestsOpened++;
        this.materials += 2;
        this.hp = Math.min(this.maxHp, this.hp + 20);
        this.healFlash = 0.45;
        this.preparedSupplies = true;
        soundEngine.playChestOpen();
        this.spawnFloatingCry('재료 +2!', 50, 40, 'heal');
        this.callbacks.onToast('보물상자 발견! 강화 재료 +2 & 체력 +20 회복!');
        this.advanceQuestProgress();
        this.emitHud();
      }
      return;
    }

    if (prompt.kind === 'cooker') {
      const ck = this.cookers.find((c) => c.id === prompt.id);
      if (ck && ck.cooldown <= 0) {
        ck.cooldown = 28;
        this.hunger = this.maxHunger;
        this.hp = Math.min(this.maxHp, this.hp + 35);
        this.healFlash = 0.65;
        this.preparedSupplies = true;
        soundEngine.playCookerHeal();
        this.spawnFloatingCry('따끈한 밥! 회복!', 50, 40, 'heal');
        this.callbacks.onToast('밥솥에서 따뜻한 밥을 먹어 허기와 체력이 회복되었습니다!');
        this.advanceQuestProgress();
        this.emitHud();
      }
      return;
    }

    if (prompt.kind === 'hut_bed') {
      // Rest inside Safe Hut: restore HP & fast-forward night to dawn if night!
      this.hp = this.maxHp;
      this.stamina = 100;
      this.healFlash = 0.8;
      this.preparedSupplies = true;
      soundEngine.playHutSleep();
      if (this.isNightTime()) {
        this.dayCount += 1;
        this.timeOfDay = 0.14;
        this.wasNight = false;
        this.clearNightMonsters();
        this.callbacks.onToast('안전 오두막에서 푹 쉬어 무사히 아침을 맞이했습니다!');
      } else {
        this.callbacks.onToast('오두막에서 휴식하여 체력과 기력을 모두 회복했습니다!');
      }
      this.advanceQuestProgress();
      this.emitHud();
    }
  }

  private clearNightMonsters() {
    this.monsters = this.monsters.filter((m) => {
      if (m.isBoss) return true;
      this.scene.remove(m.rig.group);
      return false;
    });
  }

  private spawnFloatingCry(
    text: string,
    xPercent: number,
    yPercent: number,
    tone: FloatingCry['tone']
  ) {
    this.callbacks.onFloatingCry({
      id: Date.now() + Math.random(),
      text,
      xPercent,
      yPercent,
      tone,
    });
  }

  private isNightTime(): boolean {
    return this.timeOfDay >= 0.58;
  }

  private isPlayerInSafeHut(): boolean {
    for (const h of this.huts) {
      const dist = Math.hypot(this.playerPos.x - h.pos.x, this.playerPos.z - h.pos.z);
      if (dist < 2.95) return true;
    }
    return false;
  }

  private tick = () => {
    if (this.disposed) return;

    const rawDelta = this.clock.getDelta();
    const dt = Math.min(rawDelta, 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.phase === 'title') {
      // Gentle cinematic forest orbit on title screen
      const orbitA = elapsed * 0.14;
      const cx = Math.sin(orbitA) * 16;
      const cz = Math.cos(orbitA) * 16;
      this.camera.position.set(cx, groundHeightAt(cx, cz) + 4.8, cz);
      this.camera.lookAt(0, 1.8, -2);
      this.viewModel.root.visible = false;
    } else if (this.phase === 'playing') {
      this.viewModel.root.visible = true;
      this.updateDayNight(dt);
      this.updatePlayer(dt);
      this.updateViewModel(dt);
      this.updateNpcs(dt, elapsed);
      this.updateProps(dt, elapsed);
      this.updateMonsters(dt, elapsed);
      this.updateInteractPrompt();
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateDayNight(dt: number) {
    if (!this.activeDialogue) {
      this.timeOfDay += dt / this.cycleDuration;
      if (this.timeOfDay >= 1.0) {
        this.timeOfDay -= 1.0;
        this.dayCount += 1;
      }
    }

    const isNight = this.isNightTime();
    if (isNight && !this.wasNight) {
      this.wasNight = true;
      this.callbacks.onToast('밤이 찾아왔습니다! 괴물들이 숲 전역에 출몰합니다!');
      this.spawnNightMonster();
      this.spawnNightMonster();
    } else if (!isNight && this.wasNight) {
      this.wasNight = false;
      this.clearNightMonsters();
      this.callbacks.onToast('아침 해가 떠올랐습니다! 괴물들이 물러갑니다.');
    }

    // Spawn night monsters periodically
    if (isNight && !this.activeDialogue) {
      this.monsterSpawnTimer += dt;
      if (this.monsterSpawnTimer >= 9.5) {
        this.monsterSpawnTimer = 0;
        this.spawnNightMonster();
      }
    }

    // Sky, Fog, Sun & Moon lighting interpolation
    // 0.0-0.48 Day, 0.48-0.58 Dusk, 0.58-0.92 Night, 0.92-1.0 Dawn
    let nightBlend = 0;
    let duskBlend = 0;
    if (this.timeOfDay < 0.46) {
      nightBlend = 0;
    } else if (this.timeOfDay < 0.58) {
      const t = (this.timeOfDay - 0.46) / 0.12;
      duskBlend = Math.sin(t * Math.PI);
      nightBlend = t;
    } else if (this.timeOfDay < 0.92) {
      nightBlend = 1;
    } else {
      const t = (this.timeOfDay - 0.92) / 0.08;
      duskBlend = Math.sin(t * Math.PI) * 0.7;
      nightBlend = 1 - t;
    }

    _c1.copy(DAY_SKY).lerp(NIGHT_SKY, nightBlend).lerp(DUSK_SKY, duskBlend * 0.65);
    (this.scene.background as THREE.Color).copy(_c1);

    _c2.copy(DAY_FOG).lerp(NIGHT_FOG, nightBlend).lerp(DUSK_FOG, duskBlend * 0.6);
    this.fog.color.copy(_c2);
    this.fog.density = THREE.MathUtils.lerp(0.01, 0.036, nightBlend);

    // Sun & Moon sky disc positions
    const sunAngle = this.timeOfDay * Math.PI * 2;
    const sunX = this.playerPos.x + Math.cos(sunAngle) * 110;
    const sunY = Math.sin(sunAngle) * 78 + 18;
    const sunZ = this.playerPos.z - 60;
    this.sunDisc.position.set(sunX, sunY, sunZ);
    this.sunDisc.visible = sunY > -6;
    this.moonDisc.position.set(
      this.playerPos.x - Math.cos(sunAngle) * 110,
      -Math.sin(sunAngle) * 78 + 20,
      this.playerPos.z - 60
    );
    this.moonDisc.visible = this.moonDisc.position.y > -4;

    this.sunLight.position.set(
      this.playerPos.x + Math.cos(sunAngle) * 46,
      Math.max(12, Math.sin(sunAngle) * 54 + 18),
      this.playerPos.z + 20
    );
    this.sunLight.target.position.copy(this.playerPos);

    _c3.setHex(0xfff1d0).lerp(new THREE.Color(0x6d84c9), nightBlend);
    this.sunLight.color.copy(_c3);
    this.sunLight.intensity = THREE.MathUtils.lerp(1.85, 0.35, nightBlend);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.85, 0.28, nightBlend);

    // Clouds & distant mountain horizon tint
    this.cloudInst.rotation.y += dt * 0.008;
    this.cloudInst.position.set(this.playerPos.x * 0.3, 0, this.playerPos.z * 0.3);
    this.cloudMat.color
      .setHex(0xffffff)
      .lerp(new THREE.Color(0x283252), nightBlend)
      .lerp(new THREE.Color(0xffb59e), duskBlend * 0.55);
    this.cloudMat.opacity = THREE.MathUtils.lerp(0.78, 0.3, nightBlend);
    this.mountainMat.color
      .setHex(0x4b635e)
      .lerp(new THREE.Color(0x161f34), nightBlend)
      .lerp(new THREE.Color(0x7c5c63), duskBlend * 0.45);

    // Player lantern warms up at night
    this.playerLantern.intensity = THREE.MathUtils.lerp(0.0, 2.4, nightBlend);
    (this.starField.material as THREE.PointsMaterial).opacity = nightBlend * 0.9;
    this.starField.position.set(this.playerPos.x, 0, this.playerPos.z);

    // Hut lanterns brighter at night
    for (const h of this.huts) {
      h.rig.lanternLight.intensity = THREE.MathUtils.lerp(1.4, 3.6, nightBlend);
    }
  }

  private updatePlayer(dt: number) {
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    if (this.healFlash > 0) this.healFlash = Math.max(0, this.healFlash - dt * 1.8);
    if (this.tauntingBoost > 0) this.tauntingBoost = Math.max(0, this.tauntingBoost - dt);

    if (this.activeDialogue) {
      // Face NPC smoothly during conversation
      const npc = this.npcs.get(this.activeDialogue.npcId);
      if (npc) {
        const dx = npc.pos.x - this.playerPos.x;
        const dz = npc.pos.z - this.playerPos.z;
        const targetYaw = Math.atan2(-dx, -dz);
        this.yaw = THREE.MathUtils.lerp(this.yaw, targetYaw, 1 - Math.exp(-8 * dt));
        this.pitch = THREE.MathUtils.lerp(this.pitch, -0.06, 1 - Math.exp(-8 * dt));
      }
      this.camera.position.set(this.playerPos.x, this.playerPos.y + this.eyeHeight, this.playerPos.z);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      return;
    }

    // Arrow key camera look fallback
    const lookSpeed = 1.9;
    if (this.keys['ArrowLeft']) this.yaw += lookSpeed * dt;
    if (this.keys['ArrowRight']) this.yaw -= lookSpeed * dt;
    if (this.keys['ArrowUp']) this.pitch = THREE.MathUtils.clamp(this.pitch + lookSpeed * 0.7 * dt, -1.2, 1.2);
    if (this.keys['ArrowDown']) this.pitch = THREE.MathUtils.clamp(this.pitch - lookSpeed * 0.7 * dt, -1.2, 1.2);

    // Movement input
    let moveZ = 0;
    let moveX = 0;
    if (this.keys['KeyW']) moveZ -= 1;
    if (this.keys['KeyS']) moveZ += 1;
    if (this.keys['KeyA']) moveX -= 1;
    if (this.keys['KeyD']) moveX += 1;

    const moving = moveX !== 0 || moveZ !== 0;
    const sprinting = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && moving && this.stamina > 2;
    if (sprinting) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      const regen = this.rescuedShisa ? 22 : 15;
      this.stamina = Math.min(100, this.stamina + regen * dt);
    }

    // Hunger gentle drain
    this.hunger = Math.max(0, this.hunger - (sprinting ? 1.15 : 0.45) * dt);
    if (this.hunger <= 0) {
      this.hp = Math.max(0, this.hp - 3.2 * dt);
      if (this.hp <= 0) this.triggerGameOver();
    }

    const baseSpeed = sprinting ? 9.2 : 6.1;
    const speed = this.tauntingBoost > 0 ? baseSpeed * 1.25 : baseSpeed;

    if (moving) {
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;

      const sinY = Math.sin(this.yaw);
      const cosY = Math.cos(this.yaw);
      const worldMoveX = moveX * cosY + moveZ * sinY;
      const worldMoveZ = -moveX * sinY + moveZ * cosY;

      this.playerPos.x += worldMoveX * speed * dt;
      this.playerPos.z += worldMoveZ * speed * dt;
      this.weaponBobTime += dt * (sprinting ? 13 : 9);
    }

    // Collide with obstacles, hut walls (leaving doorway open!), and outer forest boundary
    this.resolveCollisions();

    // Vertical physics
    const groundY = groundHeightAt(this.playerPos.x, this.playerPos.z);
    if (!this.onGround) {
      this.playerVelY -= 18 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= groundY) {
        this.playerPos.y = groundY;
        this.playerVelY = 0;
        this.onGround = true;
      }
    } else {
      this.playerPos.y = groundY;
    }

    const bobY = moving && this.onGround ? Math.sin(this.weaponBobTime) * 0.045 : 0;
    this.camera.position.set(
      this.playerPos.x,
      this.playerPos.y + this.eyeHeight + bobY,
      this.playerPos.z
    );
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    // Emit React HUD ~12 times per second
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.08) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private resolveCollisions() {
    const playerRadius = 0.55;

    // World radius boundary
    const r = Math.hypot(this.playerPos.x, this.playerPos.z);
    if (r > WORLD_RADIUS - 2) {
      const scale = (WORLD_RADIUS - 2) / r;
      this.playerPos.x *= scale;
      this.playerPos.z *= scale;
    }

    // Tree / prop cylinders
    for (const ob of this.obstacles) {
      const dx = this.playerPos.x - ob.x;
      const dz = this.playerPos.z - ob.z;
      const minD = ob.radius + playerRadius;
      const d = Math.hypot(dx, dz);
      if (d < minD && d > 0.0001) {
        const push = (minD - d) / d;
        this.playerPos.x += dx * push;
        this.playerPos.z += dz * push;
      }
    }

    // Circular hut wall ring with open front doorway facing +Z (in hut local space)
    for (const h of this.huts) {
      const dx = this.playerPos.x - h.pos.x;
      const dz = this.playerPos.z - h.pos.z;
      const d = Math.hypot(dx, dz);
      if (d > 2.4 && d < 3.65) {
        // Transform offset into hut local space
        const cosR = Math.cos(-h.rotY);
        const sinR = Math.sin(-h.rotY);
        const lx = dx * cosR - dz * sinR;
        const lz = dx * sinR + dz * cosR;
        const angle = Math.atan2(lx, lz); // 0 is +Z doorway
        if (Math.abs(angle) > 0.42) {
          // Push either inside (<2.4) or outside (>3.65)
          const targetR = d < 3.05 ? 2.4 : 3.65;
          const s = targetR / d;
          this.playerPos.x = h.pos.x + dx * s;
          this.playerPos.z = h.pos.z + dz * s;
        }
      }
    }
  }

  private updateViewModel(dt: number) {
    if (this.swingCooldown > 0) this.swingCooldown = Math.max(0, this.swingCooldown - dt);

    const idleBob = Math.sin(this.clock.elapsedTime * 2.4) * 0.01;
    const walkSwayX = Math.cos(this.weaponBobTime * 0.5) * 0.022;
    const walkSwayY = Math.abs(Math.sin(this.weaponBobTime * 0.5)) * 0.018;

    this.viewModel.leftArm.position.set(-0.42 - walkSwayX * 0.6, -0.34 + idleBob + walkSwayY * 0.7, -0.52);

    if (this.isSwinging) {
      this.swingProgress += dt * 4.8;
      if (this.swingProgress >= 1) {
        this.isSwinging = false;
        this.swingProgress = 0;
      }
    }

    const s = Math.sin(this.swingProgress * Math.PI);
    this.viewModel.rightPivot.position.set(
      0.42 - s * 0.24 + walkSwayX,
      -0.34 - s * 0.08 + idleBob - walkSwayY,
      -0.48 - s * 0.2
    );
    this.viewModel.rightPivot.rotation.set(
      -s * 1.15,
      s * 0.85,
      s * 0.7
    );
  }

  private updateNpcs(dt: number, elapsed: number) {
    const hachi = this.npcs.get('hachiware');
    if (hachi && this.hachiwareIntroActive) {
      // Tearful Hachiware runs urgently up to Usagi!
      const targetX = this.playerPos.x;
      const targetZ = this.playerPos.z - 2.6;
      const dx = targetX - hachi.pos.x;
      const dz = targetZ - hachi.pos.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.35) {
        const spd = 7.4;
        hachi.pos.x += (dx / dist) * spd * dt;
        hachi.pos.z += (dz / dist) * spd * dt;
        hachi.pos.y = groundHeightAt(hachi.pos.x, hachi.pos.z) + Math.abs(Math.sin(elapsed * 14)) * 0.14;
        hachi.rig.group.position.copy(hachi.pos);
        hachi.rig.group.rotation.y = Math.atan2(dx, dz);
      } else {
        this.hachiwareIntroActive = false;
        hachi.pos.y = groundHeightAt(hachi.pos.x, hachi.pos.z);
        hachi.rig.group.position.copy(hachi.pos);
        // Open Hachiware tutorial dialogue automatically!
        soundEngine.playNpcChirp();
        this.activeDialogue = buildNpcDialogue('hachiware', 0, this.getDialogueContext());
        if (document.pointerLockElement) document.exitPointerLock();
        this.callbacks.onDialogueChange(this.activeDialogue);
        this.emitHud();
      }
    }

    for (const npc of this.npcs.values()) {
      if (npc.id === 'hachiware' && this.hachiwareIntroActive) continue;
      // Gentle idle bounce & look at player when nearby
      const dx = this.playerPos.x - npc.pos.x;
      const dz = this.playerPos.z - npc.pos.z;
      const dist = Math.hypot(dx, dz);
      const bob = Math.sin(elapsed * 3.5 + npc.pos.x) * 0.04;
      npc.rig.group.position.set(npc.pos.x, npc.pos.y + bob, npc.pos.z);

      if (dist < 10) {
        const targetRot = Math.atan2(dx, dz);
        npc.rig.group.rotation.y = THREE.MathUtils.lerp(
          npc.rig.group.rotation.y,
          targetRot,
          1 - Math.exp(-6 * dt)
        );
      }
      // Chiikawa trembling animation before rescue!
      if (npc.id === 'chiikawa' && !npc.rescued) {
        npc.rig.group.position.x += Math.sin(elapsed * 38) * 0.025;
      }
    }
  }

  private updateProps(dt: number, elapsed: number) {
    for (const ch of this.chests) {
      if (ch.opened && ch.openProgress < 1) {
        ch.openProgress = Math.min(1, ch.openProgress + dt * 4);
        ch.rig.lidPivot.rotation.x = -ch.openProgress * (Math.PI * 0.62);
      }
      if (ch.rig.glowMesh.visible) {
        ch.rig.glowMesh.rotation.y = elapsed * 2.2;
        ch.rig.glowMesh.position.y = 0.62 + Math.sin(elapsed * 3.5) * 0.06;
      }
    }

    for (const ck of this.cookers) {
      if (ck.cooldown > 0) {
        ck.cooldown = Math.max(0, ck.cooldown - dt);
        ck.rig.indicatorMat.emissiveIntensity = 0.15;
        ck.rig.steamGroup.visible = false;
      } else {
        ck.rig.indicatorMat.emissiveIntensity = 0.9;
        ck.rig.steamGroup.visible = true;
        ck.rig.steamGroup.position.y = 1.18 + ((elapsed * 0.45) % 0.35);
      }
    }
  }

  private updateMonsters(dt: number, elapsed: number) {
    const playerSafe = this.isPlayerInSafeHut();

    for (const m of this.monsters) {
      if (!m.alive) continue;

      if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);
      if (m.hitFlash > 0) {
        m.hitFlash = Math.max(0, m.hitFlash - dt);
        const flashOn = m.hitFlash > 0;
        for (const mesh of m.rig.hitFlashMeshes) {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          mat.emissive.setHex(flashOn ? 0xff4455 : 0x000000);
          mat.emissiveIntensity = flashOn ? 0.6 : 0;
        }
      }

      // Boss Phase 2 momentary invulnerability transition
      if (m.isBoss && m.bossInvulnTimer > 0) {
        m.bossInvulnTimer = Math.max(0, m.bossInvulnTimer - dt);
        if (m.rig.bossShieldMesh) {
          m.rig.bossShieldMesh.visible = m.bossInvulnTimer > 0;
          m.rig.bossShieldMesh.rotation.y += dt * 3.4;
          const pulse = 1 + Math.sin(elapsed * 12) * 0.06;
          m.rig.bossShieldMesh.scale.setScalar(pulse);
        }
        if (m.rig.bossRedLight) {
          m.rig.bossRedLight.intensity = 6.5 + Math.sin(elapsed * 14) * 2.5;
        }
        m.rig.body.position.y = m.bossInvulnTimer > 0 ? Math.abs(Math.sin(elapsed * 9)) * 0.35 : 0;
        m.pos.y = groundHeightAt(m.pos.x, m.pos.z);
        m.rig.group.position.copy(m.pos);
        continue;
      }

      if (m.isBoss && m.bossPhase === 2 && m.rig.bossRedLight) {
        m.rig.bossRedLight.intensity = 6.2 + Math.sin(elapsed * 8) * 1.6;
      }

      const dx = this.playerPos.x - m.pos.x;
      const dz = this.playerPos.z - m.pos.z;
      const dist = Math.hypot(dx, dz);

      const aggroRange = m.isBoss ? 25 : 24;
      const canChase = !this.activeDialogue && dist < aggroRange && !playerSafe;

      // Boss Phase 2 Frontal Wide Tail-Sweep AoE Pattern
      if (m.isBoss && m.bossPhase === 2 && !this.activeDialogue) {
        if (m.tailSweepState === 'idle') {
          m.tailSweepCooldown -= dt;
          if (m.tailSweepCooldown <= 0 && canChase && dist < 11.5) {
            m.tailSweepState = 'telegraph';
            m.tailSweepTimer = 0.95;
            m.tailSweepHitDealt = false;
            m.tailSweepLockedYaw = Math.atan2(dx, dz);
            m.rig.group.rotation.y = m.tailSweepLockedYaw;
            if (m.rig.sweepTelegraphMesh) {
              m.rig.sweepTelegraphMesh.visible = true;
            }
            this.spawnFloatingCry('꼬리 강타 준비!', 50, 30, 'damage');
          }
        } else if (m.tailSweepState === 'telegraph') {
          m.tailSweepTimer -= dt;
          m.rig.group.rotation.y = m.tailSweepLockedYaw;
          if (m.rig.tailPivot) {
            const windT = Math.min(1, 1 - m.tailSweepTimer / 0.95);
            m.rig.tailPivot.rotation.y = THREE.MathUtils.lerp(0, Math.PI * 0.45, windT);
          }
          if (m.rig.sweepTelegraphMesh) {
            const mat = m.rig.sweepTelegraphMesh.material as THREE.MeshBasicMaterial;
            mat.opacity = 0.34 + Math.sin(elapsed * 22) * 0.16;
          }
          if (m.tailSweepTimer <= 0) {
            m.tailSweepState = 'sweep';
            m.tailSweepTimer = 0.45;
            soundEngine.playBossRoar();
          }
          m.pos.y = groundHeightAt(m.pos.x, m.pos.z);
          m.rig.group.position.copy(m.pos);
          continue;
        } else if (m.tailSweepState === 'sweep') {
          m.tailSweepTimer -= dt;
          m.rig.group.rotation.y = m.tailSweepLockedYaw;
          const p = Math.min(1, 1 - m.tailSweepTimer / 0.45);
          if (m.rig.tailPivot) {
            // Whip tail rapidly across entire front (+Z = PI)
            m.rig.tailPivot.rotation.y = THREE.MathUtils.lerp(Math.PI * 0.45, Math.PI * 1.55, p);
          }

          if (p >= 0.3 && !m.tailSweepHitDealt && !playerSafe) {
            m.tailSweepHitDealt = true;
            const fwdX = Math.sin(m.tailSweepLockedYaw);
            const fwdZ = Math.cos(m.tailSweepLockedYaw);
            const toPX = this.playerPos.x - m.pos.x;
            const toPZ = this.playerPos.z - m.pos.z;
            const pDist = Math.hypot(toPX, toPZ);
            if (pDist <= 9.6 && pDist > 0.01) {
              const dot = (fwdX * toPX + fwdZ * toPZ) / pDist;
              if (dot >= 0.22) {
                const sweepDmg = 36;
                this.hp = Math.max(0, this.hp - sweepDmg);
                this.damageFlash = 0.95;
                this.playerPos.x += (toPX / pDist) * 2.2;
                this.playerPos.z += (toPZ / pDist) * 2.2;
                soundEngine.playPlayerHurt();
                this.spawnFloatingCry(`-${sweepDmg} 꼬리 광역 강타!`, 50, 56, 'damage');
                if (this.hp <= 0) {
                  this.triggerGameOver();
                  return;
                }
              }
            }
          }

          if (m.tailSweepTimer <= 0) {
            m.tailSweepState = 'idle';
            m.tailSweepCooldown = 4.4;
            if (m.rig.sweepTelegraphMesh) m.rig.sweepTelegraphMesh.visible = false;
            if (m.rig.tailPivot) m.rig.tailPivot.rotation.y = 0;
          }
          m.pos.y = groundHeightAt(m.pos.x, m.pos.z);
          m.rig.group.position.copy(m.pos);
          continue;
        }
      }

      if (canChase) {
        const stopDist = m.isBoss ? 2.9 : 1.7;
        if (dist > stopDist) {
          const step = m.speed * dt;
          const nextX = m.pos.x + (dx / dist) * step;
          const nextZ = m.pos.z + (dz / dist) * step;

          // Keep monsters out of Safe Huts!
          const hitsHut = this.huts.some((h) => Math.hypot(nextX - h.pos.x, nextZ - h.pos.z) < 4.5);
          if (!hitsHut) {
            m.pos.x = nextX;
            m.pos.z = nextZ;
          }
        } else if (m.attackCooldown <= 0) {
          // Monster strikes Usagi!
          m.attackCooldown = m.isBoss ? (m.bossPhase === 2 ? 0.95 : 1.15) : 1.5;
          this.hp = Math.max(0, this.hp - m.damage);
          this.damageFlash = 0.85;
          if (m.isBoss) soundEngine.playBossRoar();
          else soundEngine.playPlayerHurt();
          this.spawnFloatingCry(`-${m.damage}`, 50, 58, 'damage');

          if (this.hp <= 0) {
            this.triggerGameOver();
            return;
          }
        }
        m.rig.group.rotation.y = Math.atan2(dx, dz);
      } else {
        // Patrol / idle around anchor
        m.patrolAngle += dt * (m.isBoss ? 0.38 : 0.7);
        const radius = m.isBoss ? 2.5 : 4.5;
        const tx = m.patrolCenter.x + Math.cos(m.patrolAngle) * radius;
        const tz = m.patrolCenter.z + Math.sin(m.patrolAngle) * radius;
        const pdx = tx - m.pos.x;
        const pdz = tz - m.pos.z;
        const pd = Math.hypot(pdx, pdz);
        if (pd > 0.2) {
          m.pos.x += (pdx / pd) * m.speed * 0.45 * dt;
          m.pos.z += (pdz / pd) * m.speed * 0.45 * dt;
          m.rig.group.rotation.y = Math.atan2(pdx, pdz);
        }
      }

      m.pos.y = groundHeightAt(m.pos.x, m.pos.z);
      m.rig.group.position.copy(m.pos);

      // Menacing arm/tail idle bob
      const swing = Math.sin(elapsed * (canChase ? 10 : 4)) * 0.34;
      m.rig.leftArm.rotation.x = swing;
      m.rig.rightArm.rotation.x = -swing;
      if (m.rig.tailPivot && m.tailSweepState === 'idle') {
        m.rig.tailPivot.rotation.y = Math.sin(elapsed * 2.5) * 0.24;
      }
    }
  }

  private triggerGameOver() {
    this.phase = 'gameover';
    if (document.pointerLockElement) document.exitPointerLock();
    this.emitHud();
  }

  private updateInteractPrompt() {
    if (this.activeDialogue) {
      this.activePrompt = null;
      return;
    }

    let best: InteractPrompt | null = null;
    let bestDist = 4.2;

    for (const npc of this.npcs.values()) {
      const d = this.playerPos.distanceTo(npc.pos);
      if (d < bestDist) {
        bestDist = d;
        const names: Record<NpcId, string> = {
          hachiware: '하치와레와 대화하기',
          chiikawa: npc.rescued ? '치이카와와 대화하기' : '치이카와 구출하기!',
          shisa: npc.rescued ? '시사와 대화하기' : '시사 구출하기!',
          rakko: this.hasSword ? '랏코와 대화하기' : '랏코에게 말 걸기',
        };
        best = { id: npc.id, label: names[npc.id], kind: 'npc' };
      }
    }

    for (const ch of this.chests) {
      if (ch.opened) continue;
      const d = this.playerPos.distanceTo(ch.pos);
      if (d < bestDist) {
        bestDist = d;
        best = {
          id: ch.id,
          label: '보물상자 열기',
          sublabel: '강화 재료 +2 · 체력 회복',
          kind: 'chest',
        };
      }
    }

    for (const ck of this.cookers) {
      const d = this.playerPos.distanceTo(ck.pos);
      if (d < bestDist) {
        bestDist = d;
        best = {
          id: ck.id,
          label: ck.cooldown > 0 ? `밥솥 준비 중 (${Math.ceil(ck.cooldown)}초)` : '밥솥 열기',
          sublabel: ck.cooldown > 0 ? '잠시 후 다시 열 수 있음' : '허기 100% · 체력 +35 회복',
          kind: 'cooker',
        };
      }
    }

    for (const h of this.huts) {
      const d = Math.hypot(this.playerPos.x - h.pos.x, this.playerPos.z - h.pos.z);
      if (d < 3.1) {
        best = {
          id: h.id,
          label: this.isNightTime() ? `${h.name}에서 밤 보내기` : `${h.name}에서 휴식하기`,
          sublabel: this.isNightTime() ? '아침까지 안전하게 휴식 & 체력 전부 회복' : '체력 & 스태미나 전부 회복',
          kind: 'hut_bed',
        };
        break;
      }
    }

    this.activePrompt = best;
  }

  private getObjectiveCopy(): { title: string; detail: string } {
    switch (this.questStage) {
      case 'tutorial_hachiware':
        return {
          title: '하치와레의 이야기 듣기',
          detail: '다가오는 하치와레와 [E] 키로 대화하세요.',
        };
      case 'stage1_prepare':
        return {
          title: '1단계: 숲속 오두막 & 보급품 확보',
          detail: '주변 보물상자, 밥솥, 또는 안전 오두막을 확인해 생존 준비를 마치세요.',
        };
      case 'stage2_companions': {
        const missing: string[] = [];
        if (!this.rescuedChiikawa) missing.push('치이카와(남서쪽 산딸기 숲)');
        if (!this.rescuedShisa) missing.push('시사(남동쪽 라멘 사당)');
        return {
          title: '2단계: 흩어진 동료 구출',
          detail: `남은 동료: ${missing.join(' · ')}`,
        };
      }
      case 'stage3_rakko':
        return {
          title: '3단계: 전설의 무기 "랏코의 검"',
          detail: '북쪽 안개 언덕에서 랏코 씨를 만나 검을 넘겨받으세요.',
        };
      case 'stage4_boss':
        return {
          title: '4단계: 최종 괴물 토벌',
          detail: '랏코의 검([2])을 장착하고 남쪽 심연의 제단에서 거대 괴물을 쓰러뜨리세요!',
        };
      case 'completed':
        return {
          title: '모든 임무 완료!',
          detail: '숲에 평화가 돌아왔습니다.',
        };
    }
  }

  private computeCompassMarkers(): CompassMarker[] {
    const markers: CompassMarker[] = [];

    const addMarker = (id: string, label: string, x: number, z: number, kind: CompassMarker['kind']) => {
      const dx = x - this.playerPos.x;
      const dz = z - this.playerPos.z;
      const distance = Math.round(Math.hypot(dx, dz));
      // Player forward is (-sin(yaw), -cos(yaw))
      const worldAngle = Math.atan2(-dx, -dz);
      let rel = ((worldAngle - this.yaw) * 180) / Math.PI;
      while (rel > 180) rel -= 360;
      while (rel < -180) rel += 360;
      markers.push({ id, label, angleDeg: -rel, distance, kind });
    };

    if (this.questStage === 'stage2_companions') {
      if (!this.rescuedChiikawa) addMarker('m_chii', '치이카와', LANDMARKS.berryGrove.x, LANDMARKS.berryGrove.z, 'companion');
      if (!this.rescuedShisa) addMarker('m_shisa', '시사', LANDMARKS.ramenShrine.x, LANDMARKS.ramenShrine.z, 'companion');
    } else if (this.questStage === 'stage3_rakko') {
      addMarker('m_rakko', '랏코', LANDMARKS.mistyRidge.x, LANDMARKS.mistyRidge.z, 'quest');
    } else if (this.questStage === 'stage4_boss') {
      addMarker('m_boss', '최종 괴물', LANDMARKS.bossAltar.x, LANDMARKS.bossAltar.z, 'boss');
    }

    // Nearest Safe Hut marker
    let nearestHut = this.huts[0];
    let minHutDist = Infinity;
    for (const h of this.huts) {
      const d = Math.hypot(h.pos.x - this.playerPos.x, h.pos.z - this.playerPos.z);
      if (d < minHutDist) {
        minHutDist = d;
        nearestHut = h;
      }
    }
    if (nearestHut) {
      addMarker('m_hut', '안전 오두막', nearestHut.pos.x, nearestHut.pos.z, 'hut');
    }

    return markers;
  }

  private emitHud() {
    const boss = this.monsters.find((m) => m.isBoss);
    const bossDist = boss ? this.playerPos.distanceTo(boss.pos) : 999;
    const isNight = this.isNightTime();

    // Format 24-hour clock string: 0.0 -> 06:00, 0.58 -> 20:00
    const totalMinutes = Math.floor(((this.timeOfDay + 0.25) % 1) * 24 * 60);
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    const obj = this.getObjectiveCopy();

    this.callbacks.onHudUpdate({
      phase: this.phase,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      hunger: Math.ceil(this.hunger),
      maxHunger: this.maxHunger,
      stamina: Math.ceil(this.stamina),
      dayCount: this.dayCount,
      timeOfDay: this.timeOfDay,
      isNight,
      clockLabel: `${isNight ? '밤' : '낮'} ${hh}:${mm}`,
      weapon: this.weapon,
      stickLevel: this.stickLevel,
      materials: this.materials,
      hasSword: this.hasSword,
      inSafeHut: this.isPlayerInSafeHut(),
      questStage: this.questStage,
      rescuedChiikawa: this.rescuedChiikawa,
      rescuedShisa: this.rescuedShisa,
      metRakko: this.metRakko,
      preparedSupplies: this.preparedSupplies,
      chestsOpened: this.chestsOpened,
      totalChests: CHESTS.length,
      monstersDefeated: this.monstersDefeated,
      bossHp: boss ? Math.max(0, Math.ceil(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 750,
      bossActive: Boolean(boss && boss.alive && bossDist < 30),
      bossPhase: boss ? boss.bossPhase : 1,
      bossInvulnerable: Boolean(boss && boss.bossInvulnTimer > 0),
      bossTailTelegraph: Boolean(boss && boss.tailSweepState === 'telegraph'),
      pointerLocked: this.pointerLocked,
      muted: soundEngine.isMuted(),
      interactPrompt: this.activePrompt,
      compassMarkers: this.computeCompassMarkers(),
      objectiveTitle: obj.title,
      objectiveDetail: obj.detail,
      damageFlash: this.damageFlash,
      healFlash: this.healFlash,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mouseup', this.onMouseUp);

    this.disposableGeos.forEach((g) => g.dispose());
    this.disposableMats.forEach((m) => m.dispose());
    this.disposableTexs.forEach((t) => t.dispose());
    this.pmremEnvTex?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
