import { paintPastelSurface } from './pastel-surface.js';

export const identifiers = ['RES-01', 'CTF-02', 'RUB-03', 'O3O-04', 'HNR-05', 'EDU-06'];

export function surface(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  return canvas;
}

function chipLabel(card, index, paths) {
  return surface(512, 720, (ctx, w, h) => {
    ctx.save();
    ctx.scale(0.5, 1);
    paintPastelSurface(ctx, index, card.accent);
    ctx.restore();
    const color = card.color;
    const coat = ctx.createLinearGradient(0, 0, w * 0.68, h);
    coat.addColorStop(0, color + '84');
    coat.addColorStop(0.28, color + 'd9');
    coat.addColorStop(0.51, color + 'a0');
    coat.addColorStop(0.71, color + '38');
    coat.addColorStop(1, color + 'c9');
    if (card.accent !== 'rainbow') {
      ctx.fillStyle = coat;
      ctx.fillRect(0, 0, w, h);
    }
    // A diagonally cut, laser-etched label with a transparent routing pattern.
    const ink = '#211d30';
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(25, 635);
    ctx.lineTo(25, 46);
    ctx.quadraticCurveTo(25, 25, 46, 25);
    ctx.lineTo(384, 25);
    ctx.lineTo(487, 128);
    ctx.lineTo(487, 635);
    ctx.globalAlpha = 0.46;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.font = 'bold 39px "JetBrains Mono", monospace';
    ctx.fillText(identifiers[index], 48, 84);
    for (let i = 0; i < 7; i++) ctx.fillRect(284 + i * 14, 54, i % 3 === 0 ? 9 : 4, 31);
    ctx.save();
    ctx.translate(45, 148);
    ctx.scale(5.95, 5.95);
    ctx.lineWidth = 1.65;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const path of paths) ctx.stroke(path);
    ctx.restore();
    ctx.font = 'bold 78px Manrope, sans-serif';
    ctx.fillText(card.label, 43, 395, 426);
    ctx.fillRect(48, 425, 414, 3);
    ctx.globalAlpha = 0.44;
    for (let i = 0; i < 9; i++) {
      const x = 57 + i * 49,
        dx = i % 2 === 0 ? 26 : -8,
        y = 462 + (i % 3) * 18;
      ctx.beginPath();
      ctx.moveTo(x, 601);
      ctx.lineTo(x, y + 53);
      ctx.lineTo(x + dx, y + 26);
      ctx.lineTo(x + dx, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + dx, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#24212d';
    ctx.fillRect(0, 570, w, h - 570);
    const metal = ctx.createLinearGradient(0, 572, 0, h);
    for (const [stop, c] of [
      [0, '#9b6422'],
      [0.14, '#f1ba53'],
      [0.36, '#fff4bb'],
      [0.55, '#e9b563'],
      [0.88, '#ae762f'],
      [1, '#f8d591'],
    ])
      metal.addColorStop(stop, c);
    ctx.fillStyle = metal;
    for (let i = 0; i < 9; i++) {
      const y = i === 0 || i === 8 ? 582 : 596;
      ctx.beginPath();
      ctx.roundRect(36 + i * 50, y, 38, h - y + 4, 6);
      ctx.fill();
    }
  });
}

export function createProjectTexturePixels(cards, paths) {
  return cards.map((card, index) => chipLabel(card, index, paths[index]));
}

// The profile cat's white bows, tabby blaze and sideways lick at LCD scale.
const pixelCat = [
  'aa.........................aa',
  'aLaa.....................aaLa',
  'aLpLaa.....aaaaaaa.....aaLpLa',
  'aLppLLaaaaagggdgggaaaaaLLppLa',
  'aLpppggggddggdddggddggggpppLa',
  'aLgWWggWWgddgdddgddgWWggWWgLa',
  'aLgWgWWgWgddggdggddgWgWWgWgLa',
  'aLggWaaWgggdgggggdgggWaaWggLa',
  '.agggWWggggggLwLggggggWWggga.',
  '.aLgWggWggggLwwwLggggWggWgLa.',
  '.aLWggggWggLwwwwwLggWggggWLa.',
  '.aLggggggggLwwwwwLggggggggLa.',
  '.aLggkkkgggLwwwwwLgggkkkggLa.',
  'agggkWWkkggwwwwwwwggkWWkkggga',
  'adggkWWkkkgwwwwwwwgkkWWkkggda',
  'agLgkkkkkkLwwwwwwwLkkkkkkgLga',
  'agggkrkkkkwwwwwwwwwkkkkrkggga',
  'aLppLgrkkkwwwwwwwwwkkkrgLppLa',
  '.apppwwwwwwwnnnnwtppwwwwpppa.',
  '.aLLwwwwwwwwwnnntpptwwwwwLLa.',
  '..aLwwwwwwwwwkrtttptwwwwwLa..',
  '...aLwwwwwwwrttttttwwwwwLa...',
  '....aaLwwwwwttttttwwwwLaa....',
  '......aaLLwwwtttwwwLLaa......',
  '........aaLLLLLLLLLaa........',
  '..........aaaaaaaaa..........',
];

const catSprites = new Map();
function profileCat(tint) {
  if (!catSprites.has(tint)) {
    const palette = {
      a: tint, L: '#d2cbd6', g: '#918c97', d: '#585360',
      w: '#fff6eb', W: '#ffffff', k: '#130f1b', r: '#714950',
      p: '#ffb6c7', n: '#ba5a75', t: '#f16a98',
    };
    const sprite = surface(pixelCat[0].length, pixelCat.length, (ctx) => {
      pixelCat.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          if (row[x] === '.') continue;
          ctx.fillStyle = palette[row[x]];
          ctx.fillRect(x, y, 1, 1);
        }
      });
    });
    catSprites.set(tint, sprite);
  }
  return catSprites.get(tint);
}

// Screen artwork is rasterized only when the selected chip or mount step changes.
export function displayImage(ctx, card, index, step) {
  const tint = card?.color || '#ffb3df';
  ctx.fillStyle = '#090811';
  ctx.fillRect(0, 0, 1024, 236);
  ctx.fillStyle = tint;
  ctx.shadowBlur = 16;
  ctx.shadowColor = tint + '88';
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const cat = profileCat(tint);
  ctx.drawImage(cat, 34, 14, cat.width * 7, cat.height * 8);
  ctx.restore();
  ctx.font = '54px "JetBrains Mono", monospace';
  ctx.fillText('Yeong@C4T ~ %', 282, 95);
  ctx.font = 'bold 57px "JetBrains Mono", monospace';
  const text = step >= 0 ? 'mount ' + identifiers[index] : card ? './' + card.id : './portfolio';
  ctx.fillText(text, 282, 178);
  if (step < 0) ctx.fillRect(296 + ctx.measureText(text).width, 133, 24, 50);
  else {
    ctx.font = '46px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round((step * 100) / 8) + '%', 960, 94);
    ctx.textAlign = 'left';
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < step ? tint : tint + '33';
      ctx.fillRect(775 + i * 24, 133, 17, 48);
    }
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = tint + '0f';
  for (let y = 0; y < 236; y += 6) ctx.fillRect(0, y, 1024, 2);
  const sheen = ctx.createLinearGradient(80, 0, 950, 220);
  sheen.addColorStop(0, '#9da5e309');
  sheen.addColorStop(0.72, '#859be905');
  sheen.addColorStop(0.73, '#afbbfb12');
  sheen.addColorStop(1, '#e9d8ff02');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 1024, 236);
}
