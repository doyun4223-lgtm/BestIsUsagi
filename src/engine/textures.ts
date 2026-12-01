import * as THREE from 'three';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createRealisticGroundTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d')!;

  // Rich forest moss, soil, and natural grass base
  ctx.fillStyle = '#4e6f3d';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 512, 512);

  // Soil & moss organic patches
  for (let i = 0; i < 360; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 8 + Math.random() * 34;
    const t = i % 4;
    ctx.fillStyle =
      t === 0
        ? 'rgba(72, 108, 52, 0.34)'
        : t === 1
        ? 'rgba(98, 134, 68, 0.28)'
        : t === 2
        ? 'rgba(84, 72, 52, 0.22)'
        : 'rgba(54, 84, 42, 0.32)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bctx.fillStyle = t === 2 ? 'rgba(40,40,40,0.35)' : 'rgba(155,155,155,0.28)';
    bctx.beginPath();
    bctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    bctx.fill();
  }

  // Fine grass blades & fallen pine needles
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const angle = (Math.random() - 0.5) * 1.1;
    const len = 4 + Math.random() * 7;
    ctx.strokeStyle =
      i % 5 === 0
        ? 'rgba(116, 94, 62, 0.42)'
        : i % 2 === 0
        ? 'rgba(115, 152, 78, 0.5)'
        : 'rgba(45, 76, 36, 0.48)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(angle) * len, y - Math.cos(angle) * len);
    ctx.stroke();

    bctx.strokeStyle = 'rgba(215, 215, 215, 0.35)';
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + Math.sin(angle) * len, y - Math.cos(angle) * len);
    bctx.stroke();
  }

  // Subtle pebbles & tiny clover/wildflowers
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    if (i % 3 === 0) {
      ctx.fillStyle = '#7d7a72';
      ctx.beginPath();
      ctx.ellipse(x, y, 3.2, 2.2, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      bctx.fillStyle = '#dcdcdc';
      bctx.beginPath();
      bctx.arc(x, y, 3, 0, Math.PI * 2);
      bctx.fill();
    } else {
      ctx.fillStyle = i % 2 === 0 ? '#f7f0d2' : '#f2c8d4';
      ctx.beginPath();
      ctx.arc(x, y, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return {
    map: finalizeTexture(colorCanvas, anisotropy, true, 32, 32),
    bumpMap: finalizeTexture(bumpCanvas, anisotropy, false, 32, 32),
  };
}

export function createRealisticBarkTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#533d2e';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Vertical gnarled bark ridges and fissures
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 3 + Math.random() * 12;
    const h = 45 + Math.random() * 140;
    const dark = i % 2 === 0;
    ctx.fillStyle = dark ? 'rgba(34, 23, 17, 0.55)' : 'rgba(110, 86, 66, 0.35)';
    ctx.fillRect(x, y, w, h);

    bctx.fillStyle = dark ? 'rgba(25, 25, 25, 0.65)' : 'rgba(215, 215, 215, 0.45)';
    bctx.fillRect(x, y, w, h);
  }

  // Moss patches near base
  for (let i = 0; i < 24; i++) {
    const x = Math.random() * 512;
    const y = 320 + Math.random() * 180;
    ctx.fillStyle = 'rgba(72, 102, 50, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, 12 + Math.random() * 18, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finalizeTexture(c, anisotropy, true, 2, 3),
    bumpMap: finalizeTexture(b, anisotropy, false, 2, 3),
  };
}

export function createRealisticWoodTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 64) {
    const shade = (y / 64) % 2 === 0 ? '#8c5f3d' : '#7d5233';
    ctx.fillStyle = shade;
    ctx.fillRect(0, y, 512, 61);

    // Wood grain streaks
    for (let g = 0; g < 22; g++) {
      const gy = y + Math.random() * 58;
      ctx.strokeStyle = g % 2 === 0 ? 'rgba(54, 32, 18, 0.28)' : 'rgba(165, 120, 82, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + (Math.random() - 0.5) * 6, 340, gy + (Math.random() - 0.5) * 6, 512, gy);
      ctx.stroke();

      bctx.strokeStyle = 'rgba(135, 135, 135, 0.35)';
      bctx.lineWidth = 1.4;
      bctx.beginPath();
      bctx.moveTo(0, gy);
      bctx.lineTo(512, gy);
      bctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = '#3d2515';
    ctx.fillRect(0, y + 61, 512, 3);
    bctx.fillStyle = '#181818';
    bctx.fillRect(0, y + 61, 512, 3);
  }

  return {
    map: finalizeTexture(c, anisotropy, true, 2, 2),
    bumpMap: finalizeTexture(b, anisotropy, false, 2, 2),
  };
}

export function createShingleTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#5c3c2e';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 512, 512);

  const rowH = 42;
  const colW = 64;
  for (let row = 0; row < 13; row++) {
    const offset = (row % 2) * (colW / 2);
    for (let col = -1; col < 9; col++) {
      const x = col * colW + offset;
      const y = row * rowH;
      const tone = ((row + col) % 3) * 8;
      ctx.fillStyle = `rgb(${96 + tone}, ${60 + tone}, ${44 + tone})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      ctx.fillStyle = 'rgba(32, 18, 12, 0.5)';
      ctx.fillRect(x, y + rowH - 4, colW, 4);

      bctx.fillStyle = `rgb(${155 + tone}, ${155 + tone}, ${155 + tone})`;
      bctx.fillRect(x + 2, y + 2, colW - 4, rowH - 5);
      bctx.fillStyle = '#202020';
      bctx.fillRect(x, y + rowH - 4, colW, 4);
    }
  }

  return {
    map: finalizeTexture(c, anisotropy, true, 4, 3),
    bumpMap: finalizeTexture(b, anisotropy, false, 4, 3),
  };
}

export function createStoneWallTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#6c6f68';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, 512, 512);

  const rowH = 48;
  for (let r = 0; r < 11; r++) {
    let x = (r % 2) * -36;
    while (x < 512) {
      const w = 68 + ((r * 17 + x) % 44);
      const v = 122 + ((r * 13 + x) % 36);
      ctx.fillStyle = `rgb(${v}, ${v - 2}, ${v - 7})`;
      ctx.fillRect(x + 3, r * rowH + 3, w - 6, rowH - 6);

      bctx.fillStyle = `rgb(${160 + (v % 45)}, ${160 + (v % 45)}, ${160 + (v % 45)})`;
      bctx.fillRect(x + 3, r * rowH + 3, w - 6, rowH - 6);
      x += w;
    }
  }

  return {
    map: finalizeTexture(c, anisotropy, true, 3, 2),
    bumpMap: finalizeTexture(b, anisotropy, false, 3, 2),
  };
}

export function createPlasterTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#dfd5c0';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(180, 168, 145, 0.25)' : 'rgba(240, 234, 220, 0.28)';
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, anisotropy, true, 3, 2);
}

export function createContactShadowTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(8, 12, 8, 0.62)');
  grad.addColorStop(0.6, 'rgba(8, 12, 8, 0.26)');
  grad.addColorStop(1, 'rgba(8, 12, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeTexture(canvas, anisotropy, true);
}

export type FaceCharacter =
  | 'hachiware'
  | 'chiikawa'
  | 'shisa'
  | 'rakko'
  | 'monster'
  | 'boss_phase1'
  | 'boss_phase2';

export function createCharacterFaceTexture(
  character: FaceCharacter,
  anisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (character === 'hachiware' || character === 'chiikawa') ctx.fillStyle = '#ffffff';
  else if (character === 'shisa') ctx.fillStyle = '#fef7d6';
  else if (character === 'rakko') ctx.fillStyle = '#fdedcf';
  else if (character === 'boss_phase1') ctx.fillStyle = '#ffffff';
  else if (character === 'boss_phase2') ctx.fillStyle = '#09080c';
  else ctx.fillStyle = '#4e3f5c';

  ctx.fillRect(0, 0, 512, 512);

  const drawHatchedCheek = (cx: number, cy: number) => {
    ctx.fillStyle = '#ffb8ca';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1d1b20';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      const ox = cx + i * 9;
      ctx.beginPath();
      ctx.moveTo(ox - 3, cy + 5);
      ctx.lineTo(ox + 3, cy - 5);
      ctx.stroke();
    }
  };

  const drawNaganoEye = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    bottomCrescent = false,
    tearful = false
  ) => {
    ctx.fillStyle = '#1b181e';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    if (bottomCrescent) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx, cy + ry * 0.25, rx * 0.48, ry * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - rx * 0.22, cy - ry * 0.28, rx * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }

    if (tearful) {
      ctx.fillStyle = 'rgba(135, 210, 255, 0.88)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + ry + 7, rx * 0.78, ry * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + (cx < 256 ? -15 : 15), cy + ry + 20, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  if (character === 'hachiware') {
    ctx.fillStyle = '#75b3d8';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(512, 0);
    ctx.lineTo(512, 186);
    ctx.quadraticCurveTo(380, 198, 256, 134);
    ctx.quadraticCurveTo(132, 198, 0, 186);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#1d1b20';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 186);
    ctx.quadraticCurveTo(132, 198, 256, 134);
    ctx.quadraticCurveTo(380, 198, 512, 186);
    ctx.stroke();

    ctx.strokeStyle = '#1d1b20';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(206, 200);
    ctx.lineTo(222, 198);
    ctx.moveTo(290, 198);
    ctx.lineTo(306, 200);
    ctx.stroke();

    drawNaganoEye(212, 236, 16, 17, false, true);
    drawNaganoEye(300, 236, 16, 17, false, true);
    drawHatchedCheek(174, 272);
    drawHatchedCheek(338, 272);

    ctx.strokeStyle = '#1d1b20';
    ctx.lineWidth = 5.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(234, 266);
    ctx.quadraticCurveTo(245, 282, 256, 264);
    ctx.quadraticCurveTo(267, 282, 278, 266);
    ctx.stroke();

    ctx.fillStyle = '#1d1b20';
    ctx.beginPath();
    ctx.ellipse(256, 254, 5.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(247, 290);
    ctx.lineTo(265, 290);
    ctx.stroke();
  } else if (character === 'chiikawa') {
    ctx.strokeStyle = '#1d1b20';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(206, 198);
    ctx.lineTo(222, 196);
    ctx.moveTo(290, 196);
    ctx.lineTo(306, 198);
    ctx.stroke();

    drawNaganoEye(212, 236, 16, 17, false, true);
    drawNaganoEye(300, 236, 16, 17, false, true);
    drawHatchedCheek(174, 274);
    drawHatchedCheek(338, 274);

    ctx.strokeStyle = '#1d1b20';
    ctx.lineWidth = 5.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(236, 266);
    ctx.quadraticCurveTo(246, 280, 256, 264);
    ctx.quadraticCurveTo(266, 280, 276, 266);
    ctx.stroke();

    ctx.fillStyle = '#1d1b20';
    ctx.beginPath();
    ctx.ellipse(256, 256, 5.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (character === 'shisa') {
    const drawHeartBrow = (cx: number, cy: number) => {
      ctx.fillStyle = '#e69567';
      ctx.strokeStyle = '#1d1b20';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 12);
      ctx.bezierCurveTo(cx - 22, cy - 2, cx - 18, cy - 16, cx, cy - 8);
      ctx.bezierCurveTo(cx + 18, cy - 16, cx + 22, cy - 2, cx, cy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawHeartBrow(210, 198);
    drawHeartBrow(302, 198);

    drawNaganoEye(212, 236, 15, 16, true, false);
    drawNaganoEye(300, 236, 15, 16, true, false);
    drawHatchedCheek(172, 272);
    drawHatchedCheek(340, 272);

    ctx.strokeStyle = '#1d1b20';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(238, 265);
    ctx.quadraticCurveTo(247, 279, 256, 265);
    ctx.quadraticCurveTo(265, 279, 274, 265);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(249, 286);
    ctx.lineTo(263, 286);
    ctx.stroke();
  } else if (character === 'rakko') {
    ctx.fillStyle = '#d9be98';
    ctx.strokeStyle = '#1d1b20';
    ctx.lineWidth = 4.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const sx = 186;
    const sy = 196;
    ctx.moveTo(sx + 6, sy - 24);
    ctx.lineTo(sx + 10, sy - 4);
    ctx.lineTo(sx + 24, sy + 2);
    ctx.lineTo(sx + 6, sy + 7);
    ctx.lineTo(sx - 6, sy + 22);
    ctx.lineTo(sx - 4, sy + 3);
    ctx.lineTo(sx - 18, sy - 4);
    ctx.lineTo(sx - 2, sy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1d1b20';
    ctx.beginPath();
    ctx.arc(224, 212, 3.5, 0, Math.PI * 2);
    ctx.arc(286, 208, 3.5, 0, Math.PI * 2);
    ctx.fill();

    drawNaganoEye(216, 238, 15, 13, true, false);
    drawNaganoEye(298, 234, 15, 13, true, false);
    drawHatchedCheek(178, 272);
    drawHatchedCheek(336, 266);

    ctx.fillStyle = '#1d1b20';
    ctx.beginPath();
    ctx.ellipse(257, 256, 7.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1d1b20';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(240, 267);
    ctx.quadraticCurveTo(249, 278, 257, 264);
    ctx.quadraticCurveTo(265, 278, 274, 267);
    ctx.stroke();
  }

  // BOSS PHASE 1 (142.jfif): Black penguin-like hood dipping between eyes over white face, wide dark oval eyes, whiskers
  else if (character === 'boss_phase1') {
    // Black hood covering back & crown, dipping down to nose bridge between white eye patches
    ctx.fillStyle = '#111015';
    ctx.fillRect(0, 0, 512, 512);

    // Left white face oval
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(208, 248, 56, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Right white face oval
    ctx.beginPath();
    ctx.ellipse(304, 248, 56, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lower white muzzle joining cheeks
    ctx.beginPath();
    ctx.ellipse(256, 278, 92, 46, 0, 0, Math.PI * 2);
    ctx.fill();

    // Black central cowl dip between eyes
    ctx.fillStyle = '#111015';
    ctx.beginPath();
    ctx.moveTo(234, 170);
    ctx.lineTo(278, 170);
    ctx.lineTo(276, 238);
    ctx.quadraticCurveTo(256, 254, 236, 238);
    ctx.closePath();
    ctx.fill();

    // Bold eyes (white sclera rim + dark pupil + white glint)
    const drawBossEye = (ex: number, ey: number) => {
      ctx.strokeStyle = '#111015';
      ctx.lineWidth = 6;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 22, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#111015';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 14, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 4, ey - 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
    };
    drawBossEye(214, 238);
    drawBossEye(298, 238);

    // Small nose, 'w' mouth + tongue, and 2 whisker lines each side
    ctx.strokeStyle = '#111015';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(243, 266);
    ctx.quadraticCurveTo(250, 276, 256, 264);
    ctx.quadraticCurveTo(262, 276, 269, 266);
    ctx.stroke();
    ctx.fillStyle = '#111015';
    ctx.beginPath();
    ctx.ellipse(256, 282, 8, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Whiskers
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(196, 274);
    ctx.lineTo(212, 271);
    ctx.moveTo(194, 286);
    ctx.lineTo(212, 282);
    ctx.moveTo(316, 274);
    ctx.lineTo(300, 271);
    ctx.moveTo(318, 286);
    ctx.lineTo(300, 282);
    ctx.stroke();
  }

  // BOSS PHASE 2: Pitch-black awakened face + blazing crimson glowing eyes & sharp grin
  else if (character === 'boss_phase2') {
    ctx.fillStyle = '#09080d';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle dark crimson cheek contours
    ctx.strokeStyle = '#40101e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(256, 260, 96, 72, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Blazing crimson-red eyes
    const drawRedEye = (ex: number, ey: number) => {
      const g = ctx.createRadialGradient(ex, ey, 3, ex, ey, 28);
      g.addColorStop(0, '#ff8095');
      g.addColorStop(0.45, '#ff1233');
      g.addColorStop(1, 'rgba(255, 10, 40, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ex, ey, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ff1f3d';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 19, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff0f3';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 6, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawRedEye(214, 236);
    drawRedEye(298, 236);

    // Sharp eerie grin
    ctx.strokeStyle = '#ff3355';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(222, 282);
    ctx.lineTo(238, 294);
    ctx.lineTo(256, 280);
    ctx.lineTo(274, 294);
    ctx.lineTo(290, 282);
    ctx.stroke();
  }

  // Standard Night Chimera Monster
  else {
    ctx.fillStyle = '#ffcf48';
    ctx.beginPath();
    ctx.ellipse(205, 232, 24, 18, -0.2, 0, Math.PI * 2);
    ctx.ellipse(307, 232, 24, 18, 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#180814';
    ctx.beginPath();
    ctx.ellipse(205, 232, 6, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(307, 232, 6, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffdfe6';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(192, 295);
    ctx.lineTo(216, 314);
    ctx.lineTo(236, 294);
    ctx.lineTo(256, 316);
    ctx.lineTo(276, 294);
    ctx.lineTo(296, 314);
    ctx.lineTo(320, 295);
    ctx.stroke();
  }

  return finalizeTexture(canvas, anisotropy, true);
}
