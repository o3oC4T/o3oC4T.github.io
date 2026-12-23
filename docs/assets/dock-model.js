import * as T from './three.js';
import { surface, displayImage } from './textures.js?v=adaptive1';

export const pitch = 1.57;
export const slotZ = 1.02;
export const rackZ = -1.24;
export const deckHeight = 1.58;
const up = -Math.PI / 2;

function place(parent, geometry, material, x, y, z) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}

function block(parent, mat, w, h, d, x, y, z, r = 0.03) {
  return place(
    parent,
    r ? new T.RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    mat,
    x,
    y,
    z,
  );
}

function texture(canvas) {
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function decal(parent, canvas, w, h, x, y, z, top = false, transparent = true) {
  const mat = new T.MeshBasicMaterial({ map: texture(canvas), transparent, depthWrite: !transparent });
  const obj = place(parent, new T.PlaneGeometry(w, h), mat, x, y, z);
  if (top) obj.rotation.x = up;
  return obj;
}

// Studio softboxes in view space. Rounded bevels catch the strip lights when
// the deck turns. The textured alloy needs no environment downloads or shadow pass.
function alloy(base, polish = 1) {
  return new T.ShaderMaterial({
    uniforms: { base: { value: new T.Color(base).convertLinearToSRGB() }, polish: { value: polish } },
    vertexShader: `varying vec3 n, pos, localPos;
      void main(){
        n=normalMatrix*normal;
        localPos=position;
        vec4 p=modelViewMatrix*vec4(position,1.);
        pos=p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `varying vec3 n, pos, localPos;
      uniform vec3 base;
      uniform float polish;
      float strip(vec3 r,vec3 light,float power){return pow(max(0.,dot(r,normalize(light))),power);}
      void main(){
        vec3 N=normalize(n), V=normalize(-pos), R=reflect(-V,N);
        float fres=pow(1.-max(0.,dot(V,N)),3.);
        float soft=strip(R,vec3(-.55,.65,.43),5.);
        float bounce=strip(R,vec3(1.,.24,-.45),6.);
        float key=strip(R,vec3(-.33,.9,.1),25.);
        float top=strip(R,vec3(.3,1.,-.8),18.);
        float edge=strip(R,vec3(-.9,.2,-.46),13.);
        float fill=.27+.35*max(0.,dot(N,normalize(vec3(-.55,.92,.5))))+.16*max(N.z,0.);
        vec3 c=base*fill;
        c+=polish*(vec3(.94,.89,1.)*(.28*key+.085*soft)+vec3(.76,.83,1.)*(.28*bounce+.13*top)
        +vec3(1.,.54,.8)*(.38*edge+.075*strip(R,vec3(-1.,0.,.15),8.))+vec3(.26,.23,.33)*fres);
        c+=vec3(.035,.019,.047)*smoothstep(-4.,4.,localPos.x);
        c+=polish*vec3(.055,.032,.047)*pow(max(0.,dot(R,normalize(vec3(-.48,.85,-.74)))),14.);
        c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.021;
        gl_FragColor=vec4(c,1.);
      }`,
  });
}

function glow(parent, w, h, x, y, z, color, opacity, top) {
  const lamp = decal(
    parent,
    surface(128, 128, (ctx) => {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.35, '#ffffff85');
      g.addColorStop(1, '#ffffff00');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }),
    w,
    h,
    x,
    y,
    z,
    top,
  );
  lamp.material.blending = T.AdditiveBlending;
  lamp.material.opacity = opacity;
  lamp.material.color.set(color);
  return lamp;
}

function shadow(parent, x, y, z, w, d, alpha, blur = 0.25) {
  const plane = decal(
    parent,
    surface(512, 256, (ctx, w, h) => {
      ctx.fillStyle = 'black';
      ctx.filter = 'blur(' + blur * 70 + 'px)';
      ctx.beginPath();
      ctx.roundRect(68, 64, w - 136, h - 128, 36);
      ctx.fill();
    }),
    w * 1.35,
    d * 2,
    x,
    y,
    z,
    true,
  );
  plane.material.opacity = alpha;
  return plane;
}

function chipShape(width, height) {
  const shape = new T.Shape(),
    x = width / 2,
    y = height / 2;
  shape.moveTo(-x + 0.09, -y);
  shape.lineTo(x - 0.09, -y);
  shape.quadraticCurveTo(x, -y, x, -y + 0.09);
  shape.lineTo(x, y - 0.32);
  shape.lineTo(x - 0.32, y);
  shape.lineTo(-x + 0.09, y);
  shape.quadraticCurveTo(-x, y, -x, y - 0.09);
  shape.lineTo(-x, -y + 0.09);
  shape.quadraticCurveTo(-x, -y, -x + 0.09, -y);
  return shape;
}

function makeChip(parent, image, card) {
  const chip = new T.Group();
  parent.add(chip);
  const body = new T.ExtrudeGeometry(chipShape(1.36, 1.98), {
    depth: 0.135,
    bevelSegments: 3,
    bevelThickness: 0.03,
    bevelSize: 0.032,
    curveSegments: 5,
  });
  place(chip, body, alloy('#413946', 1.3), 0, 0, -0.0675);
  const face = new T.ShapeGeometry(chipShape(1.32, 1.94));
  const { position, uv } = face.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, position.getX(i) / 1.32 + 0.5, position.getY(i) / 1.94 + 0.5);
  // Keep the printed ink dark while a narrow diffraction band moves over the foil.
  const label = new T.ShaderMaterial({
    uniforms: { foil: { value: texture(image) }, lift: { value: 0 } },
    vertexShader: `varying vec2 coords; varying float angle;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        coords=uv;
        angle=reflect(normalize(p.xyz),normalize(normalMatrix*normal)).x;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `uniform sampler2D foil; uniform float lift;
      varying vec2 coords; varying float angle;
      void main(){
        vec3 rgb=texture2D(foil,coords).rgb;
        float t=coords.x*.75+coords.y*.32+angle*1.3+lift*.67;
        float glint=pow(.5+.5*cos(t*7.),14.);
        vec3 prism=.5+.5*cos(t*10.+vec3(0.,2.1,4.2));
        float paper=smoothstep(.03,.5,rgb.r)*smoothstep(.19,.25,coords.y);
        rgb+=paper*(.06*prism+(.11+.16*lift)*glint);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  });
  chip.userData.foil = label.uniforms.lift;
  place(chip, face, label, 0, 0, 0.099);
  const pin = new T.MeshBasicMaterial({ color: card.color });
  block(chip, pin, 0.7, 0.013, 0.058, -0.15, 1.023, 0, 0.006);
  return chip;
}

// Recessed fasteners and vents are baked into the same face to keep draw calls low.
function deckPrint(ctx, w, h) {
  ctx.scale(w / 1040, h / 440);
  for (const x of [35, 1005])
    for (const y of [39, 400]) {
      const g = ctx.createLinearGradient(x - 12, y - 12, x + 12, y + 12);
      g.addColorStop(0, '#0d0c12');
      g.addColorStop(0.55, '#282833');
      g.addColorStop(1, '#868290');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, 7);
      ctx.fill();
      ctx.strokeStyle = '#100e18';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#08080c';
      ctx.beginPath();
      for (let i = 0; i < 6; i++)
        ctx.lineTo(x + 5 * Math.sin((i * Math.PI) / 3), y + 5 * Math.cos((i * Math.PI) / 3));
      ctx.fill();
    }
  for (const offset of [72, 758]) {
    for (let i = 0; i < 12; i++) {
      const x = offset + i * 18;
      ctx.fillStyle = '#aba2bf44';
      ctx.beginPath();
      ctx.roundRect(x, 245, 10, 115, 5);
      ctx.fill();
      ctx.fillStyle = '#0d0b13';
      ctx.beginPath();
      ctx.roundRect(x - 1, 242, 10, 115, 5);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#e4dceaab';
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('READ ONLY', 520, 213);
  for (const sign of [-1, 1]) {
    const x = 520 + sign * 166;
    ctx.beginPath();
    ctx.moveTo(x - 7 * sign, 315);
    ctx.lineTo(x + 6 * sign, 306);
    ctx.lineTo(x + 6 * sign, 324);
    ctx.fill();
  }
  for (let i = 0; i <= 30; i++) {
    ctx.fillStyle = '#f5e1ff50';
    ctx.fillRect(370 + i * 10, 393, 1.3, i % 5 === 0 ? 12 : 5);
  }
}

function frontPrint(ctx, w, h) {
  ctx.scale(w / 1040, h / 150);
  ctx.fillStyle = '#efe6f7';
  ctx.font = 'bold 30px Manrope,sans-serif';
  ctx.fillText('YEONG CHOI', 51, 73);
  ctx.font = '18px "JetBrains Mono",monospace';
  ctx.fillStyle = '#aea7bf';
  ctx.fillText('D F I R   /   A I', 52, 105);
  ctx.fillStyle = '#a39cae';
  ctx.font = '15px "JetBrains Mono",monospace';
  ctx.fillText('C4T', 762, 81);
  ctx.save();
  ctx.translate(901, 74);
  for (let i = 0; i <= 26; i++) {
    ctx.save();
    ctx.rotate((i - 13) * 0.177);
    ctx.fillRect(-1, -53, 2, i % 2 ? 4 : 8);
    ctx.restore();
  }
  ctx.restore();
}
function dial(parent, x, y, z, steel, black, light) {
  const dial = new T.Group();
  dial.rotation.x = Math.PI / 2;
  dial.scale.setScalar(0.85);
  dial.position.set(x, y, z);
  parent.add(dial);
  for (const [r, d, base, mat] of [
    [0.5, 0.062, 0, black],
    [0.439, 0.22, 0.105, steel],
    [0.388, 0.05, 0.2, black],
    [0.353, 0.033, 0.222, steel],
  ]) {
    place(dial, new T.CylinderGeometry(r, r, d, 64), mat, 0, base, 0);
  }
  const line = block(dial, light, 0.034, 0.01, 0.13, -0.116, 0.24, -0.24, 0);
  line.rotation.y = 0.45;
  return dial;
}

export function buildDock(scene, cards, images) {
  const deck = new T.Group();
  scene.add(deck);
  const black = alloy('#100f16', 0.2),
    iron = alloy('#33323c', 0.76),
    steel = alloy('#595661', 1.26);
  const rim = alloy('#393741', 0.98),
    recess = new T.MeshBasicMaterial({ color: 0x07060b });
  const light = new T.MeshBasicMaterial({ color: 0xffb3df });
  // Gasket, chassis, brushed lid and a thin reveal between the two halves.
  block(deck, black, 10.04, 0.25, 4.14, 0, 0.143, 0, 0.115);
  block(deck, iron, 10.4, 1.16, 4.4, 0, 0.73, 0, 0.19);
  block(deck, black, 10.28, 0.12, 4.29, 0, 1.28, 0, 0.045);
  block(deck, rim, 10.4, 0.28, 4.4, 0, 1.44, 0, 0.119);
  decal(deck, surface(2080, 880, deckPrint), 10.4, 4.4, 0, deckHeight + 0.004, 0, true);
  // The storage rail is separate from the recessed active port.
  shadow(deck, 0, 1.589, rackZ, 9.9, 1.04, 0.75, 0.34);
  block(deck, black, 9.83, 0.125, 0.94, 0, 1.626, rackZ, 0.055);
  block(deck, iron, 9.73, 0.085, 0.82, 0, 1.676, rackZ, 0.04);
  const chips = cards.map((card, i) => {
    const x = (i - 2.5) * pitch;
    block(deck, recess, 1.49, 0.024, 0.37, x, 1.72, rackZ, 0.012);
    block(deck, black, 1.47, 0.068, 0.092, x, 1.73, rackZ + 0.202, 0.025);
    block(
      deck,
      new T.MeshBasicMaterial({ color: card.color }),
      0.39,
      0.021,
      0.025,
      x,
      1.764,
      rackZ + 0.228,
      0.007,
    );
    const chip = makeChip(deck, images[i], card);
    chip.position.set(x, 2.65, rackZ - 0.16);
    chip.rotation.x = -0.17;
    return chip;
  });

  shadow(deck, 0, 1.59, slotZ, 2.9, 1.04, 0.82, 0.35);
  block(deck, black, 2.81, 0.146, 1.016, 0, 1.64, slotZ, 0.07);
  block(deck, steel, 2.7, 0.125, 0.927, 0, 1.716, slotZ, 0.06);
  block(deck, iron, 2.616, 0.079, 0.843, 0, 1.764, slotZ, 0.039);
  block(deck, light, 2.034, 0.025, 0.474, 0, 1.808, slotZ, 0.012);
  block(deck, recess, 1.96, 0.028, 0.395, 0, 1.812, slotZ, 0.012);
  for (const direction of [-1, 1])
    block(deck, steel, 0.12, 0.06, 0.456, direction * 1.16, 1.82, slotZ, 0.028);
  const halo = glow(deck, 3.6, 1.06, 0, 1.84, slotZ, '#ffb3df', 0.21, true);
  // Black glass terminal and knurled selector on the front fascia.
  decal(deck, surface(2080, 300, frontPrint), 10.4, 1.5, 0, 0.74, 2.207);
  block(deck, black, 4.54, 1.05, 0.135, 0, 0.736, 2.216, 0.064);
  block(deck, steel, 4.416, 0.968, 0.073, 0, 0.736, 2.268, 0.034);
  const screen = surface(1024, 236, () => {});
  const display = decal(deck, screen, 4.31, 0.88, 0, 0.736, 2.308, false, false);
  block(deck, light, 0.087, 0.087, 0.036, 2.91, 0.74, 2.22, 0.018);
  const status = glow(deck, 0.8, 0.8, 2.91, 0.74, 2.245, '#ffb3df', 0.6, false);
  const knob = dial(deck, 3.81, 0.74, 2.212, steel, black, light);
  shadow(deck, 0, -0.005, 0, 10.8, 4.95, 0.91, 0.45);
  shadow(deck, 0, -0.01, 0, 10.3, 4.3, 0.9, 0.12);
  const pool = glow(deck, 9.2, 3.5, 0, 0, 2.06, '#ffb3df', 0.16, true);
  const movingShadow = shadow(deck, 0, 1.596, 0, 1.97, 0.83, 0.46, 0.59);
  movingShadow.visible = false;
  const wash = glow(deck, 3.9, 1.43, 0, 1.598, rackZ + 0.47, '#ffb3df', 0.15, true);
  let lastKey;
  function updateDisplay(index, step) {
    const key = `${index}:${step}`;
    if (lastKey === key) return;
    lastKey = key;
    const card = cards[index];
    const color = card?.color || '#ffb3df';
    light.color.set(color);
    for (const g of [status, halo, pool, wash]) g.material.color.set(color);
    wash.visible = !!card;
    if (card) wash.position.x = (index - 2.5) * pitch;
    displayImage(screen.getContext('2d'), card, index, step);
    display.material.map.needsUpdate = true;
    halo.material.opacity = step < 0 ? 0.17 : 0.5;
  }
  return { deck, chips, knob, updateDisplay, movingShadow };
}
