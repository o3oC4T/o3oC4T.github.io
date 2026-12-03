import { profile, research, resumeHighlights, ctfActivities, education } from './content.js?v=20261203-content';

const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const number = index => String(index + 1).padStart(2, '0');

export const resumeCopy = {
  ko: {
    title: '최영 / 이력서', close: '닫기', closeLabel: '이력서 닫기', languageLabel: '이력서 언어',
    print: '인쇄 / PDF 저장', printTitle: '최영_이력서_KO',
    research: '연구 및 논문', achievements: '주요 수상 및 성과', activities: '소속 및 활동', education: '학력', current: '재학 중',
    note: '전체 대회 기록은 CTF · RubiyaLAB · Team o3o · Honors 카드에서 확인할 수 있습니다.',
  },
  en: {
    title: 'YEONG CHOI / RÉSUMÉ', close: 'Close', closeLabel: 'Close résumé', languageLabel: 'Résumé language',
    print: 'Print / Save PDF', printTitle: 'Yeong_Choi_Resume_EN',
    research: 'Research & Publications', achievements: 'Selected Achievements', activities: 'Teams & Activities', education: 'Education', current: 'Current',
    note: 'The complete competition record is available in the CTF, RubiyaLAB, Team o3o, and Honors cards.',
  },
};

const koreanResults = {
  '7th place': '7위', '3rd place': '3위', '4th place': '4위',
  'Winner · 1st place': '우승 · 1위', 'Final 대상': '결선 대상',
};
// Descriptive translations preserve the supplied award names. In particular,
// neither association is silently substituted with a differently named body.
const englishAwards = {
  '울산모의해킹대회': {
    name: 'Ulsan Hacking Competition', result: 'Grand Prize · Finals',
    note: 'IR division finalist · Award of the Minister of Science and ICT and Deputy Prime Minister',
  },
  'Digital Forensic Challenge (DFC) 2026': {
    result: 'Winner · Student Division', note: 'President’s Award, Korea Information Security Association',
  },
  'ACDC 2026': { result: 'Runner-up', note: 'General division finals · Director’s Award, KISIA' },
  'INCOGNITO CTF QUALS 2026': { result: 'Top Excellence Award' },
  'KDFS 2026': { result: 'Encouragement Award', note: 'President’s Award, Korea Digital Forensics Association' },
  '2026 한국산업단지공단 모의 해킹메일 경진대회': {
    name: 'Korea Industrial Complex Corporation Simulated Phishing Email Competition 2026', result: 'Special Prize · 1st place',
  },
};
const englishSchools = {
  '고려대학교': 'Korea University',
  '포항고등학교': 'Pohang High School',
  '대구대학교 정보보호영재교육원': 'Daegu University · Information Security Gifted Education Center',
  '경북대학교 과학영재교육원': 'Kyungpook National University · Science Gifted Education Center',
  '대구대학교 융합과학영재교육원': 'Daegu University · Convergence Science Gifted Education Center',
};
// Department name follows Korea University's English wording. Other program
// names describe the source text without implying a degree or certification.
const departmentEn = 'Department of Artificial Intelligence Cyber Security';
const englishCourses = {
  '인공지능사이버보안학과 · 재학': `${departmentEn} · Currently enrolled`,
  '졸업': 'Graduated',
  '고등전문사사': 'High-school advanced research mentorship',
  '고등기초심화': 'High-school foundational and advanced program',
  '전문사사': 'Advanced research mentorship',
  '중등심화': 'Middle-school advanced program',
  '중등기초': 'Middle-school foundational program',
  '초등과정': 'Elementary-level program',
};

export function getResumeData(language = 'ko') {
  if (!Object.hasOwn(resumeCopy, language)) throw new RangeError('Unsupported résumé language');
  const korean = language === 'ko';
  return {
    language, copy: resumeCopy[language],
    name: korean ? profile.name : profile.englishName,
    alternateName: korean ? profile.englishName : '',
    affiliation: korean ? `${profile.university} ${profile.department}` : `Korea University · ${departmentEn}`,
    papers: research.map(paper => ({
      ...paper,
      venue: korean ? paper.venue.replace('Poster Session', '포스터 세션') : paper.venue,
      poster: `${korean ? '포스터 번호' : 'Poster No.'} ${paper.number}`,
      role: korean ? ({ 'Co-First Author': '공동 제1저자', 'Co-Second Author': '공동 제2저자' })[paper.role] : paper.role,
    })),
    achievements: resumeHighlights.map(record => ({
      ...record, sourceName: record.name,
      ...(korean ? {
        result: koreanResults[record.result] || record.result,
        note: record.note?.replace('Finalist', '본선 진출').replace('Leader', '리더').replace(/^team (.+)$/, '$1 팀'),
      } : { ...englishAwards[record.name], ...(record.note?.startsWith('team ') ? { note: record.note.replace(/^team /, 'Team ') } : {}) }),
    })),
    activities: [
      { name: 'RubiyaLAB', role: korean ? 'CTF 팀원' : 'CTF Member' },
      { name: 'Team o3o', role: korean ? '학술팀 · 리더' : 'Academic Team · Leader' },
      ...ctfActivities.map(activity => ({
        name: korean && activity.category === 'UNIVERSITY CLUB UNION' ? '대학 해킹 동아리 연합 KHCA' : activity.name,
        role: korean ? ({ 'CTF Organizing': 'CTF 운영', Leader: '리더' })[activity.role] : activity.role,
        note: activity.note ? (korean ? activity.note : 'POSTECH–KAIST Student Festival') : undefined,
      })),
      { name: korean ? '모두의 창업' : 'Entrepreneurship for All', role: korean ? '1기' : 'Cohort 1' },
    ],
    education: education.map(item => ({
      ...item,
      period: korean ? item.period : item.period.replace('현재', 'Present'),
      school: korean ? item.school : englishSchools[item.school],
      course: korean ? item.course : englishCourses[item.course],
    })),
  };
}

export function renderResume(language = 'ko') {
  const data = getResumeData(language), copy = data.copy;
  return `<div class="detail-topbar"><span>${escape(copy.title)}</span><button class="detail-close" data-action="close" aria-label="${escape(copy.closeLabel)}"><span>${copy.close}</span><span aria-hidden="true">✕</span></button></div>
    <article class="info-body resume-sheet" lang="${language}">
      <header class="resume-heading"><div><p class="section-eyebrow">DFIR · AI · CTF</p><h1 id="dialog-title">${escape(data.name)}${data.alternateName ? `<span lang="en">${escape(data.alternateName)}</span>` : ''}</h1><p>${escape(data.affiliation)}</p></div>
        <div class="resume-actions"><div class="resume-language" role="group" aria-label="${escape(copy.languageLabel)}">${[['ko', '한국어'], ['en', 'English']].map(([code, label]) => `<button type="button" lang="${code}" data-resume-language="${code}" aria-pressed="${language === code}">${label}</button>`).join('')}</div><button class="outline-button print-button" data-action="print">${copy.print}</button></div>
      </header>
      <div class="resume-contact"><a href="mailto:${profile.email}">${profile.email}</a><a href="mailto:${profile.universityEmail}">${profile.universityEmail}</a><a href="${profile.github}" target="_blank" rel="noopener noreferrer">github.com/o3oC4T</a></div>
      <section><h2>${copy.research}</h2>${data.papers.map(paper => `<div class="resume-paper"><h3 lang="en">${escape(paper.title)}</h3><p>${escape(paper.venue)} · ${escape(paper.poster)}</p><strong>${escape(paper.role)}</strong></div>`).join('')}</section>
      <section><h2>${copy.achievements}</h2><ol class="record-list">${data.achievements.map((record, i) => `<li${record.featured ? ' class="featured-record"' : ''}><span class="record-number">${number(i)}</span><div><h3>${escape(record.name)}</h3>${record.note ? `<p>${escape(record.note)}</p>` : ''}</div><strong>${escape(record.result)}</strong></li>`).join('')}</ol></section>
      <section><h2>${copy.activities}</h2><div class="resume-roles">${data.activities.map(activity => `<div><h3>${escape(activity.name)}</h3><p>${escape(activity.role)}${activity.note ? `<br>${escape(activity.note)}` : ''}</p></div>`).join('')}</div></section>
      <section><h2>${copy.education}</h2><ol class="education-list">${data.education.map(item => `<li${item.current ? ' class="current-education"' : ''}><span class="education-period">${escape(item.period)}</span><div><h3>${escape(item.school)}${item.current ? `<span class="current-label">${copy.current}</span>` : ''}</h3><p>${escape(item.course)}</p></div></li>`).join('')}</ol></section>
      <footer class="resume-note">${copy.note}</footer>
    </article>`;
}
