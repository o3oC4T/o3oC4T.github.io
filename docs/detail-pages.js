import { profile, cards, icons, detailCopy, research, ctf, ctfActivities, rubiya, team, honors, education } from './content.js?v=20261223b';
import { artStyles, renderTitleArt } from './title-art.js?v=chip2';
import { identifiers } from './assets/chip-identity.js';
import { hologram, posterPrint } from './detail-art.js';

const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const pad = n => String(n).padStart(2, '0');
const symbols = {
  ...icons,
  eject: ['M4 15L12 5L20 15Z M4 19H20'],
  person: ['M12 4a4 4 0 1 0 .1 0M4 21v-2a8 5 0 0 1 16 0v2'],
  star: ['M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z'],
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${symbols[name].map(d => `<path d="${d}"/>`).join('')}</svg>`;
}

function chipBar(card, index) {
  const tabs = cards.map((item, i) =>
    `<button type="button" aria-label="${escape(item.label)}" style="--chip:${item.color}" ${i === index ? 'aria-current="page" data-action="detail-top"' : `data-open="${i}"`}>
      <span class="mini-chip">${icon(item.symbol)}</span><span class="chip-name">${escape(item.label)}</span>
    </button>`
  ).join('');
  return `<div class="detail-topbar terminal-topbar">
    <div class="terminal-command" aria-label="Yeong at C4T, open ${escape(card.label)}">
      <span class="terminal-avatar" aria-hidden="true"></span>
      <span class="terminal-host">Yeong@C4T</span><span class="terminal-shell"> ~ % </span><span>./${card.id}</span><span class="terminal-cursor" aria-hidden="true"></span>
    </div>
    <nav class="chip-switch" aria-label="Portfolio chips">${tabs}</nav>
    <button class="detail-close" data-action="close" aria-label="Close project">${icon('eject')} Eject <kbd>esc</kbd></button>
  </div>`;
}

function headingArt(card, index) {
  const style = artStyles[index % artStyles.length];
  const prefix = `title-${card.id}`;
  return `<button type="button" class="terminal-art-button" data-art-title="${escape(card.label)}" data-art-prefix="${prefix}" data-art-style="${style}" data-art-phase="idle" aria-label="Change ${escape(card.label)} ASCII art style"><canvas class="terminal-art-field" aria-hidden="true"></canvas><span class="terminal-art-layer">${renderTitleArt(card.label, style, prefix)}</span></button>`;
}

function hero(card, index) {
  const copy = detailCopy[card.id];
  return `<header class="terminal-hero">
    <h1 id="dialog-title" class="sr-only">${escape(card.label)}</h1>
    <p class="terminal-role"><span>${identifiers[index]}</span>${escape(card.eyebrow)}</p>
    ${headingArt(card, index)}
    <div class="terminal-copy">
      <p class="terminal-lead" lang="en">${escape(copy.subtitle)}</p>
      <p class="terminal-description" lang="en">${escape(copy.description)}</p>
    </div>
    <div class="terminal-illustration" aria-hidden="true">${hologram(card)}</div>
  </header>`;
}

function section(title, content, controls = '') {
  return `<section class="terminal-section">
    <div class="section-head"><h2 class="terminal-section-title">${escape(title)}</h2>${controls}</div>
    ${content}
  </section>`;
}

function posters() {
  const items = research.map((paper, i) => `<article class="terminal-work">
    <header class="poster-cover">
      ${posterPrint(i)}
      <span class="poster-venue">${escape(paper.venue)}</span>
      <div class="poster-id">Poster No. <strong>${escape(paper.number)}</strong></div>
    </header>
    <h3 lang="en">${escape(paper.title)}</h3>
    <p class="terminal-authorship">${icon('person')}${escape(paper.role)}</p>
    <ul class="paper-tags">${paper.tags.map(tag => `<li>${escape(tag)}</li>`).join('')}</ul>
  </article>`).join('');
  return section('Selected work', `<div class="poster-shelf">${items}</div>`, `<span class="section-count">[${pad(research.length)}]</span>`);
}

function workItem(index, title, meta, content) {
  return `<article class="terminal-work">
    <div class="work-label"><span>${pad(index+1)}</span>${escape(meta)}</div>
    <h3>${escape(title)}</h3>${content}
  </article>`;
}

function activities(title, items) {
  return section(title, `<div class="activity-list">${items.join('')}</div>`);
}

function results(records, { podium = false, awards = false } = {}) {
  const selected = records.filter(record => podium ? /\b(1st|2nd|3rd) place\b/.test(record.result) : record.featured);
  const filters = selected.length && selected.length < records.length
    ? `<div class="record-filters" role="group" aria-label="Filter results">
        <button data-results="all" aria-pressed="true">All <span>${records.length}</span></button>
        <button data-results="selected" aria-pressed="false">${podium ? 'Top 3' : 'Highlights'} <span>${selected.length}</span></button>
      </div>` : '';
  const items = records.map((record, i) => {
    const featured = selected.includes(record);
    return `<li class="terminal-history-row${featured ? ' is-featured' : ''}">
      <span class="record-index" aria-hidden="true">${featured ? icon(awards ? 'medal' : podium ? 'trophy' : 'star') : pad(i+1)}</span>
      <div><h3>${escape(record.name)}</h3>${record.note ? `<p class="record-note">${escape(record.note)}</p>` : ''}</div>
      <strong class="terminal-history-key">${escape(record.result)}</strong>
    </li>`;
  });
  return section(awards ? 'Honors & awards' : 'Competition results', `<ol class="terminal-history">${items.join('')}</ol>`, filters);
}

function timeline() {
  const rows = education.map(item => `<li class="terminal-history-row${item.current ? ' is-current' : ''}">
    <span class="terminal-history-key">${escape(item.period)}</span>
    <div><h3>${escape(item.school)}${item.current ? '<span class="terminal-current">Current</span>' : ''}</h3>
    <p class="record-note">${escape(item.course)}</p></div>
  </li>`);
  return section('Education', `<ol class="terminal-history timeline">${rows.join('')}</ol>`);
}

function sectionContents(id) {
  switch (id) {
    case 'research':
      return posters();
    case 'ctf':
      return results(ctf) + activities('organizing & community', ctfActivities.map((activity, i) =>
        workItem(i, activity.name, activity.category, `<p><mark>${escape(activity.role)}</mark></p>
          ${activity.note ? `<p class="record-note">${escape(activity.note)}</p>` : ''}
          ${activity.clubs ? `<p class="record-note">${activity.clubs.map(escape).join(' · ')}</p>` : ''}`)));
    case 'rubiyalab':
      return results(rubiya, { podium: true }) + activities('Team role', [
        workItem(0, profile.ctfTeam, 'CTF TEAM', '<p>CTF Member</p>'),
      ]);
    case 'team-o3o':
      return results(team, { podium: true }) + activities('Team role', [
        workItem(0, 'Team o3o', 'ACADEMIC TEAM', '<p>Academic Team · <mark>Leader</mark></p>'),
      ]);
    case 'honors':
      return results(honors, { awards: true }) + activities('Activities', [
        workItem(0, '모두의 창업 1기', 'ENTREPRENEURSHIP', '<p>창업 프로그램 참여</p>'),
        workItem(1, '제 9회 정보보호영재교육원 경진대회', 'COMPETITION', '<p>대회 참여 기록</p>'),
      ]);
    case 'education':
      return timeline();
    default: throw new Error(`Unknown portfolio section: ${id}`);
  }
}

export function renderDetailPage(index) {
  const card = cards[index];
  if (!card) throw new RangeError('Unknown portfolio card');
  const previous = (index + cards.length - 1) % cards.length;
  const next = (index + 1) % cards.length;
  return `${chipBar(card, index)}
    <div class="detail-body terminal-body">
      ${hero(card, index)}
      ${sectionContents(card.id)}
      <nav class="terminal-navigation" aria-label="Browse sections">
        <button data-open="${previous}" style="--chip:${cards[previous].color}"><span>← Previous</span><strong>${escape(cards[previous].label)}</strong></button>
        <button data-action="close">${icon('eject')}<strong>Archive</strong></button>
        <button data-open="${next}" style="--chip:${cards[next].color}"><span>Next →</span><strong>${escape(cards[next].label)}</strong></button>
      </nav>
    </div>
    <div class="terminal-status" aria-hidden="true">
      <span class="terminal-status-host">[Yeong@C4T]</span><span>${identifiers[index]} / ${escape(card.label)}</span>
      <span class="terminal-status-progress"><span class="terminal-meter">░░░░░░░░</span><span class="terminal-percent">00%</span></span>
    </div>
    <span class="art-speech" lang="en" aria-hidden="true" hidden>Click the ASCII!</span>`;
}

export function filterResults(button) {
  const section = button.closest('.terminal-section');
  for (const option of section.querySelectorAll('[data-results]')) {
    option.setAttribute('aria-pressed', String(option === button));
  }
  for (const row of section.querySelectorAll('.terminal-history-row')) {
    row.hidden = button.dataset.results === 'selected' && !row.classList.contains('is-featured');
  }
}

export function updateDetailProgress(dialog) {
  const meter = dialog.querySelector('.terminal-meter');
  if (!meter) return;
  const distance = dialog.scrollHeight - dialog.clientHeight;
  const progress = distance <= 1 ? 1 : Math.min(1, Math.max(0, dialog.scrollTop / distance));
  const filled = Math.round(progress * 8);
  meter.textContent = '█'.repeat(filled) + '░'.repeat(8 - filled);
  dialog.querySelector('.terminal-percent').textContent = `${pad(Math.round(progress * 100))}%`;
}
