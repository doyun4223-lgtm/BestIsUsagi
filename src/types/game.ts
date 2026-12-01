export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type WeaponType = 'stick' | 'sword';

export type QuestStage =
  | 'tutorial_hachiware'
  | 'stage1_prepare'
  | 'stage2_companions'
  | 'stage3_rakko'
  | 'stage4_boss'
  | 'completed';

export type NpcId = 'hachiware' | 'chiikawa' | 'shisa' | 'rakko';

export interface DialogueChoice {
  label: string;
  action: 'next' | 'close' | 'tutorial_step' | 'claim_sword' | 'heal';
  nextStep?: number;
}

export interface DialogueState {
  npcId: NpcId;
  speaker: string;
  mood: 'tearful' | 'scared' | 'cheerful' | 'determined';
  text: string;
  stepIndex: number;
  choices: DialogueChoice[];
}

export interface CompassMarker {
  id: string;
  label: string;
  angleDeg: number; // -180 to 180 relative to player look direction
  distance: number;
  kind: 'quest' | 'hut' | 'boss' | 'companion';
}

export interface FloatingCry {
  id: number;
  text: string;
  xPercent: number;
  yPercent: number;
  tone: 'usagi' | 'damage' | 'heal' | 'critical';
}

export interface InteractPrompt {
  id: string;
  label: string;
  sublabel?: string;
  kind: 'npc' | 'chest' | 'cooker' | 'hut_bed' | 'upgrade';
}

export interface HudState {
  phase: GamePhase;
  hp: number;
  maxHp: number;
  hunger: number;
  maxHunger: number;
  stamina: number;
  dayCount: number;
  timeOfDay: number; // 0..1 where 0.0-0.58 is Day, 0.58-1.0 is Night
  isNight: boolean;
  clockLabel: string;
  weapon: WeaponType;
  stickLevel: number;
  materials: number;
  hasSword: boolean;
  inSafeHut: boolean;
  questStage: QuestStage;
  rescuedChiikawa: boolean;
  rescuedShisa: boolean;
  metRakko: boolean;
  preparedSupplies: boolean;
  chestsOpened: number;
  totalChests: number;
  monstersDefeated: number;
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  bossPhase: 1 | 2;
  bossInvulnerable: boolean;
  bossTailTelegraph: boolean;
  pointerLocked: boolean;
  muted: boolean;
  interactPrompt: InteractPrompt | null;
  compassMarkers: CompassMarker[];
  objectiveTitle: string;
  objectiveDetail: string;
  damageFlash: number;
  healFlash: number;
}
