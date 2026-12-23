// Orthographic etchings for the six chips. The dialog only mounts one at a time.
const series = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const rad = Math.PI / 180;
const point = (r, a) => [Math.round(r * Math.cos(a * rad)), Math.round(r * Math.sin(a * rad))];
const mirror = shape => `<g>${shape}</g><g transform="scale(-1 1)">${shape}</g>`;
const sparkle = (x, y, size) => `<path transform="translate(${x} ${y}) scale(${size})" d="M0 -1 Q.045 -.06 1 0Q.045 .06 0 1Q-.045 .06 -1 0Q-.045 -.06 0 -1" stroke="none" fill="#fff"/>`;

function materials(accent) {
  return `<defs>
    <radialGradient id="lens" fx=".3" fy=".2" r=".75">
      <stop stop-color="#fff"/><stop offset=".16" stop-color="${accent}"/>
      <stop offset=".55" stop-color="${accent}" stop-opacity=".32"/><stop offset=".86" stop-color="#171024"/><stop offset="1" stop-color="${accent}"/>
    </radialGradient>
    <linearGradient id="foil" x2="1" y2=".32">
      <stop stop-color="${accent}" stop-opacity=".16"/><stop offset=".16" stop-color="${accent}" stop-opacity=".72"/>
      <stop offset=".22" stop-color="#fff" stop-opacity=".85"/><stop offset=".36" stop-color="${accent}" stop-opacity=".38"/>
      <stop offset=".65" stop-color="#130f1b" stop-opacity=".7"/><stop offset=".89" stop-color="${accent}" stop-opacity=".56"/>
      <stop offset="1" stop-color="${accent}" stop-opacity=".14"/>
    </linearGradient>
    <linearGradient id="ray" x1="0" y1="1" x2="0" y2="0">
      <stop stop-color="${accent}" stop-opacity=".8"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </linearGradient>
    <pattern id="mesh" width="4" height="4" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r=".85" fill="${accent}" stroke="none"/>
    </pattern>
    <radialGradient id="pool"><stop stop-color="${accent}" stop-opacity=".66"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
  </defs>`;
}

function atom() {
  const orbits = [-17, 43, 103];
  return `<g transform="rotate(14)">
    ${orbits.map(a => `<ellipse rx="141" ry="46" transform="rotate(${a})" stroke-dasharray="2 4" opacity=".8"/>`).join('')}
    <circle r="67" fill="#211425"/><circle r="67" fill="url(#lens)"/>
    <g stroke-width=".85" opacity=".87" transform="rotate(-41)">
      ${series(9, i => `<ellipse rx="${(67 * Math.sin(i * 10 * rad)).toFixed(2)}" ry="67"/>`)}
      ${series(17, i => {
        const a = (i - 8) * 10 * rad;
        return `<ellipse cy="${(65 * Math.sin(a)).toFixed(1)}" rx="${(67 * Math.cos(a)).toFixed(1)}" ry="${(8 * Math.cos(a)).toFixed(1)}"/>`;
      })}
    </g>
    <circle r="67" fill="url(#mesh)" opacity=".46"/>
    ${orbits.map((a, i) => `<g transform="rotate(${a})">
      <path d="M-141 0A141 46 0 0 0 141 0" stroke="#fff" stroke-width="1.45"/>
      <path d="M-137 1A137 42 0 0 0 137 1" stroke-width=".6"/>
      <g transform="translate(${[-121,105,-113][i]} ${[24,31,-28][i]})"><circle r="19" fill="url(#pool)" stroke="none"/><circle r="${[9,7,6][i]}" fill="url(#lens)"/></g>
    </g>`).join('')}
    ${sparkle(53,-39,18)}${sparkle(-44,51,11)}
  </g>`;
}

function trophy() {
  return `<g transform="translate(0 4)">
    ${mirror(`<path d="M65 -76H111C112 -21 87 0 51 7L58 -6C81 -13 98 -37 97 -64H64Z" fill="url(#foil)" stroke-width="2"/>
      <path d="M65 -71H104Q102 -14 56 0"/><circle cx="105" cy="-70" r="4" fill="currentColor"/>`)}
    <path d="M-52 76H52L63 104Q0 121 -63 104Z" fill="url(#foil)"/>
    <ellipse cy="76" rx="52" ry="9" fill="#251e33"/>
    <path d="M-16 17H16Q3 61 41 74Q0 86 -41 74Q-3 61 -16 17Z" fill="url(#foil)"/>
    <ellipse cy="36" rx="16" ry="6" fill="url(#lens)"/>
    <path d="M-72 -93Q-70 16 0 27Q70 16 72 -93Z" fill="url(#foil)" stroke-width="2"/>
    ${series(15,i=>`<path d="M${(i-7)*10} -93Q${(i-7)*9.6} 8 0 27" opacity=".48" stroke-width=".85"/>`)}
    ${series(12,i=>`<ellipse cy="${-86 + 9*i}" rx="${(71*Math.sqrt(1-((i+1)/13)**2)).toFixed(1)}" ry="10" opacity=".52" stroke-width=".85"/>`)}
    <ellipse cy="-93" rx="74" ry="14" fill="#1b1928" stroke-width="3"/>
    <ellipse cy="-91" rx="68" ry="10" fill="url(#mesh)"/>
    <path transform="translate(0 -31) scale(.54)" d="${star}" fill="url(#foil)" stroke="#fff" stroke-width="3"/>
    ${sparkle(-64,-86,18)}${sparkle(47,85,14)}
  </g>`;
}

function crystal() {
  const cuts = 'M-111 -39L-62 -101H62L111 -39L0 99Z';
  return `<g transform="rotate(-9)">
    <path d="${cuts}" fill="url(#foil)" stroke-width="2"/>
    <path d="${cuts}" fill="url(#mesh)" opacity=".65"/>
    <path d="M-111 -39L-61 -46L0 -30L61 -46L111 -39L0 -63ZM0 -30V99M0 -101L-61 -46L-62 -101L0 -63L62 -101L61 -46Z" stroke-width="1.6"/>
    ${mirror(`<path d="M0 99L61 -46L0 -63L30 25L111 -39L62 -101L61 -46L30 25Z" fill="url(#ray)" opacity=".62"/>
      <path d="M0 99L61 -46M30 25L0 -30L62 -101M0 -101L111 -39L0 -30" stroke="#fff"/>
      ${series(13,i=>`<path d="M0 99L${8*i} ${-30-i}" opacity=".42" stroke-width=".7"/>`)}`)}
    <ellipse rx="157" ry="39" transform="rotate(-13)" stroke-dasharray="3 6"/>
    <g transform="rotate(-13)"><path d="M-157 0A157 39 0 0 0 157 0"/><circle cx="-134" cy="20" r="7" fill="url(#lens)"/></g>
    ${sparkle(60,-101,20)}${sparkle(-62,-46,17)}${sparkle(0,96,10)}
  </g>`;
}

function flag() {
  const wave = (x, y) => {
    const u = x/12;
    return `${Math.round(176*u - 83 + y*.6)},${Math.round(-96 + 11.8*y - 17*Math.sin(u*6.28) - 9*u)}`;
  };
  return `<g transform="rotate(9)">
    <path d="M-88 -108H-81V115H-88Z" fill="url(#foil)"/><circle cx="-84" cy="-110" r="8" fill="url(#lens)"/>
    ${series(8, y=>series(12, x=>`<path d="M${wave(x,y)}L${wave(x+1,y)}L${wave(x+1,y+1)}L${wave(x,y+1)}Z" stroke-width=".8" fill="${(x+y)%2?'url(#mesh)':'currentColor'}" fill-opacity="${(x+y)%2?.55:.85}"/>`))}
    <path d="M-83 -96Q-49 -134 5 -100T93 -105M-79 -1Q-45 -39 9 -5T97 -10" stroke="#fff" stroke-width="1.6"/>
    ${sparkle(-82,-109,18)}${sparkle(70,-7,13)}
    ${series(6,i=>`<path d="M${16*i-41} ${26+i*9}h${66-i*6}" stroke-dasharray="13 4 1 6" opacity=".65"/>`)}
  </g>`;
}

const star = 'M'+Array.from({length:10},(_,i)=>point(i%2?23:49,i*36-90)).join('L')+'Z';
function medal() {
  return `<g transform="translate(0 -20)">
    ${mirror(`<path d="M14 48H59L88 128L54 117L32 144Z" fill="url(#foil)"/><path d="M25 59L42 125L55 109L77 117L53 52" fill="url(#mesh)"/>
      <path d="M95 63Q152 -8 89 -74" stroke-width="2"/>
      ${series(9,i=>`<path transform="rotate(${27-i*8} 10 0)" d="M122 6Q133 -1 134 -15Q122 -11 122 6Q110 -13 111 -18Q121 -14 122 6" fill="url(#ray)"/>`)}`)}
    <circle r="82" fill="#181421" stroke-width="2"/>
    <circle r="79" fill="url(#foil)"/><circle r="73" stroke-width="8" stroke-dasharray="1 3"/>
    <circle r="65" stroke="#fff"/><circle r="60" fill="url(#mesh)"/>
    <path d="${star}" fill="url(#foil)" stroke="white" stroke-width="2"/>
    ${series(5,i=>`<path transform="rotate(${72*i})" d="M0 0L0 -48L14 -18Z" fill="currentColor" fill-opacity=".6"/>`)}
    ${sparkle(64,-48,22)}${sparkle(-62,47,16)}
  </g>`;
}

function book() {
  return `<g transform="translate(0 16)">
    ${mirror(`<path d="M0 70L140 31L116 -57L3 -31Z" fill="url(#foil)" stroke-width="2"/>
      ${series(6,i=>`<path transform="translate(0 ${i*3})" d="M0 51Q55 4 130 12L106 -76Q43 -81 0 -33Z" fill="#1d1624"/>`)}
      <path d="M0 51Q55 4 130 12L106 -76Q43 -81 0 -33Z" fill="url(#foil)" stroke="#fff" stroke-width="1.8"/>
      ${series(9,i=>`<path transform="translate(${i*1.5} ${8*i})" d="M11 -29Q54 -69 ${i===8?73:99} ${i===8?-62:-65}" opacity=".92"/>`)}
      <path d="M0 49Q32 -4 89 -15L77 -99Q16 -80 0 -33Z" fill="url(#ray)" opacity=".6"/>`)}
    <path d="M0 -32V67M-13 69Q0 81 13 69" stroke-width="3"/>
    ${sparkle(0,-98,28)}${sparkle(-38,-82,10)}${sparkle(48,-112,13)}${sparkle(-115,11,12)}
  </g>`;
}

const models = {research:atom, ctf:trophy, rubiyalab:crystal, 'team-o3o':flag, honors:medal, education:book};

export function hologram(card) {
  return `<svg class="hologram" viewBox="-225 -165 450 350" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true">
    ${materials(card.color)}
    <ellipse rx="220" ry="166" fill="url(#pool)" opacity=".24" stroke="none"/>
    <g stroke="none" fill="currentColor">
      ${series(145, i=>`<rect x="${(i*53 % 380)-190}" y="${(i*i*31 % 293)-146}" width="${i%4?1:2}" height="${i%4?1:2}" opacity=".${i%8+1}"/>`)}
    </g>
    <g transform="translate(0 139)">
      <ellipse rx="160" ry="30" fill="url(#pool)" stroke="none" opacity=".65"/>
      <ellipse rx="145" ry="23" stroke-dasharray="2 5" opacity=".6"/>
      <ellipse rx="119" ry="17" opacity=".76"/>
      <ellipse rx="111" ry="14" stroke-width="3" stroke-dasharray="111 24 4 19" opacity=".55"/>
      <ellipse rx="89" ry="9" fill="url(#pool)" opacity=".85"/>
      <path d="M-88 0L-138 -177H138L88 0Z" fill="url(#ray)" opacity=".14" stroke="none"/>
      ${series(25,i=>`<path d="M${7*i-84} 0L${(9*i-108)} -${40+i*41%123}" stroke="url(#ray)" opacity=".4"/>`)}
    </g>
    <g class="holo-object">${models[card.id]()}</g>
    <g class="holo-flare">${sparkle(-152,-54,8)}${sparkle(136,46,10)}${sparkle(109,-115,6)}${sparkle(-119,81,5)}</g>
  </svg>`;
}

// Two different line studies for the poster jackets.
export function posterPrint(index) {
  const paths = series(29, i => {
    const path = [];
    for (let j = 0; j <= 66; j++) {
      const x = j * 5 - 22, t = j / 66;
      const y = index % 2
        ? 72 + (i - 14) * 4.3 * Math.cos(6*t) + 47*Math.sin(7*t+i/17)
        : 28 + i*4.6 + 41*Math.sin(8*t+i/18) - 44*Math.exp(-((j-33)**2)/100);
      path.push(x+','+Math.round(y*10)/10);
    }
    return `<path d="M${path.join('L')}" opacity=".${Math.floor(3+4*Math.sin(i/9))}"/>`;
  });
  return `<svg class="poster-print" viewBox="0 0 270 136" fill="none" stroke="currentColor" stroke-width=".9" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>`;
}
