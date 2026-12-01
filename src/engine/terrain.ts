export interface WorldPoint {
  x: number;
  z: number;
}

export interface LandmarkDef {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
}

export const WORLD_RADIUS = 88;

export const LANDMARKS: Record<string, LandmarkDef> = {
  baseCamp: { id: 'baseCamp', name: '시작의 오두막 빈터', x: 0, z: 0, radius: 13 },
  hutNorth: { id: 'hutNorth', name: '북쪽 안전 오두막', x: -26, z: -26, radius: 10 },
  hutEast: { id: 'hutEast', name: '동쪽 안전 오두막', x: 34, z: -12, radius: 10 },
  berryGrove: { id: 'berryGrove', name: '산딸기 숲 (치이카와)', x: -38, z: 22, radius: 12 },
  ramenShrine: { id: 'ramenShrine', name: '라멘 사당 (시사)', x: 42, z: 24, radius: 12 },
  mistyRidge: { id: 'mistyRidge', name: '안개 언덕 (랏코)', x: 0, z: -52, radius: 12 },
  bossAltar: { id: 'bossAltar', name: '심연의 숲 제단 (최종 보스)', x: 0, z: 62, radius: 16 },
};

export interface HutDef {
  id: string;
  name: string;
  x: number;
  z: number;
  rotY: number;
}

export const HUTS: HutDef[] = [
  { id: 'hut_base', name: '시작 오두막', x: -7.5, z: -6.5, rotY: Math.PI * 0.25 },
  { id: 'hut_north', name: '북쪽 오두막', x: -28, z: -28, rotY: Math.PI * 0.15 },
  { id: 'hut_east', name: '동쪽 오두막', x: 36, z: -14, rotY: -Math.PI * 0.4 },
];

export interface CookerDef {
  id: string;
  x: number;
  z: number;
}

export const RICE_COOKERS: CookerDef[] = [
  { id: 'cooker_base', x: 4.5, z: -5.5 },
  { id: 'cooker_north', x: -22, z: -24 },
  { id: 'cooker_east', x: 30, z: -9 },
  { id: 'cooker_berry', x: -34, z: 18 },
  { id: 'cooker_boss_prep', x: 9, z: 42 },
];

export interface ChestDef {
  id: string;
  x: number;
  z: number;
  rotY: number;
}

export const CHESTS: ChestDef[] = [
  { id: 'chest_1', x: 7.5, z: 4.5, rotY: -0.6 },
  { id: 'chest_2', x: -18, z: -12, rotY: 0.4 },
  { id: 'chest_3', x: -42, z: 14, rotY: 1.1 },
  { id: 'chest_4', x: 24, z: 8, rotY: -1.2 },
  { id: 'chest_5', x: 46, z: 18, rotY: 2.3 },
  { id: 'chest_6', x: -8, z: -48, rotY: 0.2 },
  { id: 'chest_7', x: 14, z: -42, rotY: -0.9 },
  { id: 'chest_8', x: -12, z: 44, rotY: 0.7 },
];

export function groundHeightAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);
  let raw =
    Math.sin(x * 0.055) * Math.cos(z * 0.055) * 1.15 +
    Math.sin(x * 0.12 + 1.2) * Math.sin(z * 0.1) * 0.35;

  // Gentle rise near outer forest cliff perimeter
  if (distFromCenter > 76) {
    raw += ((distFromCenter - 76) / 16) * 2.8;
  }

  // Flatten smoothly inside landmarks so huts, NPCs, chests, and boss altar sit flush
  let flattenFactor = 1.0;
  for (const lm of Object.values(LANDMARKS)) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < lm.radius) {
      const t = Math.max(0, (d - lm.radius * 0.45) / (lm.radius * 0.55));
      flattenFactor = Math.min(flattenFactor, t * t * (3 - 2 * t));
    }
  }

  return raw * flattenFactor;
}
