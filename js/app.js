import * as S from './store.js';

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const $ = (sel, root = document) => root.querySelector(sel);

const app = {
  data: null,
  filter: 'all',
  view: 'date',
  date: S.ALL,
  topic: S.ALL,
  planTab: null,
  storage: null,
  saveTimer: null,
};

/* ---------------- 저장 ---------------- */

function persist(immediate = true) {
  clearTimeout(app.saveTimer);
  const run = () => S.saveState(app.data, app.storage);
  if (immediate) run();
  else app.saveTimer = setTimeout(run, 350);
}

function markSaved(scope, label = '저장됨') {
  const el = scope?.querySelector?.('.saved');
  if (!el) return;
  el.textContent = label;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 1400);
}

/* ---------------- 토스트 ---------------- */

let toastTimer = null;
function toast(message, kind = '') {
  const el = $('#toast');
  el.textContent = message;
  el.className = `toast show ${kind}`.trim();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ---------------- 클립보드 ---------------- */

async function copyText(text) {
  if (!String(text || '').trim()) {
    toast('프롬프트가 비어 있습니다. 먼저 입력해 주세요.', 'error');
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/* ---------------- 렌더: hero ---------------- */

function renderHero() {
  const hero = $('#hero');
  const active = app.data.projects.find((p) => p.status === 'active');
  if (!active) {
    hero.innerHTML = `
      <div class="hero-main">
        <span class="hero-eyebrow"><span class="dot"></span>지금 만들 차례</span>
        <h2 class="hero-title">진행 중인 프로젝트가 없습니다</h2>
        <p class="hero-desc">프로젝트 카드의 <strong>진행 중으로 바꾸기</strong>로 하나를 활성화하거나, 새 프로젝트를 추가하세요.</p>
      </div>`;
    return;
  }
  const task = S.nextTask(app.data);
  const pr = S.progress(active);
  const device = app.data.devices.find((d) => d.id === active.deviceId);
  const deviceLabel = device ? `${device.emoji} ${device.name}` : '기기 미지정';

  let nextHTML = '';
  if (task?.stage === 'scene') {
    nextHTML = `
      <div class="hero-next">
        <span class="tag">NEXT · ${esc(S.timecode(task.scene))}</span>
        <strong>${esc(task.scene.title)}</strong>
        <span class="hero-desc">${esc(task.scene.narration || task.scene.dialogue || '대사 미정')}</span>
        <button type="button" class="btn tiny" data-action="copy" data-project="${esc(active.id)}" data-scene="${esc(task.scene.id)}">📋 프롬프트 복사</button>
      </div>`;
  } else if (task?.stage === 'assemble') {
    nextHTML = `
      <div class="hero-next">
        <span class="tag">ASSEMBLE</span>
        <strong>모든 장면 완료 — 1막 조립 단계</strong>
        <span class="hero-desc">TTS 나레이션과 BGM을 입혀 ${S.totalDuration(active)}초 1막으로 묶으세요.</span>
      </div>`;
  }

  hero.innerHTML = `
    <div class="hero-main">
      <span class="hero-eyebrow"><span class="dot"></span>지금 만들 차례 · ${esc(deviceLabel)}</span>
      <h2 class="hero-title">${esc(active.title)}<small>${esc(active.titleEn || active.format || '')}</small></h2>
      <p class="hero-desc">${esc(active.format)}${active.character ? ` · ${esc(active.character)}` : ''}</p>
      ${active.spec ? `<div class="hero-spec">🎞 ${esc(active.spec.label)}${active.episodes?.length ? ` · ${active.episodes.length}회 구성` : ''}</div>` : ''}
      ${nextHTML}
    </div>
    <div class="hero-side">
      <div class="ring" style="--p:${pr.percent}">
        <div class="ring-inner">
          <div class="ring-value">${pr.percent}<span>%</span></div>
          <div class="ring-label">장면 ${pr.done}/${pr.total}</div>
        </div>
      </div>
      <p class="side-note">${pr.total ? `${pr.done}개 완료 · ${pr.total - pr.done}개 남음` : '장면을 추가하세요'}</p>
    </div>`;
}

/* ---------------- 렌더: 필터 ---------------- */

function renderFilters() {
  const bar = $('#filter-bar');
  const labels = { all: '전체', active: '진행 중', waiting: '대기', done: '완료' };
  const opts = { date: app.date, topic: app.topic };
  bar.innerHTML = S.FILTERS.map((f) => {
    const count = S.countByFilter(app.data, f.id, opts);
    return `<button type="button" class="chip" data-action="filter" data-filter="${f.id}" aria-pressed="${app.filter === f.id}">
      ${labels[f.id]}<span class="count">${count}</span>
    </button>`;
  }).join('');
}

/* ---------------- 렌더: 날짜별·주제별 분류 ---------------- */

function renderTopicOptions() {
  const list = $('#topic-options');
  if (!list) return;
  const used = S.facetTopics(S.allStoryboards(app.data)).map((t) => t.value).filter(Boolean);
  const values = [...new Set([...S.TOPIC_PRESETS, ...used])];
  list.innerHTML = values.map((v) => `<option value="${esc(v)}"></option>`).join('');
}

function classifyChip(action, value, label, count, active) {
  return `<button type="button" class="chip sm" data-action="${action}" data-value="${esc(value)}" aria-pressed="${active}">
    ${esc(label)}<span class="count">${count}</span>
  </button>`;
}

function renderClassify() {
  const host = $('#classify');
  if (!host) return;
  const all = S.allStoryboards(app.data);
  const dates = S.facetDates(S.filterStoryboards(all, { date: S.ALL, topic: app.topic }));
  const topics = S.facetTopics(S.filterStoryboards(all, { date: app.date, topic: S.ALL }));
  if (app.date !== S.ALL && !dates.some((d) => d.value === app.date)) {
    dates.push({ value: app.date, count: 0 });
  }
  if (app.topic !== S.ALL && !topics.some((t) => t.value === app.topic)) {
    topics.push({ value: app.topic, count: 0 });
  }
  const dateTotal = S.filterStoryboards(all, { date: S.ALL, topic: app.topic }).length;
  const topicTotal = S.filterStoryboards(all, { date: app.date, topic: S.ALL }).length;

  host.innerHTML = `
    <div class="classify-row">
      <span class="classify-label">📅 날짜</span>
      <div class="chip-row">
        ${classifyChip('pick-date', S.ALL, '전체', dateTotal, app.date === S.ALL)}
        ${dates
          .map((d) => classifyChip('pick-date', d.value, d.value ? S.dateLabel(d.value) : '날짜 미지정', d.count, app.date === d.value))
          .join('')}
      </div>
    </div>
    <div class="classify-row">
      <span class="classify-label">🏷 주제</span>
      <div class="chip-row">
        ${classifyChip('pick-topic', S.ALL, '전체', topicTotal, app.topic === S.ALL)}
        ${topics
          .map((t) => classifyChip('pick-topic', t.value, t.value || '주제 미지정', t.count, app.topic === t.value))
          .join('')}
      </div>
    </div>`;
}

function renderViewToggle() {
  const host = $('#view-toggle');
  if (!host) return;
  host.innerHTML = S.CLASSIFY_VIEWS.map(
    (v) => `<button type="button" class="view-btn" data-action="view-mode" data-value="${v.id}" aria-pressed="${app.view === v.id}">${v.label}</button>`,
  ).join('');
}

function renderStoryboardCard(sb) {
  const st = S.storyboardStats(sb);
  const scenes = sb.scenes
    .map(
      (s, i) => `
      <li class="${s.status === 'done' ? 'is-done' : ''}">
        <span class="sb-sc-no">SC ${String(i + 1).padStart(2, '0')}</span>
        <span class="sb-sc-title">${esc(s.title)}</span>
        <small>${esc(S.timecode(s))}</small>
      </li>`,
    )
    .join('');
  const data = `data-project="${esc(sb.projectId)}" data-storyboard="${esc(sb.id)}"`;
  return `
    <article class="sb-card" data-storyboard="${esc(sb.id)}" data-project="${esc(sb.projectId)}">
      <div class="sb-top">
        <span class="sb-no">${esc(sb.no)}회차</span>
        <span class="sb-topic">${esc(sb.topic || '주제 미지정')}</span>
        <span class="spacer"></span>
        <span class="sb-pct">${st.done}/${st.scenes} · ${st.percent}%</span>
      </div>
      <h4 class="sb-title">${esc(sb.projectTitle)}</h4>
      <p class="sb-sub">${esc(sb.title)}${sb.summary ? ` — ${esc(sb.summary)}` : ''}</p>
      <div class="sb-facts">
        <span>🎬 ${st.scenes}장면 · ${st.seconds}초</span>
        <span>📅 ${esc(sb.date || '날짜 미지정')}</span>
      </div>
      <ul class="sb-scenes">${scenes}</ul>
      <div class="sb-edit">
        <label><span>날짜</span><input type="date" ${data} data-sb-field="date" value="${esc(sb.date)}" /></label>
        <label><span>주제</span><input type="text" ${data} data-sb-field="topic" list="topic-options" maxlength="30"
          value="${esc(sb.topic)}" placeholder="예: SF 미스터리" /></label>
        <span class="saved">저장됨</span>
      </div>
      <div class="sb-actions">
        <button type="button" class="btn tiny" data-action="jump-project" ${data}>📂 프로젝트 열기</button>
        <button type="button" class="btn tiny" data-action="copy-storyboard" ${data}>📋 프롬프트 ${st.scenes}개 복사</button>
      </div>
    </article>`;
}

function renderArchive() {
  const host = $('#archive');
  if (!host) return;
  const all = S.allStoryboards(app.data);
  const list = S.filterStoryboards(all, { date: app.date, topic: app.topic });
  const summary = $('#archive-summary');
  if (summary) {
    const dates = S.facetDates(all).length;
    const topics = S.facetTopics(all).filter((t) => t.value).length;
    const filtered = app.date !== S.ALL || app.topic !== S.ALL;
    summary.textContent = filtered
      ? `${app.date !== S.ALL ? (app.date ? S.dateLabel(app.date) : '날짜 미지정') : '모든 날짜'} · ${app.topic !== S.ALL ? app.topic || '주제 미지정' : '모든 주제'} — ${list.length}편`
      : `전체 ${all.length}편 · 날짜 ${dates}일 · 주제 ${topics}가지 — 매일 10시에 만드는 회차 스토리보드가 여기에 쌓입니다.`;
  }
  if (!list.length) {
    host.innerHTML = `<div class="empty-scenes">이 날짜·주제의 스토리보드가 없습니다. 위의 <strong>전체</strong> 칩으로 되돌려 보세요.</div>`;
    return;
  }
  const groups = S.groupStoryboards(list, app.view);
  host.innerHTML = groups
    .map(
      (g) => `
      <section class="sb-group">
        ${app.view === 'all' ? '' : `<header class="sb-group-head"><h3>${esc(g.label)}</h3><span>${g.count}편</span></header>`}
        <div class="sb-grid">${g.items.map(renderStoryboardCard).join('')}</div>
      </section>`,
    )
    .join('');
}

/* ---------------- 렌더: 프로젝트 ---------------- */

/* ---------------- 렌더: 캐릭터셋 ---------------- */

function renderCharset(project) {
  const list = Array.isArray(project.characters) ? project.characters : [];
  if (!list.length) return '';
  return `
    <div class="charset" data-charset="${esc(project.id)}">
      <div class="charset-head">
        <span>🪪 캐릭터셋 프롬프트</span>
        <span>${list.length}명 · Google Flow 레퍼런스 이미지 고정용</span>
      </div>
      <div class="char-grid">
        ${list.map((c, i) => `
          <article class="char-card" data-char-index="${i}">
            <div class="char-top">
              <span class="char-no">CH ${String(i + 1).padStart(2, '0')}</span>
              <strong>${esc(c.name)}</strong>
            </div>
            ${c.role ? `<p class="char-role">${esc(c.role)}</p>` : ''}
            ${c.look ? `<p class="char-look">${esc(c.look)}</p>` : ''}
            <textarea class="prompt char-prompt" data-char-field="prompt" data-project="${esc(project.id)}" data-char="${i}"
              spellcheck="false" aria-label="${esc(c.name)} 캐릭터셋 영문 프롬프트">${esc(c.prompt)}</textarea>
            <div class="prompt-actions">
              <button type="button" class="btn tiny" data-action="copy-char" data-project="${esc(project.id)}" data-char="${i}">📋 캐릭터셋 복사</button>
              <span class="saved">저장됨</span>
            </div>
          </article>`).join('')}
      </div>
      <div class="charset-foot">
        <button type="button" class="btn tiny" data-action="copy-charset" data-project="${esc(project.id)}">📋 ${list.length}명 캐릭터셋 전체 복사</button>
        <span class="charset-hint">먼저 ${list.length}명 레퍼런스 시트를 뽑은 뒤 장면 프롬프트에 연결하면 얼굴·의상이 일찍 맞춰집니다.</span>
      </div>
    </div>`;
}

function renderScene(project, scene, index) {
  const done = scene.status === 'done';
  const line = scene.narration || scene.dialogue || '';
  const lineLabel = scene.dialogue ? '한국어 대사' : '한국어 나레이션';
  const tagHTML = [
    scene.camera ? `<span>🎥 ${esc(scene.camera)}</span>` : '',
    scene.lighting ? `<span>💡 ${esc(scene.lighting)}</span>` : '',
  ].join('');

  return `
    <article class="scene ${done ? 'is-done' : ''}" id="scene-${esc(scene.id)}" data-project="${esc(project.id)}" data-scene="${esc(scene.id)}">
      <div class="scene-head">
        <span class="scene-no">SC ${String(index + 1).padStart(2, '0')}</span>
        <span class="tc">${esc(S.timecode(scene))}</span>
        <span class="spacer"></span>
        <button type="button" class="status-btn ${done ? 'is-done' : ''}" data-action="toggle" data-project="${esc(project.id)}" data-scene="${esc(scene.id)}"
          title="클립 생성이 끝났으면 완료로 바꾸세요">${done ? '✅ 완료' : '⏳ 대기'}</button>
      </div>
      <h4>${esc(scene.title)}</h4>
      ${tagHTML ? `<div class="scene-tags">${tagHTML}</div>` : ''}
      ${line ? `<div class="line-text"><small>${lineLabel}</small>${esc(line)}</div>` : ''}
      <div class="prompt-block">
        <label for="prompt-${esc(scene.id)}">영문 Flow 프롬프트</label>
        <textarea class="prompt" id="prompt-${esc(scene.id)}" data-field="prompt" data-project="${esc(project.id)}" data-scene="${esc(scene.id)}"
          placeholder="구글 Flow에 붙여넣을 영문 프롬프트를 입력하세요">${esc(scene.prompt)}</textarea>
        <div class="prompt-actions">
          <button type="button" class="btn tiny" data-action="copy" data-project="${esc(project.id)}" data-scene="${esc(scene.id)}">📋 프롬프트 복사</button>
          <span class="saved">저장됨</span>
          <span class="spacer" style="flex:1"></span>
          <button type="button" class="mini-link" data-action="delete-scene" data-project="${esc(project.id)}" data-scene="${esc(scene.id)}">장면 삭제</button>
        </div>
      </div>
      <input class="memo-input" data-field="memo" data-project="${esc(project.id)}" data-scene="${esc(scene.id)}"
        value="${esc(scene.memo)}" placeholder="이 장면 메모 (예: 영어 대사 있어 오디오 제거)" maxlength="200" />
    </article>`;
}

function renderProject(project) {
  const pr = S.progress(project);
  const device = app.data.devices.find((d) => d.id === project.deviceId);
  const status = S.PROJECT_STATUS[project.status] || S.PROJECT_STATUS.waiting;
  const duration = S.totalDuration(project);
  const sbs = S.storyboardsOf(project);

  const episodes = project.episodes?.length
    ? `<div class="episodes">
        <div class="episodes-head"><span>${project.spec ? `${esc(project.spec.episodes)}부작 구성` : '회차 구성'}</span><span>회당 ${project.spec ? esc(project.spec.runtimeSeconds) : 40}초 · ${project.spec ? esc(project.spec.scenesPerEpisode) : 5}장면</span></div>
        <div class="ep-grid">
          ${project.episodes.map((ep, i) => `
            <div class="ep ${i === 0 ? 'is-current' : ''}">
              <div class="ep-top"><b>${esc(ep.no)}회</b><span class="ep-stage">${esc(ep.stage)}</span>${i === 0 ? '<span class="ep-now">제작 중</span>' : ''}</div>
              <p>${esc(ep.title)}</p>
            </div>`).join('')}
        </div>
      </div>`
    : '';

  const timeline = project.scenes.length
    ? `<div class="timeline">
        <div class="timeline-head"><span>1막 타임라인 · ${duration}초</span><span>${pr.done}/${pr.total} 완료</span></div>
        <div class="tl-track">
          ${project.scenes.map((s) => `
            <button type="button" class="tl-seg ${s.status === 'done' ? 'is-done' : ''}" data-action="jump" data-scene="${esc(s.id)}">
              <b>${esc(s.title.length > 18 ? `${s.title.slice(0, 17)}…` : s.title)}</b>
              <small>${esc(S.timecode(s))}</small>
            </button>`).join('')}
        </div>
      </div>`
    : '';

  const scenes = project.scenes.length
    ? `<div class="scenes">${project.scenes.map((s, i) => renderScene(project, s, i)).join('')}</div>`
    : `<div class="empty-scenes">아직 장면이 없습니다. <strong>+ 장면 추가</strong>로 프롬프트와 함께 등록하세요.</div>`;

  return `
    <article class="project is-${esc(project.status)}" data-project-card="${esc(project.id)}">
      <div class="p-head">
        <div style="min-width:0">
          <div class="p-title-row">
            <span class="p-badge ${esc(project.status)}">${status.icon} ${status.label}</span>
            <h3 class="p-title">${esc(project.title)}</h3>
            ${project.spec ? `<span class="spec-badge" title="${esc(project.spec.label)}">${project.spec.episodes > 1 ? `${esc(project.spec.episodes)}부작` : '단편'} · 1회 ${esc(project.spec.runtimeSeconds)}초</span>` : ''}
          </div>
          ${project.titleEn ? `<p class="p-en">${esc(project.titleEn)}</p>` : ''}
          <div class="p-meta">
            ${device ? `<span>${device.emoji} ${esc(device.name)} · ${esc(device.alias)}</span>` : '<span>🎬 기기 미지정</span>'}
            ${project.date ? `<button type="button" class="meta-chip" data-action="pick-date" data-value="${esc(project.date)}" title="이 날짜 스토리보드만 보기">📅 ${esc(S.dateLabel(project.date))}</button>` : '<span>📅 날짜 미지정</span>'}
            ${project.topic ? `<button type="button" class="meta-chip" data-action="pick-topic" data-value="${esc(project.topic)}" title="이 주제만 보기">🏷 ${esc(project.topic)}</button>` : ''}
            ${project.due && project.due !== project.date ? `<span>⏰ 마감 ${esc(project.due)}</span>` : ''}
            <span>🧩 장면 ${pr.total}개${duration ? ` · ${duration}초` : ''}</span>
            ${sbs.length > 1 ? `<span>🗂 스토리보드 ${sbs.length}편</span>` : ''}
          </div>
        </div>
        <div class="p-tools">
          <div class="p-progress">
            <div class="bar ${project.status === 'hold' ? 'hold' : ''}"><i style="width:${pr.percent}%"></i></div>
            <small>${pr.done}/${pr.total} · ${pr.percent}%</small>
          </div>
          <button type="button" class="btn tiny" data-action="add-scene" data-project="${esc(project.id)}">+ 장면 추가</button>
        </div>
      </div>
      <div class="p-body">
        ${project.format || project.character ? `<div class="p-facts">
          ${project.format ? `<div class="fact"><b>포맷</b><span>${esc(project.format)}</span></div>` : ''}
          ${project.character ? `<div class="fact"><b>고정 캐릭터</b><span>${esc(project.character)}</span></div>` : ''}
        </div>` : ''}
        ${renderCharset(project)}
        ${episodes}
        ${timeline}
        ${scenes}
        ${project.notes.length ? `<ul class="p-notes">${project.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      </div>
    </article>`;
}

function renderProjects() {
  const opts = { date: app.date, topic: app.topic };
  const list = S.filterProjects(app.data, app.filter, opts);
  const host = $('#projects');
  const narrowed = app.date !== S.ALL || app.topic !== S.ALL;
  host.innerHTML = list.length
    ? list.map(renderProject).join('')
    : `<div class="empty-scenes">이 조건의 프로젝트가 없습니다. ${narrowed ? '날짜·주제' : '상태'} 필터를 <strong>전체</strong>로 바꿔 보세요.</div>`;
}

/* ---------------- 렌더: 기획안 ---------------- */

function renderPlan() {
  const host = $('#plan');
  if (!host) return;
  const plans = app.data.plans || [];
  if (!plans.length) {
    host.innerHTML = '';
    return;
  }
  if (!plans.some((p) => p.id === app.planTab)) app.planTab = plans[0].id;
  const plan = plans.find((p) => p.id === app.planTab) || plans[0];
  const device = (id) => app.data.devices.find((d) => d.id === id);

  host.innerHTML = `
    <div class="plan-doc">
      <div class="plan-tabs" role="tablist" aria-label="기획안 선택">
        ${plans.map((p) => `<button type="button" role="tab" class="plan-tab" aria-selected="${p.id === plan.id}" data-action="plan-tab" data-plan="${esc(p.id)}">${esc(p.title.replace(/ 전체 기획안$/, ''))}</button>`).join('')}
      </div>
      <div class="plan-head">
        <div>
          <p class="plan-kicker">PROJECT BIBLE · 기획안 · ${plans.indexOf(plan) + 1} / ${plans.length}</p>
          <h2 class="plan-title">${esc(plan.title)}</h2>
        </div>
        <div class="plan-date"><span>작성일</span><b>${esc(plan.date)}</b></div>
      </div>
      <div class="plan-spec">🎞 ${esc(plan.spec)}</div>
      <p class="plan-overview">${esc(plan.overview)}</p>
      <div class="plan-logline"><span>LOGLINE</span><p>${esc(plan.logline)}</p></div>
      <div class="acts">
        ${plan.acts.map((act) => {
          const d = device(act.deviceId);
          return `
          <article class="act">
            <header>
              <span class="act-no">${esc(act.no)}</span>
              <h3>${esc(act.title)}</h3>
              <span class="act-state">${esc(act.status)}</span>
            </header>
            <div class="act-meta">
              ${d ? `<span>${d.emoji} ${esc(d.name)}</span>` : ''}
              <span>${esc(act.sceneCount)}</span>
            </div>
            ${act.beats.length ? `<ol>${act.beats.map((b) => `<li>${esc(b)}</li>`).join('')}</ol>` : ''}
          </article>`;
        }).join('')}
      </div>
      <div class="plan-strategy">
        <h3>제작 전략</h3>
        <p>${esc(plan.strategy)}</p>
      </div>
    </div>`;
}

/* ---------------- 렌더: 기기 ---------------- */

function resetCountdown(resetAt) {
  if (!resetAt) return { text: '리셋 시각 미입력', past: false };
  const t = new Date(resetAt).getTime();
  if (!Number.isFinite(t)) return { text: '리셋 시각 형식 확인', past: false };
  const diff = t - Date.now();
  if (diff <= 0) return { text: '리셋 시각이 지났습니다 · 크레딧을 확인하세요', past: true };
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return { text: `리셋까지 ${h > 0 ? `${h}시간 ` : ''}${m}분`, past: false };
}

function renderDevices() {
  const host = $('#devices');
  host.innerHTML = app.data.devices.map((d) => {
    const status = S.PROJECT_STATUS[d.status] || S.PROJECT_STATUS.waiting;
    const cd = resetCountdown(d.resetAt);
    return `
      <article class="device" data-device="${esc(d.id)}">
        <div class="device-top">
          <span class="device-emoji">${esc(d.emoji)}</span>
          <span class="device-name">${esc(d.name)}</span>
          <span class="device-state ${esc(d.status)}">${status.icon} ${status.label}</span>
        </div>
        <label class="field">
          <span>계정 별칭</span>
          <input data-device-field="alias" value="${esc(d.alias)}" placeholder="예: 계정 A (Flow 메인)" maxlength="60" />
        </label>
        <label class="field">
          <span>담당 영화</span>
          <select data-device-field="projectId">
            <option value="">— 배정 없음 —</option>
            ${app.data.projects.map((p) => `<option value="${esc(p.id)}" ${p.id === d.projectId ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}
          </select>
        </label>
        <div class="field-row">
          <label class="field">
            <span>상태</span>
            <select data-device-field="status">
              ${Object.entries(S.PROJECT_STATUS).map(([k, v]) => `<option value="${k}" ${k === d.status ? 'selected' : ''}>${v.label}</option>`).join('')}
            </select>
          </label>
          <label class="field">
            <span>잔여 크레딧</span>
            <input type="number" min="0" max="9999" step="1" data-device-field="credits" value="${esc(d.credits)}" />
          </label>
        </div>
        <label class="field">
          <span>크레딧 리셋 시각</span>
          <input type="datetime-local" data-device-field="resetAt" value="${esc(d.resetAt)}" />
        </label>
        <div class="credit-note">⏱ ${esc(cd.text)}</div>
        <label class="field">
          <span>메모</span>
          <textarea data-device-field="memo" rows="2" maxlength="240">${esc(d.memo)}</textarea>
        </label>
        <div class="device-foot"><small style="color:var(--dim);font-size:11px">이 기기에서 쓰는 계정</small><span class="saved">저장됨</span></div>
      </article>`;
  }).join('');
}

/* ---------------- 전체 렌더 ---------------- */

function renderAll() {
  renderHero();
  renderTopicOptions();
  renderViewToggle();
  renderClassify();
  renderFilters();
  renderArchive();
  renderProjects();
  renderPlan();
  renderDevices();
}

/* ---------------- 이벤트 ---------------- */

function findScene(projectId, sceneId) {
  const p = app.data.projects.find((x) => x.id === projectId);
  return p?.scenes.find((s) => s.id === sceneId) || null;
}

document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const projectId = btn.dataset.project;
  const sceneId = btn.dataset.scene;

  if (action === 'plan-tab') {
    app.planTab = btn.dataset.plan;
    renderPlan();
    return;
  }

  if (action === 'filter') {
    app.filter = btn.dataset.filter;
    renderFilters();
    renderProjects();
    return;
  }

  if (action === 'view-mode') {
    app.view = btn.dataset.value;
    renderViewToggle();
    renderArchive();
    return;
  }

  if (action === 'pick-date' || action === 'pick-topic') {
    const value = btn.dataset.value ?? '';
    if (action === 'pick-date') app.date = value;
    else app.topic = value;
    renderClassify();
    renderFilters();
    renderArchive();
    renderProjects();
    const parts = [];
    if (app.date !== S.ALL) parts.push(app.date ? S.dateLabel(app.date) : '날짜 미지정');
    if (app.topic !== S.ALL) parts.push(app.topic || '주제 미지정');
    toast(parts.length ? `${parts.join(' · ')}만 모아 봅니다` : '전체 스토리보드를 봅니다');
    return;
  }

  if (action === 'jump-project') {
    const selector = `[data-project-card="${projectId}"]`;
    let card = document.querySelector(selector);
    if (!card) {
      app.date = S.ALL;
      app.topic = S.ALL;
      app.filter = 'all';
      renderAll();
      card = document.querySelector(selector);
    }
    card?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    card?.classList.add('flash');
    setTimeout(() => card?.classList.remove('flash'), 1200);
    return;
  }

  if (action === 'copy-storyboard') {
    const storyboard = S.findStoryboard(app.data, projectId, btn.dataset.storyboard);
    const ok = await copyText(S.storyboardPromptText(storyboard));
    if (ok) {
      toast(`${storyboard?.projectTitle || '스토리보드'} 프롬프트 ${storyboard?.scenes.length || 0}개를 복사했습니다`);
      const label = btn.textContent;
      btn.textContent = '✅ 복사됨';
      setTimeout(() => { btn.textContent = label; }, 1600);
    } else {
      toast('복사하지 못했습니다. 프롬프트가 비어 있는지 확인해 주세요.', 'error');
    }
    return;
  }

  if (action === 'toggle') {
    app.data = S.toggleScene(app.data, projectId, sceneId);
    persist();
    renderHero();
    renderFilters();
    renderProjects();
    const scene = findScene(projectId, sceneId);
    toast(scene?.status === 'done' ? '장면 완료로 표시했습니다' : '장면을 대기로 되돌렸습니다');
    return;
  }

  if (action === 'copy') {
    const scene = findScene(projectId, sceneId);
    const ok = await copyText(scene?.prompt);
    if (ok) {
      toast('영문 프롬프트를 복사했습니다 · Flow에 붙여넣으세요');
      btn.textContent = '✅ 복사됨';
      setTimeout(() => { btn.textContent = '📋 프롬프트 복사'; }, 1600);
    } else {
      toast('복사하지 못했습니다. 프롬프트를 길게 눌러 직접 복사해 주세요.', 'error');
    }
    return;
  }

  if (action === 'copy-char' || action === 'copy-charset') {
    const project = app.data.projects.find((p) => p.id === projectId);
    const character = project?.characters?.[Number(btn.dataset.char)];
    const text = action === 'copy-char' ? character?.prompt : S.characterSheetText(project);
    const ok = await copyText(text);
    if (ok) {
      toast(
        action === 'copy-char'
          ? `${character?.name || '캐릭터'} 레퍼런스 시트 프롬프트를 복사했습니다`
          : '캐릭터셋 전체를 복사했습니다 · Flow에 차례로 붙여넣으세요',
      );
      const label = action === 'copy-char' ? '📋 캐릭터셋 복사' : `📋 ${project.characters.length}명 캐릭터셋 전체 복사`;
      btn.textContent = '✅ 복사됨';
      setTimeout(() => { btn.textContent = label; }, 1600);
    } else {
      toast('복사하지 못했습니다. 프롬프트를 길게 눌러 직접 복사해 주세요.', 'error');
    }
    return;
  }

  if (action === 'jump') {
    const el = document.getElementById(`scene-${sceneId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el?.classList.add('flash');
    setTimeout(() => el?.classList.remove('flash'), 1200);
    return;
  }

  if (action === 'add-scene') {
    openSceneDialog(projectId);
    return;
  }

  if (action === 'delete-scene') {
    const scene = findScene(projectId, sceneId);
    if (!scene) return;
    if (!confirm(`"${scene.title}" 장면을 삭제할까요?`)) return;
    app.data = S.removeScene(app.data, projectId, sceneId);
    persist();
    renderAll();
    toast('장면을 삭제했습니다');
    return;
  }

  if (action === 'close-dialog') {
    btn.closest('dialog')?.close();
  }
});

/* 프롬프트 · 메모 입력 (재렌더 없이 저장) */
document.addEventListener('input', (e) => {
  const sbField = e.target.closest('[data-sb-field]');
  if (sbField) {
    if (sbField.dataset.sbField === 'date') return; // 날짜는 change에서 한 번에 처리
    const { project: pid, storyboard: sbId } = sbField.dataset;
    app.data = S.setStoryboardField(app.data, pid, sbId, sbField.dataset.sbField, sbField.value);
    persist(false);
    markSaved(sbField.closest('.sb-card'));
    return;
  }

  const field = e.target.closest('[data-field]');
  if (field) {
    const { project: projectId, scene: sceneId } = field.dataset;
    app.data = S.setSceneField(app.data, projectId, sceneId, field.dataset.field, field.value);
    persist(false);
    markSaved(field.closest('.scene'));
    return;
  }

  const charField = e.target.closest('[data-char-field]');
  if (charField) {
    const { project: projectId, char } = charField.dataset;
    app.data = S.setCharacterField(app.data, projectId, char, charField.dataset.charField, charField.value);
    persist(false);
    markSaved(charField.closest('.char-card'));
    return;
  }

  const devField = e.target.closest('[data-device-field]');
  if (devField) {
    const deviceId = devField.closest('[data-device]').dataset.device;
    const name = devField.dataset.deviceField;
    const value = devField.value;
    app.data = S.updateDevice(app.data, deviceId, { [name]: value });

    if (name === 'projectId') {
      const device = app.data.devices.find((d) => d.id === deviceId);
      if (device && value) app.data = S.updateProject(app.data, value, { deviceId });
    }
    persist(false);
    markSaved(devField.closest('.device'));
  }
});

document.addEventListener('change', (e) => {
  const sbField = e.target.closest('[data-sb-field]');
  if (sbField) {
    const { project: pid, storyboard: sbId } = sbField.dataset;
    app.data = S.setStoryboardField(app.data, pid, sbId, sbField.dataset.sbField, sbField.value);
    persist();
    renderTopicOptions();
    renderClassify();
    renderFilters();
    renderArchive();
    renderProjects();
    toast('스토리보드 분류를 저장했습니다');
    return;
  }

  const devField = e.target.closest('[data-device-field]');
  if (!devField) return;
  const deviceId = devField.closest('[data-device]').dataset.device;
  app.data = S.updateDevice(app.data, deviceId, { [devField.dataset.deviceField]: devField.value });
  persist();
  if (devField.dataset.deviceField === 'projectId' || devField.dataset.deviceField === 'status') {
    const device = app.data.devices.find((d) => d.id === deviceId);
    if (device && device.projectId && devField.dataset.deviceField === 'projectId') {
      app.data = S.updateProject(app.data, device.projectId, { deviceId });
      persist();
    }
    renderAll();
  }
  if (devField.dataset.deviceField === 'credits') renderDevices();
});

/* ---------------- 새 프로젝트 / 새 장면 ---------------- */

function openProjectDialog() {
  const form = $('#project-form');
  form.reset();
  const select = $('#project-device');
  select.innerHTML = app.data.devices
    .map((d) => `<option value="${esc(d.id)}">${esc(d.emoji)} ${esc(d.name)} — ${esc(d.alias)}</option>`)
    .join('');
  const dateInput = form.querySelector('[name="date"]');
  if (dateInput) dateInput.value = S.todayStamp();
  $('#project-dialog').showModal();
}

function openSceneDialog(projectId) {
  const project = app.data.projects.find((p) => p.id === projectId);
  if (!project) return;
  const form = $('#scene-form');
  form.reset();
  form.dataset.project = projectId;
  $('#scene-dialog-project').textContent = `${project.title} · 장면 ${project.scenes.length + 1} (앞 장면 끝 ${S.totalDuration(project)}초부터 시작)`;
  $('#scene-dialog').showModal();
}

$('#project-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const title = String(fd.get('title') || '').trim();
  if (!title) return;
  app.data = S.addProject(app.data, {
    title,
    format: fd.get('format'),
    character: fd.get('character'),
    deviceId: fd.get('deviceId'),
    status: fd.get('status'),
    date: fd.get('date'),
    topic: fd.get('topic'),
    notes: fd.get('notes'),
  });
  const created = app.data.projects[0];
  if (created.deviceId) app.data = S.updateProject(app.data, created.id, { deviceId: created.deviceId });
  persist();
  renderAll();
  $('#project-dialog').close();
  toast('프로젝트를 추가했습니다');
});

$('#scene-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  const projectId = form.dataset.project;
  const fd = new FormData(form);
  app.data = S.addScene(app.data, projectId, {
    title: fd.get('title'),
    duration: fd.get('duration'),
    camera: fd.get('camera'),
    lighting: fd.get('lighting'),
    narration: fd.get('narration'),
    prompt: fd.get('prompt'),
  });
  persist();
  renderAll();
  $('#scene-dialog').close();
  toast('장면을 추가했습니다 · 프롬프트를 복사해 Flow에 붙여넣으세요');
});

/* ---------------- 내보내기 / 가져오기 / 초기화 ---------------- */

$('#btn-export').addEventListener('click', () => {
  const json = S.exportJSON(app.data);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  a.href = url;
  a.download = `ai-film-dashboard-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('JSON 파일로 내보냈습니다');
});

$('#btn-import').addEventListener('click', () => $('#import-file').click());

$('#import-file').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const next = S.parseImport(text);
    if (!confirm(`"${file.name}" 파일의 프로젝트 ${next.projects.length}개로 현재 상태를 바꿀까요?`)) return;
    app.data = next;
    persist();
    renderAll();
    toast('가져오기를 완료했습니다');
  } catch (err) {
    toast(err.message || '가져오지 못했습니다', 'error');
  }
});

$('#btn-reset').addEventListener('click', () => {
  if (!confirm('이 브라우저에 저장된 수정 내용을 모두 지우고 2026-12-02 기준 초기 데이터로 되돌릴까요?')) return;
  S.clearState(app.storage);
  app.data = S.seedState();
  app.date = S.ALL;
  app.topic = S.ALL;
  app.filter = 'all';
  persist();
  renderAll();
  toast('초기 데이터로 되돌렸습니다');
});

document.querySelectorAll('[data-close]').forEach((b) =>
  b.addEventListener('click', () => b.closest('dialog')?.close()),
);

document.querySelectorAll('dialog').forEach((d) =>
  d.addEventListener('click', (e) => {
    if (e.target === d) d.close();
  }),
);

/* ---------------- 시작 ---------------- */

function boot() {
  try {
    app.storage = window.localStorage;
    app.storage.getItem(S.STORAGE_KEY);
  } catch {
    app.storage = S.memoryStorage();
    toast('이 브라우저에서는 저장이 제한됩니다. JSON 내보내기로 보관하세요.', 'error');
  }
  app.data = S.loadState(app.storage);
  document.querySelector('[data-action="add-project"]')?.addEventListener('click', openProjectDialog);
  renderAll();
}

boot();

// 앱 테스트에서 쓰도록 노출 (읽기 전용)
window.__app = app;
