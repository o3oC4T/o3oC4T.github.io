export const identifiers = ['RES-01', 'CTF-02', 'RUB-03', 'O3O-04', 'HNR-05', 'EDU-06'];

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
export function profileCat(tint) {
  if (!catSprites.has(tint)) {
    const palette = {
      a: tint, L: '#d2cbd6', g: '#918c97', d: '#585360',
      w: '#fff6eb', W: '#ffffff', k: '#130f1b', r: '#714950',
      p: '#ffb6c7', n: '#ba5a75', t: '#f16a98',
    };
    const sprite = document.createElement('canvas');
    sprite.width = pixelCat[0].length;
    sprite.height = pixelCat.length;
    const ctx = sprite.getContext('2d');
    pixelCat.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '.') continue;
        ctx.fillStyle = palette[row[x]];
        ctx.fillRect(x, y, 1, 1);
      }
    });
    catSprites.set(tint, sprite);
  }
  return catSprites.get(tint);
}
