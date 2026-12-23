import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { identifiers } from '../docs/assets/textures.js';
import { dockPose } from '../docs/assets/dock-motion.js';
import { profile, icons, cards, research, ctf, ctfActivities, rubiya, team, honors, resumeHighlights, education } from '../docs/content.js';

test('six approved archive cards have matching icons and neon-pastel accents', () => {
  assert.deepEqual(cards.map(card => card.label), ['Research', 'CTF', 'RubiyaLAB', 'Team o3o', 'Honors', 'Education']);
  assert.deepEqual(cards.map(card => card.accent), ['pink', 'sky', 'lilac', 'peach', 'mint', 'rainbow']);
  assert.equal(new Set(cards.map(card => card.id)).size, 6);
  cards.forEach(card => assert.ok(icons[card.symbol]?.length));
});
test('provided research roles, record counts and dates are retained', () => {
  assert.deepEqual(research.map(p => [p.number, p.role]), [['202', 'Co-First Author'], ['200', 'Co-Second Author']]);
  assert.equal(ctf.length, 11);
  assert.deepEqual(ctf.find(record => record.name.includes('D-CTF')), { name: 'DefCamp Capture the Flag (D-CTF) Quals', result: '참가' });
  assert.equal(rubiya.length, 12);
  assert.equal(team.length, 10);
  assert.equal(honors.length, 14);
  assert.equal(education.length, 9);
  assert.equal(education[0].period, '2026 — 현재');
  assert.equal(rubiya.find(r => r.name === 'LilacCTF 2026').result, '21st place');
  assert.equal(ctf.filter(r => r.name === 'DEFCON 34').length, 1);
});
test('personal contact information is exact; no assumed LinkedIn', () => {
  assert.equal(profile.email, 'ilhsh4874@gmail.com');
  assert.equal(profile.universityEmail, 'ilhsh4874@korea.ac.kr');
  assert.equal(profile.instagram, 'https://www.instagram.com/ilh_sh/');
  assert.equal(profile.discord, 'you_me._.');
  assert.equal(profile.linkedin, undefined);
});
test('Honors highlights the shared competitions, K-CTF, KDFS and the Chungcheong biohealth awards', () => {
  const shared = ['울산모의해킹대회', 'ACDC 2026', 'HackTheon Sejong 2026'];
  assert.deepEqual(honors.filter(award => ctf.some(event => event.name === award.name)).map(award => award.name), shared);
  for (const name of shared) {
    const event = ctf.find(item => item.name === name);
    assert.deepEqual(honors.find(item => item.name === name), { ...event, featured: true });
  }
  assert.deepEqual(honors.find(award => award.name === 'K-CTF'), {
    name: 'K-CTF', result: '인공지능 사이버보안학과장상', featured: true,
  });
  for (const name of ['KDFS 2026', '충청권 바이오헬스 경진대회']) {
    assert.equal(honors.find(award => award.name === name)?.featured, true, name);
  }
  for (const list of [ctf, honors, team, resumeHighlights]) {
    assert.equal(new Set(list.map(item => item.name)).size, list.length);
  }
});
test('Notion updates preserve final results, teams and award-granting organizations', () => {
  const records = [...ctf, ...team, ...honors];
  const expected = [
    ['울산모의해킹대회', 'Final 대상', 'IR 부문 Finalist · 과학기술정보통신부 장관 및 부총리상'],
    ['HITCON 2026 CTF', '4th place', 'KHCA'],
    ['ACDC 2026', '준우승', '일반부 결선 · KISIA 원장상'],
    ['Digital Forensic Challenge (DFC) 2026', '학생부문 우승', '한국정보보호협회장상'],
    ['KDFS 2026', '장려상', '한국디지털포렌식협회장상'],
    ['충청권 바이오헬스 경진대회', '우수상', '한국보건산업진흥원장상'],
    ['upstage hackathon', '우수상', undefined],
    ['kBxAc CTF', 'Winner · 1st place', undefined],
    ['INIT CTF', '3rd place', undefined],
    ['WolvCTF 2026', '2nd place', undefined],
    ['Crate-CTF 2026', '2nd place', undefined],
    ['Black Hat MEA 2026', '3rd place', 'team Naver cloud'],
    ['ASIS CTF Quals 2026', '3rd place', 'team 세상에이란일이'],
    ['HackTheon Sejong 2026', '우수상', 'Finalist · 한국과학기술정보연구원장상'],
  ];
  for (const [name, result, note] of expected) {
    const matches = records.filter(record => record.name === name);
    assert.ok(matches.length > 0, name);
    for (const match of matches) assert.deepEqual([match.result, match.note], [result, note], name);
  }
  assert.ok(cards.find(card => card.id === 'team-o3o').meta.includes(`${team.length} Results`));
});
test('organizing and union roles remain distinct and résumé highlights reference named records', () => {
  assert.deepEqual(ctfActivities.map(activity => [activity.name, activity.role]), [
    ['POKA 2026', 'CTF Organizing'], ['Korea Hacking Club alliance (KHCA)', 'Leader'],
  ]);
  assert.equal(ctfActivities[0].note, '포스텍·카이스트 학생대제전');
  assert.deepEqual(ctfActivities[1].clubs, ['o3o', 'ASC', 'SecurityFirst', 'SINE', 'SWUFORCE', 'Hacklipse', 'HASH', 'HacKHU', 'Whois(CheongA)', 'SecurityFACT', 'Grape', 'Security Factorial', 'SSG', 'HackerLogin', 'KUality', 'SSH', 'BLACKCAT']);
  assert.equal(resumeHighlights.length, 11);
  assert.equal(new Set(resumeHighlights).size, 11);
  for (const record of resumeHighlights) assert.ok([...ctf, ...team, ...honors].includes(record));
  for (const name of ['울산모의해킹대회', 'Digital Forensic Challenge (DFC) 2026', 'ACDC 2026', 'HITCON 2026 CTF', 'KDFS 2026', 'DEFCON 34', 'MntcrlCTF 2026']) {
    assert.ok(resumeHighlights.some(record => record.name === name), name);
  }
});
test('each reader address is paired with the intended portfolio section', () => {
  assert.deepEqual(Object.fromEntries(cards.map((card,i)=>[card.id,identifiers[i]])), {
    research:'RES-01',ctf:'CTF-02',rubiyalab:'RUB-03','team-o3o':'O3O-04',honors:'HNR-05',education:'EDU-06',
  });
});
test('the chip clears its neighbors, aligns over the port and finishes reading before entering', () => {
  const poses = Array.from({length:101},(_,i)=>dockPose(i/100));
  for (const pose of poses) {
    if (pose.side > 0) assert.ok(pose.forward > .6);
    if (pose.insert > 0) assert.equal(pose.side,1);
    if (pose.step > 0) assert.equal(pose.insert,1);
  }
  assert.equal(poses[0].lift,0);
  assert.equal(poses.at(-1).step,8);
  assert.equal(poses.at(-1).enter,1);
});
test('idle helper text and footer links are absent; hover caption remains', async () => {
  const html = await readFile(new URL('../docs/index.html', import.meta.url), 'utf8');
  const app = await readFile(new URL('../docs/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(html + app, /Select a card to explore|View all 6 cards|class="minimal-footer"/);
  assert.match(html, /class="box-caption"[^>]*hidden/);
  assert.match(app, /createCaptionScramble/);
});
test('text-view mode is removed; scene failures only show an error and reload', async () => {
  const files = await Promise.all(['index.html', 'app.js', 'styles.css'].map(file => readFile(new URL(`../docs/${file}`, import.meta.url), 'utf8')));
  for (const source of files) assert.doesNotMatch(source, /텍스트로 보기|data-action="text-view"|showFallback|scene-fallback|fallback-cards|data-fallback|cardLinks/);
  assert.match(files[0], /class="scene-error" role="alert" hidden/);
  assert.match(files[0], /data-action="reload"/);
  assert.doesNotMatch(files[0].match(/<div class="portfolio-loader"[^]*?<\/div>/)[0], /<button/);
  assert.match(files[1], /onError: showSceneError/);
  assert.match(files[1], /case 'reload': location.reload\(\)/);
});
test('public application no longer contains reference identity, media or music', async () => {
  for (const path of ['index.html', 'app.js', 'content.js']) {
    const text = await readFile(new URL(`../docs/${path}`, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /Mridul|Narnaulia|soundcloud|district-by|lakme|linkedin/i);
  }
});
test('share preview and browser title use the requested portfolio wording', async () => {
  const html = await readFile(new URL('../docs/index.html', import.meta.url), 'utf8');
  const head = html.split('</head>')[0];
  assert.match(head, /<title>About Yeong Choi\.<\/title>/);
  assert.match(head, /<meta property="og:title" content="About Yeong Choi\."\s*\/?\s*>/);
  assert.match(head, /<meta property="og:description" content="C4T's portfolio"\s*\/?\s*>/);
  assert.match(head, /<meta name="description" content="C4T's portfolio"\s*\/?\s*>/);
  assert.doesNotMatch(head, /Research & CTF|최영의 연구, CTF, 팀 활동과 배움의 기록/);
});
