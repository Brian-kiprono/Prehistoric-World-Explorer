import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

export function createCreatureSkinTexture(
  primaryHex: string,
  secondaryHex: string,
  integumentType: 'scales' | 'feathers' | 'fur' | 'carapace' | 'smooth-skin' | 'dermal-plates',
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const key = `skin:${primaryHex}:${secondaryHex}:${integumentType}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle organic mottling
  for (let i = 0; i < 65; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * size;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * size;
    const r = 14 + (i % 24);
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, `${secondaryHex}66`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (integumentType === 'scales' || integumentType === 'dermal-plates') {
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 1;
    const step = integumentType === 'dermal-plates' ? 18 : 11;
    for (let y = 0; y < size; y += step) {
      const offset = (Math.floor(y / step) % 2) * (step * 0.5);
      for (let x = -step; x < size + step; x += step) {
        ctx.beginPath();
        ctx.arc(x + offset, y, step * 0.45, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (integumentType === 'feathers' || integumentType === 'fur') {
    ctx.strokeStyle = `${secondaryHex}88`;
    ctx.lineWidth = integumentType === 'fur' ? 1.5 : 1.1;
    for (let i = 0; i < 420; i++) {
      const x = ((i * 73) % size);
      const y = ((i * 137) % size);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (i % 5) - 2, y + (integumentType === 'fur' ? 16 : 12));
      ctx.stroke();
    }
  } else if (integumentType === 'carapace') {
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    for (let y = 0; y < size; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  textureCache.set(key, tex);
  return tex;
}

export function createTerrainTexture(
  primaryHex: string,
  secondaryHex: string,
  repeat = 12,
): THREE.CanvasTexture {
  const key = `terrain:${primaryHex}:${secondaryHex}:${repeat}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 450; i++) {
    const x = (i * 53) % size;
    const y = (i * 97) % size;
    const w = 4 + (i % 10);
    ctx.fillStyle = i % 2 === 0 ? `${secondaryHex}44` : 'rgba(20,18,14,0.12)';
    ctx.fillRect(x, y, w, w * 0.7);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  textureCache.set(key, tex);
  return tex;
}

export function createMuseumStoneTexture(): THREE.CanvasTexture {
  const key = 'museum-limestone';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#25272C';
  ctx.fillRect(0, 0, size, size);

  // Subtle limestone tile grid & mineral veins
  ctx.strokeStyle = 'rgba(232,228,220,0.08)';
  ctx.lineWidth = 2;
  const tile = 128;
  for (let i = 0; i <= size; i += tile) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(200,155,84,0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 36; i++) {
    ctx.beginPath();
    ctx.moveTo((i * 41) % size, 0);
    ctx.bezierCurveTo(
      (i * 73) % size,
      size * 0.3,
      (i * 19) % size,
      size * 0.7,
      (i * 97) % size,
      size,
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  textureCache.set(key, tex);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const key = 'contact-shadow';
  const existing = textureCache.get(key);
  if (existing) return existing;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}
