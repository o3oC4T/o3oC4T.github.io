import { profile, icons, cards, research, ctfActivities, resumeHighlights, education } from './content.js?v=20261124-content';
import { theme } from './theme.js';
import { createCaptionScramble } from './caption-scramble.js?v=20260921-hover';
import { renderDetailPage, updateDetailProgress } from './detail-pages.js?v=20261124-content';
import { mountTitleArt } from './title-art-effects.js?v=20260930-ascii';
import { createTouchCursor } from './touch-cursor.js?v=20260930-cursor36';
import { createArchiveLoader } from './loader.js?v=20260930-loader';
import { createCursorTrail } from './cursor-trail.js?v=20260930-trail';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const number = n => String(n + 1).padStart(2, '0');
const extraIcons = {
  mail: ['M3 5H21V19H3Z', 'M3 5L12 12L21 5'],
  person: ['M12 3A4 4 0 1 0 12 11A4 4 0 1 0 12 3Z', 'M4 22V20A8 8 0 0 1 20 20V22'],
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(icons[name] || extraIcons[name]).map(path => `<path d="${path}"/>`).join('')}</svg>`;
const tagList = tags => `<div class="tag-list">${tags.map(tag => `<span>${escape(tag)}</span>`).join('')}</div>`;
const page = $('.archive-page');
const box = $('.project-box');
const dialog = $('#portfolio-dialog');
const about = $('#about-scene');
const pickerRail = $('.mobile-picker-rail');
const mobile = matchMedia('(max-width: 760px)');
const loader = createArchiveLoader($('.portfolio-loader'));
const captionScramble = createCaptionScramble($('.box-caption'));
captionScramble.set('', '', { animate: false });
let selectCard, disposeScene, disposeDetailArt, opener, dialogKind;
let sceneFailed = false, finishedLoading = false, pickerIndex = 0;
let pickerScrollTarget = null;

const state = {
  cards, about: false, contact: false, paused: false, hovered: null,
  canStart: false, projectIndex: 0, mobileSelected: mobile.matches ? 0 : null,
  onOpen: openCard,
  onHover(index) {
    state.hovered = index;
    const card = cards[index];
    $('.box-caption').hidden = !card;
    captionScramble.set(card ? number(index) : '', card ? card.label : '', { animate: Boolean(card) });
    $('.box-caption').classList.toggle('is-hive', card?.accent === 'rainbow');
    const accent = card?.accent === 'rainbow' ? `var(--hive-caption-accent, ${theme.accent})` : card?.color || theme.muted;
    $('.box-caption').style.color = accent;
    $('.box-caption').style.setProperty('--caption-accent', accent);
    document.documentElement.style.setProperty('--portfolio-native-cursor', `url(/assets/cursor-${card?.accent || 'white'}.svg?v=20260930-cursor36) 18 18, auto`);
    touchCursor.sync();
    cursorTrail.sync();
  },
  onHoverSound() {},
  onAboutSettled(visible) {
    about.setAttribute('aria-hidden', String(!visible));
    about.inert = !visible;
  },
  onReady: finishLoading,
};

function cursorAccent(target) {
  if (dialog.open) return dialogKind === 'card' ? cards[state.projectIndex].accent : 'white';
  if (mobile.matches) return target?.closest('.mobile-project-picker, .project-box > canvas') ? cards[pickerIndex].accent : 'white';
  return cards[state.hovered]?.accent || 'white';
}
const touchCursor = createTouchCursor(cursorAccent);
const cursorTrail = createCursorTrail(cursorAccent);

function finishLoading() {
  if (finishedLoading || sceneFailed) return;
  finishedLoading = true;
  loader.complete(revealArchive);
}

function revealArchive() {
  state.canStart = true;
  page.inert = false;
  page.dataset.homeIdle = 'true';
}

function showSceneError() {
  if (sceneFailed) return;
  sceneFailed = true;
  selectCard = undefined;
  disposeScene?.();
  box.querySelector('canvas')?.remove();
  setAbout(false);
  state.onHover(null);
  page.dataset.sceneError = 'true';
  $('.scene-error').hidden = false;
  finishedLoading = true;
  loader.dismiss();
  revealArchive();
}

function recordList(records) {
  return `<ol class="record-list">${records.map((record, i) => `<li${record.featured ? ' class="featured-record"' : ''}><span class="record-number">${number(i)}</span><div><h3>${escape(record.name)}</h3>${record.note ? `<p>${escape(record.note)}</p>` : ''}</div><strong>${escape(record.result)}</strong></li>`).join('')}</ol>`;
}

function educationList() {
  return `<ol class="education-list">${education.map(item => `<li${item.current ? ' class="current-education"' : ''}><span class="education-period">${escape(item.period)}</span><div><h3>${escape(item.school)}${item.current ? '<span class="current-label">CURRENT</span>' : ''}</h3><p>${escape(item.course)}</p></div></li>`).join('')}</ol>`;
}

function openDialog(kind, trigger) {
  cursorTrail.hide();
  disposeDetailArt?.();
  disposeDetailArt = undefined;
  captionScramble.finish();
  if (!dialog.open) opener = trigger || document.activeElement;
  dialogKind = kind;
  state.paused = true;
  page.dataset.homeIdle = 'false';
  dialog.className = kind === 'card' ? 'archive-detail terminal-detail' : `info-dialog ${kind}-dialog`;
  dialog.dataset.slot = 'dialog-content';
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('[data-action="close"]')?.focus({ preventScroll: true });
  if (kind === 'card') {
    disposeDetailArt = mountTitleArt(dialog.querySelector('.terminal-art-button'));
    requestAnimationFrame(() => updateDetailProgress(dialog));
  }
  touchCursor.sync();
}

let detailScrollFrame;
dialog.addEventListener('scroll', () => {
  if (dialogKind !== 'card') return;
  cancelAnimationFrame(detailScrollFrame);
  detailScrollFrame = requestAnimationFrame(() => updateDetailProgress(dialog));
}, { passive: true });

function closeDialog() { if (dialog.open) dialog.close(); }
dialog.addEventListener('close', () => {
  cursorTrail.hide();
  touchCursor.hide();
  disposeDetailArt?.();
  disposeDetailArt = undefined;
  dialogKind = null;
  // Let the renderer observe the covered/paused card even after a very fast close.
  // It schedules its next frame before onOpen, so this releases it afterwards.
  requestAnimationFrame(() => {
    if (dialog.open) return;
    state.paused = false;
    page.dataset.homeIdle = 'true';
  });
  if (opener?.isConnected) opener.focus({ preventScroll: true });
});

function topbar(label) {
  return `<div class="detail-topbar"><span>${label}</span><button class="detail-close" data-action="close" aria-label="Close ${dialogKind === 'card' ? 'project' : 'dialog'}"><span>Close</span><span aria-hidden="true">✕</span></button></div>`;
}

function openCard(index, trigger) {
  const card = cards[index];
  if (!card) return;
  state.projectIndex = index;
  dialogKind = 'card';
  dialog.dataset.project = card.id;
  dialog.style.setProperty('--detail-accent', card.color);
  dialog.style.setProperty('--detail-edge', `${card.color}28`);
  dialog.innerHTML = renderDetailPage(index);
  openDialog('card', trigger);
}

function aboutContent() {
  return `<div class="about-eyebrow">ABOUT / YEONG CHOI</div><h2>최영<span class="about-english">Yeong Choi</span></h2><div class="yc-portrait"><img src="/assets/profile-cat.jpg" width="400" height="400" alt="최영의 고양이 프로필 사진" decoding="async"><small>FORENSICS · AI · CTF</small></div><p>고려대학교 인공지능사이버보안학과에 재학 중인 최영입니다. 디지털 포렌식과 사고 대응, AI를 중심으로 공부하고 연구합니다.</p><p>RubiyaLAB의 CTF 팀원이며, 학술팀 Team o3o와 대학 해킹 동아리 연합 KHCA의 리더로 활동하고 있습니다.</p>${tagList(['Korea Univ AICS', 'RubiyaLAB', 'Team o3o', 'KHCA'])}<div class="about-links"><a href="mailto:${profile.email}">Email ↗</a><a href="${profile.github}" target="_blank" rel="noopener noreferrer">GitHub ↗</a><a href="${profile.instagram}" target="_blank" rel="noopener noreferrer">Instagram ↗</a></div>`;
}

function setAbout(visible) {
  if (visible) captionScramble.finish();
  state.about = visible;
  $$('.box-keyboard button').forEach(button => { button.disabled = visible; });
  $('.yc-logo').setAttribute('aria-expanded', String(visible));
  if (!visible) { about.setAttribute('aria-hidden', 'true'); about.inert = true; }
}

function openAbout(trigger) {
  if (mobile.matches || sceneFailed) {
    dialogKind = 'about';
    dialog.innerHTML = `${topbar('ABOUT')}<div class="info-body"><h1 class="sr-only" id="dialog-title">About Yeong Choi</h1>${aboutContent()}</div>`;
    openDialog('about', trigger);
  } else setAbout(!state.about);
}

function openResume(trigger) {
  dialogKind = 'resume';
  dialog.innerHTML = `${topbar('YEONG CHOI / RÉSUMÉ')}<article class="info-body resume-sheet"><header class="resume-heading"><div><p class="section-eyebrow">DFIR · AI · CTF</p><h1 id="dialog-title">Yeong Choi<span>최영</span></h1><p>고려대학교 인공지능사이버보안학과</p></div><button class="outline-button print-button" data-action="print">인쇄 / PDF 저장 ↗</button></header><div class="resume-contact"><a href="mailto:${profile.email}">${profile.email}</a><a href="mailto:${profile.universityEmail}">${profile.universityEmail}</a><a href="${profile.github}" target="_blank" rel="noopener noreferrer">github.com/o3oC4T ↗</a></div><section><h2>Research</h2>${research.map(paper => `<div class="resume-paper"><h3>${escape(paper.title)}</h3><p>${paper.venue} · Poster No. ${paper.number}</p><strong>${paper.role}</strong></div>`).join('')}</section><section><h2>Selected achievements</h2>${recordList(resumeHighlights)}</section><section><h2>Teams & activities</h2><div class="resume-roles"><div><h3>RubiyaLAB</h3><p>CTF Member</p></div><div><h3>Team o3o</h3><p>Academic Team · Leader</p></div>${ctfActivities.map(activity => `<div><h3>${escape(activity.name)}</h3><p>${escape(activity.role)}${activity.note ? `<br>${escape(activity.note)}` : ''}</p></div>`).join('')}<div><h3>모두의 창업</h3><p>1기</p></div></div></section><section><h2>Education</h2>${educationList()}</section><footer class="resume-note">전체 대회 기록은 CTF · RubiyaLAB · Team o3o · Honors 카드에서 확인할 수 있습니다.</footer></article>`;
  openDialog('resume', trigger);
}

function openContact(trigger) {
  dialogKind = 'contact';
  dialog.innerHTML = `${topbar('GET IN TOUCH')}<div class="info-body"><p class="section-eyebrow">CONTACT / YEONG CHOI</p><h1 id="dialog-title">Let’s talk.</h1><p class="contact-intro">연구와 협업에 관한 이야기를 기다립니다.</p><a class="contact-email" href="mailto:${profile.email}">이메일 보내기 <span>↗</span></a>${[profile.email, profile.universityEmail].map((email, index) => `<div class="email-row"><div><span>${index ? 'UNIVERSITY' : 'PRIMARY'}</span><a href="mailto:${email}">${email}</a></div><button data-copy="${email}" aria-label="Copy ${email}">복사</button></div>`).join('')}<div class="contact-socials"><a href="${profile.instagram}" target="_blank" rel="noopener noreferrer">Instagram <span>@ilh_sh ↗</span></a><div class="discord-row"><span>Discord</span><button data-copy="${profile.discord}" aria-label="Copy Discord ID ${profile.discord}">${profile.discord} <span>복사</span></button></div><a href="${profile.github}" target="_blank" rel="noopener noreferrer">GitHub <span>o3oC4T ↗</span></a></div><p class="copy-feedback" role="status" aria-live="polite"></p></div>`;
  openDialog('contact', trigger);
}

function updatePicker(index, scroll = true) {
  pickerIndex = Math.max(0, Math.min(cards.length - 1, index));
  state.mobileSelected = mobile.matches ? pickerIndex : null;
  $('.picker-count').textContent = `${number(pickerIndex)} / 06`;
  $$('.mobile-picker-dots button').forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === pickerIndex));
    button.dataset.active = String(i === pickerIndex);
  });
  if (scroll && pickerRail.clientWidth) {
    // Keep the requested card selected while smooth scrolling passes other cards.
    pickerScrollTarget = pickerIndex;
    pickerRail.scrollTo({ left: pickerRail.clientWidth * pickerIndex, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  touchCursor.sync();
  cursorTrail.sync();
}

function updateViewport() {
  page.dataset.mobile = String(mobile.matches);
  state.mobileSelected = mobile.matches ? pickerIndex : null;
  $$('.box-keyboard button').forEach(button => { button.tabIndex = mobile.matches ? -1 : 0; });
  if (mobile.matches) setAbout(false);
}

$$('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });
$('.box-keyboard').innerHTML = cards.map((card, i) => `<button type="button" data-select="${i}" aria-label="Open ${card.label}"></button>`).join('');
$$('.box-keyboard button').forEach((button, index) => {
  button.addEventListener('focus', () => state.onHover(index));
  button.addEventListener('blur', () => { if (!dialog.open) state.onHover(null); });
});
$('.mobile-picker-rail').innerHTML = cards.map((card, i) => `<article class="mobile-picker-slide" style="--picker-accent:${card.color}"><p class="mobile-picker-number">${number(i)} / ${card.eyebrow}</p><h2>${icon(card.symbol)}${card.label}</h2><button data-select="${i}" aria-label="View ${card.label}">View ${card.label}<span>↗</span></button></article>`).join('');
$('.mobile-picker-dots').innerHTML = cards.map((card, i) => `<button data-picker="${i}" aria-label="Select ${card.label}" aria-pressed="${i === 0}"><span></span></button>`).join('');
about.innerHTML = `<button class="about-close" data-action="close-about" aria-label="Close about">✕</button>${aboutContent()}`;
let scrollFrame;
function syncPickerScroll() {
  if (!mobile.matches || !pickerRail.clientWidth) return;
  if (pickerScrollTarget !== null) {
    if (Math.abs(pickerRail.scrollLeft - pickerRail.clientWidth * pickerScrollTarget) <= 1) pickerScrollTarget = null;
    return;
  }
  const index = Math.round(pickerRail.scrollLeft / pickerRail.clientWidth);
  if (index !== pickerIndex) updatePicker(index, false);
}
pickerRail.addEventListener('scroll', () => {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = requestAnimationFrame(syncPickerScroll);
}, { passive: true });
pickerRail.addEventListener('scrollend', syncPickerScroll);
// Direct gestures take control back from a button-triggered scroll.
const releasePickerTarget = () => { pickerScrollTarget = null; };
pickerRail.addEventListener('pointerdown', releasePickerTarget, { passive: true });
pickerRail.addEventListener('touchstart', releasePickerTarget, { passive: true });
pickerRail.addEventListener('wheel', releasePickerTarget, { passive: true });
pickerRail.addEventListener('keydown', event => {
  if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', ' '].includes(event.key)) releasePickerTarget();
});
let pickerWidth = pickerRail.clientWidth;
new ResizeObserver(() => {
  const width = pickerRail.clientWidth;
  if (width === pickerWidth) return;
  pickerWidth = width;
  if (!width) return;
  pickerScrollTarget = pickerIndex;
  pickerRail.scrollTo({ left: width * pickerIndex, behavior: 'instant' });
}).observe(pickerRail);
mobile.addEventListener('change', updateViewport);
updateViewport();
updatePicker(0, false);

document.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.select !== undefined) { selectCard?.(Number(button.dataset.select), button); return; }
  if (button.dataset.open !== undefined) return openCard(Number(button.dataset.open), button);
  if (button.dataset.picker !== undefined) return updatePicker(Number(button.dataset.picker));
  if (button.dataset.copy) {
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      $('.copy-feedback').textContent = '클립보드에 복사했습니다.';
    } catch { $('.copy-feedback').textContent = '텍스트를 길게 누르거나 선택해 복사해 주세요.'; }
    return;
  }
  switch (button.dataset.action) {
    case 'about': openAbout(button); break;
    case 'close-about': setAbout(false); $('.yc-logo').focus(); break;
    case 'work': setAbout(false); break;
    case 'resume': openResume(button); break;
    case 'contact': openContact(button); break;
    case 'close': closeDialog(); break;
    case 'print': window.print(); break;
    case 'previous-card': updatePicker((pickerIndex + 5) % 6); break;
    case 'next-card': updatePicker((pickerIndex + 1) % 6); break;
    case 'reload': location.reload(); break;
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && state.about && !dialog.open) { setAbout(false); $('.yc-logo').focus(); }
});

// Retain the public reference renderer's geometry and motions, with personal identity/icons.
async function initializeScene() {
  try {
    loader.mark('interface');
    const track = (promise, stage) => promise.then(value => { loader.mark(stage); return value; });
    const [{ createProjectBox }, { createProjectTexturePixels }] = await Promise.all([
      track(import('./assets/archive-scene.js?v=20260921-pastel'), 'renderer'),
      track(import('./assets/textures.js'), 'textures'),
      track(document.fonts.ready, 'fonts'),
    ]);
    const image = new Image();
    image.src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path fill="white" d="M5 2H14L20 8V22H5Z"/></svg>')}`;
    await image.decode();
    loader.mark('icon');
    // Paint milestone updates before the CPU/GPU-heavy synchronous steps.
    const nextPaint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await nextPaint();
    const pixels = createProjectTexturePixels();
    loader.mark('surfaces');
    await nextPaint();
    disposeScene = createProjectBox(box, {
      getState: () => state,
      getButtons: () => $$('.box-keyboard button'),
      onError: showSceneError,
      registerSelect: select => { selectCard = select; },
    }, pixels, image);
    box.querySelector('canvas')?.addEventListener('webglcontextlost', event => {
      event.preventDefault(); showSceneError();
    }, { once: true });
  } catch (error) {
    console.error('Unable to initialize the archive scene:', error);
    showSceneError();
  }
}
initializeScene();
