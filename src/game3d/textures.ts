import * as THREE from 'three';

export interface ProceduralTextureSet {
  wallStucco: THREE.CanvasTexture;
  wallBrick: THREE.CanvasTexture;
  wallConcrete: THREE.CanvasTexture;
  floorWood: THREE.CanvasTexture;
  floorTile: THREE.CanvasTexture;
  roofShingle: THREE.CanvasTexture;
  doorWood: THREE.CanvasTexture;
  roadAsphalt: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvasTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const wallStucco = makeCanvasTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#ddd6cc';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1600; i++) {
        const x = (i * 73) % s;
        const y = (i * 137) % s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.045)';
        ctx.fillRect(x, y, 3, 2);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, s - 6, s, 6);
    },
    2,
    2,
    maxAnisotropy
  );

  const wallBrick = makeCanvasTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#b45339';
      ctx.fillRect(0, 0, s, s);
      const rows = 8;
      const cols = 4;
      const bh = s / rows;
      const bw = s / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (bw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const shade = ((r * 7 + c * 13) & 3) * 8;
          ctx.fillStyle = `rgb(${168 + shade}, ${76 + Math.floor(shade * 0.5)}, ${54 + Math.floor(shade * 0.4)})`;
          ctx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
        }
      }
    },
    2,
    2,
    maxAnisotropy
  );

  const wallConcrete = makeCanvasTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#73706a';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2000; i++) {
        const x = (i * 97) % s;
        const y = (i * 53) % s;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(20,20,20,0.1)' : 'rgba(220,220,210,0.06)';
        ctx.fillRect(x, y, 4, 3);
      }
      ctx.strokeStyle = 'rgba(25,22,20,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(40, 20);
      ctx.lineTo(75, 95);
      ctx.lineTo(62, 160);
      ctx.stroke();
    },
    2,
    2,
    maxAnisotropy
  );

  const floorWood = makeCanvasTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#9c6b43';
      ctx.fillRect(0, 0, s, s);
      const planks = 8;
      const ph = s / planks;
      for (let i = 0; i < planks; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#a6754b' : '#8f603a';
        ctx.fillRect(0, i * ph + 1, s, ph - 2);
        ctx.fillStyle = 'rgba(45,25,10,0.25)';
        ctx.fillRect(0, i * ph, s, 2);
      }
    },
    4,
    4,
    maxAnisotropy
  );

  const floorTile = makeCanvasTex(
    256,
    (ctx, s) => {
      const cells = 4;
      const cs = s / cells;
      for (let y = 0; y < cells; y++) {
        for (let x = 0; x < cells; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#cbd5e1' : '#94a3b8';
          ctx.fillRect(x * cs, y * cs, cs, cs);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2;
          ctx.strokeRect(x * cs, y * cs, cs, cs);
        }
      }
    },
    5,
    5,
    maxAnisotropy
  );

  const roofShingle = makeCanvasTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(0, 0, s, s);
      const rows = 8;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = r % 2 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect(0, r * rh, s, rh - 2);
      }
    },
    4,
    4,
    maxAnisotropy
  );

  const doorWood = makeCanvasTex(
    128,
    (ctx, s) => {
      ctx.fillStyle = '#6b4226';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#3f2412';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, s - 20, s * 0.42);
      ctx.strokeRect(10, s * 0.54, s - 20, s * 0.38);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(s - 18, s * 0.52, 5, 0, Math.PI * 2);
      ctx.fill();
    },
    1,
    1,
    maxAnisotropy
  );

  const roadAsphalt = makeCanvasTex(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#292d34';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1800; i++) {
        const x = (i * 61) % s;
        const y = (i * 113) % s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.fillStyle = '#eab308';
      ctx.fillRect(s * 0.48, 0, s * 0.04, s * 0.4);
      ctx.fillRect(s * 0.48, s * 0.6, s * 0.04, s * 0.4);
    },
    1,
    1,
    maxAnisotropy
  );

  return {
    wallStucco,
    wallBrick,
    wallConcrete,
    floorWood,
    floorTile,
    roofShingle,
    doorWood,
    roadAsphalt,
    dispose() {
      wallStucco.dispose();
      wallBrick.dispose();
      wallConcrete.dispose();
      floorWood.dispose();
      floorTile.dispose();
      roofShingle.dispose();
      doorWood.dispose();
      roadAsphalt.dispose();
    },
  };
}
