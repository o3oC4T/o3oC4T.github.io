import test from 'node:test';
import assert from 'node:assert/strict';
import { getResumeData, renderResume, resumeCopy } from '../docs/resume.js';
import { profile, research, resumeHighlights, education } from '../docs/content.js?v=20261223b';

test('Korean and English résumés retain identical records, source names, dates and research titles', () => {
  const before = JSON.stringify({ profile, research, resumeHighlights, education });
  for (const language of ['ko', 'en']) {
    const data = getResumeData(language);
    assert.equal(data.language, language);
    assert.deepEqual([data.papers.length, data.achievements.length, data.activities.length, data.education.length], [2, 11, 5, 9]);
    assert.deepEqual(data.papers.map(paper => [paper.title, paper.number]), research.map(paper => [paper.title, paper.number]));
    assert.deepEqual(data.achievements.map(record => record.sourceName), resumeHighlights.map(record => record.name));
    assert.deepEqual(data.achievements.map(record => record.featured), resumeHighlights.map(record => record.featured));
    assert.deepEqual(data.education.map(item => item.period.match(/\d{4}/g)), education.map(item => item.period.match(/\d{4}/g)));
    assert.deepEqual(data.education.map(item => Boolean(item.current)), education.map(item => Boolean(item.current)));
    assert.ok(data.education.every(item => item.school && item.course));
    assert.ok(data.activities.every(activity => activity.name && activity.role));
    assert.ok(data.activities.some(activity => activity.name === 'RubiyaLAB Expedition'));
    assert.doesNotMatch(renderResume(language), /undefined|Bachelor|B\.Sc|Master|Ph\.?D|expected graduation|certified/i);
  }
  assert.equal(JSON.stringify({ profile, research, resumeHighlights, education }), before, 'Localization does not mutate shared content');
  assert.equal(getResumeData('ko').education[0].period, '2026 — 현재');
  assert.equal(getResumeData('en').education[0].period, '2026 — Present');
  assert.equal(getResumeData('en').education.filter(item => item.course === 'Graduated').length, 1);
});

test('authorship, ranks and award categories translate without upgrading distinctions', () => {
  const korean = getResumeData('ko'), english = getResumeData('en');
  assert.deepEqual(korean.papers.map(paper => paper.role), ['공동 제1저자', '공동 제2저자']);
  assert.deepEqual(english.papers.map(paper => paper.role), ['Co-First Author', 'Co-Second Author']);
  assert.deepEqual(korean.achievements.map(record => record.result), ['결선 대상', '학생부문 우승', '준우승', '7위', '3위', '3위', '4위', '최우수상', '장려상', '특상 · 1등', '우승 · 1위']);
  assert.deepEqual(english.achievements.map(record => record.result), ['Grand Prize · Finals', 'Winner · Student Division', 'Runner-up', '7th place', '3rd place', '3rd place', '4th place', 'Top Excellence Award', 'Encouragement Award', 'Special Prize · 1st place', 'Winner · 1st place']);
  assert.equal(korean.achievements.find(record => record.sourceName === 'ACDC 2026').note, '일반부 결선 · KISIA 원장상');
  assert.equal(english.achievements.find(record => record.sourceName === 'ACDC 2026').note, 'General division finals · Director’s Award, KISIA');
  for (const data of [korean, english]) {
    assert.ok(data.achievements.find(record => record.sourceName === 'DEFCON 34').note.includes('Jinddabi’s'));
    assert.ok(data.achievements.find(record => record.sourceName === 'Black Hat MEA 2026').note.includes('Naver cloud'));
    assert.ok(data.achievements.find(record => record.sourceName === 'ASIS CTF Quals 2026').note.includes('세상에이란일이'));
    assert.ok(data.activities.some(activity => activity.name === 'POKA 2026'));
    assert.ok(data.activities.some(activity => activity.name.includes('KHCA')));
  }
  assert.equal(korean.activities.find(activity => activity.name === 'POKA 2026').role, 'CTF 운영');
  assert.equal(english.activities.find(activity => activity.name === 'POKA 2026').role, 'CTF Organizing');
});

test('both language views expose one heading, localized labels and exactly one selected switch', () => {
  assert.deepEqual(getResumeData(), getResumeData('ko'));
  assert.equal(renderResume(), renderResume('ko'));
  for (const language of ['ko', 'en']) {
    const html = renderResume(language), copy = resumeCopy[language];
    assert.ok(html.includes(`class="info-body resume-sheet" lang="${language}"`));
    assert.equal((html.match(/<h1 /g) || []).length, 1);
    assert.equal((html.match(/class="resume-paper"/g) || []).length, 2);
    assert.equal((html.match(/data-resume-language=/g) || []).length, 2);
    assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1);
    assert.ok(html.includes(`data-resume-language="${language}" aria-pressed="true"`));
    assert.ok(html.includes(`data-resume-language="${language === 'ko' ? 'en' : 'ko'}" aria-pressed="false"`));
    assert.ok(html.includes('>한국어</button>'));
    assert.ok(html.includes('>English</button>'));
    assert.ok(html.includes(`aria-label="${copy.languageLabel}"`));
    assert.ok(html.includes(`aria-label="${copy.closeLabel}"`));
    assert.ok(html.includes(`data-action="print">${copy.print}</button>`));
    for (const key of ['research', 'achievements', 'activities', 'education']) {
      assert.ok(html.includes(copy[key].replaceAll('&', '&amp;')) || html.includes(copy[key]), key);
    }
    for (const address of [profile.email, profile.universityEmail, profile.github]) assert.ok(html.includes(address));
  }
});

test('résumé rendering escapes source text and rejects unsupported languages', () => {
  const paperTitle = research[0].title, awardName = resumeHighlights[0].name, awardNote = resumeHighlights[0].note;
  const unsafe = '<img src=x onerror="alert(1)"> & \'test\'';
  try {
    research[0].title = unsafe;
    resumeHighlights[0].name = unsafe;
    resumeHighlights[0].note = unsafe;
    for (const language of ['ko', 'en']) {
      const html = renderResume(language);
      assert.doesNotMatch(html, /<img src=x/);
      assert.ok(html.includes('&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &#39;test&#39;'));
    }
  } finally {
    research[0].title = paperTitle;
    resumeHighlights[0].name = awardName;
    resumeHighlights[0].note = awardNote;
  }
  for (const value of ['fr', '', 'ko-KR', 'constructor', '__proto__', null]) {
    assert.throws(() => getResumeData(value), /Unsupported résumé language/);
    assert.throws(() => renderResume(value), /Unsupported résumé language/);
  }
});
