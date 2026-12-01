import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/store.js';

const seed = () => S.seedState();
const byId = (state, id) => state.projects.find((p) => p.id === id);
const planById = (state, id) => state.plans.find((p) => p.id === id);

test('초기 데이터: 서울 2099가 메인 활성 프로젝트이고 5장면(40초)을 가진다', () => {
  const s = seed();
  const main = byId(s, 'seoul-2099');
  assert.ok(main, '서울 2099 프로젝트가 있어야 한다');
  assert.equal(main.status, 'active');
  assert.equal(main.scenes.length, 5);
  assert.equal(main.deviceId, 'iphone');
  assert.equal(S.totalDuration(main), 40);
  assert.deepEqual(
    main.scenes.map((sc) => [sc.start, sc.end]),
    [
      [0, 8],
      [8, 16],
      [16, 24],
      [24, 32],
      [32, 40],
    ],
  );
  assert.match(main.scenes[4].title, /예고/);
  assert.equal(main.spec.episodes, 20);
  assert.equal(main.spec.runtimeSeconds, 40);
});

test('초기 데이터: 서울 2099 4장면 프롬프트가 16:9 시네마틱으로 시작한다', () => {
  const main = byId(seed(), 'seoul-2099');
  for (const scene of main.scenes.slice(0, 4)) {
    assert.ok(scene.prompt.length > 80, `${scene.title} 프롬프트가 충분히 길어야 한다`);
    assert.match(scene.prompt, /^Cinematic sci-fi film shot, 16:9\./);
  }
  assert.match(main.scenes[0].prompt, /Namsan Tower/);
  assert.match(main.scenes[3].prompt, /transmit button/);
  assert.equal(main.scenes[3].dialogue, '여기는 서울. 지금 듣고 있나요?');
  assert.equal(main.scenes[0].narration, '모든 통신이 끊긴 지 7년. 오늘 밤에도 아무 응답은 없었다.');
});

test('초기 데이터: 새벽 3시 마지막 버스 — 회사컴 트랙, 5장면(40초)', () => {
  const bus = byId(seed(), '3am-bus');
  assert.equal(bus.status, 'waiting');
  assert.equal(bus.deviceId, 'office');
  assert.equal(bus.scenes.length, 5);
  assert.equal(S.totalDuration(bus), 40);
  assert.match(bus.scenes[4].title, /예고/);
  assert.equal(bus.spec.episodes, 20);
  assert.equal(bus.scenes[3].dialogue, '');
  assert.equal(bus.scenes[2].dialogue, '저기… 종로3가 가나요?');
  assert.match(bus.scenes[0].prompt, /^Cinematic thriller film shot, 16:9\./);
  assert.match(bus.scenes[3].prompt, /shocked reflection/);
  assert.match(bus.character, /민재/);
});

test('초기 데이터: 12월 24일 서울의 종소리 — 집컴 트랙, 10부작 · 1회차 5장면', () => {
  const xmas = byId(seed(), 'xmas-bells');
  assert.equal(xmas.deviceId, 'home');
  assert.equal(xmas.scenes.length, 5);
  assert.equal(S.totalDuration(xmas), 40);
  assert.equal(xmas.episodes.length, 20);
  assert.equal(xmas.spec.episodes, 20);
  const stageCount = xmas.episodes.reduce((acc, e) => ({ ...acc, [e.stage]: (acc[e.stage] || 0) + 1 }), {});
  assert.deepEqual(stageCount, { 발단: 4, 전개: 8, 절정: 4, 파국: 4 });
  assert.match(xmas.episodes.find((e) => e.no === 16).title, /야근이라 못 갈 것 같아/);
  assert.match(xmas.episodes.find((e) => e.no === 20).title, /벤치/);
  for (const scene of xmas.scenes) {
    assert.match(scene.prompt, /^Cinematic realistic drama shot, 16:9\./);
    assert.ok(scene.prompt.length > 150);
  }
  assert.match(xmas.scenes[0].prompt, /Apgujeong Hyundai Department Store Christmas Village/);
  assert.match(xmas.scenes[1].prompt, /engagement rings/);
  assert.match(xmas.scenes[2].prompt, /velvet ring box/);
  assert.match(xmas.scenes[3].prompt, /phone to his ear/);
  assert.match(xmas.scenes[4].prompt, /walks away down the brightly lit Apgujeong street/);
  assert.match(xmas.format, /현실 드라마/);
  assert.match(xmas.character, /지훈/);
  assert.ok(!/판타지|바이올린|마법/.test(xmas.character + xmas.scenes.map((s) => s.prompt).join(' ')), '판타지 요소가 없어야 한다');
});

test('초기 데이터: Arrakis Prime은 보류 아카이브로 3/4 진행을 유지한다', () => {
  const a = byId(seed(), 'arrakis-prime');
  assert.equal(a.status, 'hold');
  assert.deepEqual(S.progress(a), { done: 3, total: 4, percent: 75 });
  assert.equal(a.scenes[3].status, 'pending');
  assert.equal(a.deviceId, '');
});

test('기획안: 세 작품 모두 제목·날짜(2026-12-02)를 가진다', () => {
  const s = seed();
  assert.equal(s.plans.length, 3);
  for (const plan of s.plans) {
    assert.equal(plan.date, '2026-12-02');
    assert.match(plan.title, /전체 기획안$/);
    assert.ok(plan.logline.length > 40);
    assert.match(plan.spec, /20부작/);
    assert.match(plan.spec, /1회 40초/);
  }
  for (const id of ['plan-seoul-2099', 'plan-3am-bus', 'plan-xmas-bells']) {
    assert.equal(planById(s, id).acts.length, 4);
    assert.deepEqual(planById(s, id).acts.map((a) => a.no), ['발단', '전개', '절정', id === 'plan-xmas-bells' ? '파국' : '결말']);
  }
  assert.deepEqual(s.plans.map((p) => p.id), ['plan-seoul-2099', 'plan-3am-bus', 'plan-xmas-bells']);
});

test('기획안: 3기기 배정이 기기 카드와 일치한다', () => {
  const s = seed();
  assert.equal(S.progress(byId(s, 'seoul-2099')).total, 5);
  assert.equal(planById(s, 'plan-seoul-2099').acts[0].deviceId, 'iphone');
  assert.equal(planById(s, 'plan-3am-bus').acts[0].deviceId, 'office');
  assert.equal(planById(s, 'plan-xmas-bells').acts[0].deviceId, 'home');
  const devices = Object.fromEntries(s.devices.map((d) => [d.id, d]));
  assert.equal(devices.iphone.projectId, 'seoul-2099');
  assert.equal(devices.office.projectId, '3am-bus');
  assert.equal(devices.home.projectId, 'xmas-bells');
});

test('기획안: 12월 24일은 발단 1~4 → 전개 5~12 → 절정 13~16 → 파국 17~20', () => {
  const plan = planById(seed(), 'plan-xmas-bells');
  assert.match(plan.overview, /판타지 요소 0%/);
  assert.match(plan.logline, /프러포즈/);
  assert.match(plan.acts[0].title, /1~4회/);
  assert.match(plan.acts[1].title, /5~12회/);
  assert.match(plan.acts[2].title, /13~16회/);
  assert.match(plan.acts[3].title, /17~20회/);
  assert.match(plan.acts[3].beats.join(' '), /벤치/);
});

test('기획안: 서울 2099 · 새벽 3시도 20회차 시놉시스를 가진다', () => {
  const s = seed();
  const seoul = planById(s, 'plan-seoul-2099');
  const bus = planById(s, 'plan-3am-bus');
  assert.match(seoul.acts[0].beats.join(' '), /모스 부호/);
  assert.match(seoul.acts[3].beats.join(' '), /지상 주파수/);
  assert.match(bus.overview, /범죄 스릴러/);
  assert.match(bus.acts[1].beats.join(' '), /시화 공단/);
  assert.match(bus.acts[3].beats.join(' '), /검거 속보/);
});

test('기기 트랙: 3기기 기본값 50크레딧', () => {
  const s = seed();
  assert.equal(s.devices.length, 3);
  for (const d of s.devices) assert.equal(d.credits, 50);
  assert.equal(s.devices.find((d) => d.id === 'iphone').resetAt, '2026-12-02T01:07');
});

test('초기 데이터에 이메일·비밀번호 같은 민감정보가 없다', () => {
  assert.deepEqual(S.findSensitiveLeaks(seed()), []);
});

test('progress는 완료 장면 수와 퍼센트를 계산한다', () => {
  const s = seed();
  const after = S.toggleScene(s, 'seoul-2099', 'seoul-2099-s1');
  assert.deepEqual(S.progress(byId(after, 'seoul-2099')), { done: 1, total: 5, percent: 20 });
});

test('toggleScene은 완료/대기를 오가며 원본을 바꾸지 않는다', () => {
  const s = seed();
  const before = s.projects[0].scenes[0].status;
  const toggled = S.toggleScene(s, 'seoul-2099', 'seoul-2099-s1');
  assert.notEqual(toggled.projects[0].scenes[0].status, before);
  assert.equal(s.projects[0].scenes[0].status, before, '원본 상태는 그대로여야 한다');
  const back = S.toggleScene(toggled, 'seoul-2099', 'seoul-2099-s1');
  assert.equal(back.projects[0].scenes[0].status, before);
});

test('setSceneField는 프롬프트·메모를 저장하고 알 수 없는 필드는 무시한다', () => {
  const s = seed();
  const next = S.setSceneField(s, '3am-bus', '3am-bus-s1', 'prompt', 'New prompt text');
  assert.equal(byId(next, '3am-bus').scenes[0].prompt, 'New prompt text');
  const ignored = S.setSceneField(next, '3am-bus', '3am-bus-s1', 'hacked', 'x');
  assert.equal(ignored, next);
});

test('addScene은 마지막 장면 끝에서 이어지는 시간으로 추가한다', () => {
  const s = seed();
  const next = S.addScene(s, 'xmas-bells', { title: '추가 장면', duration: 8, prompt: 'p' });
  const scenes = byId(next, 'xmas-bells').scenes;
  assert.equal(scenes.length, 6);
  assert.equal(scenes[5].start, 40);
  assert.equal(scenes[5].end, 48);
  assert.equal(scenes[5].status, 'pending');
});

test('removeScene은 지정한 장면만 지운다', () => {
  const s = seed();
  const next = S.removeScene(s, 'seoul-2099', 'seoul-2099-s2');
  const scenes = byId(next, 'seoul-2099').scenes;
  assert.equal(scenes.length, 4);
  assert.ok(!scenes.some((sc) => sc.id === 'seoul-2099-s2'));
});

test('addProject는 새 프로젝트를 맨 앞에 추가한다', () => {
  const s = seed();
  const next = S.addProject(s, { title: '새 영화', status: 'active', format: '9:16' });
  assert.equal(next.projects[0].title, '새 영화');
  assert.equal(next.projects[0].status, 'active');
  assert.equal(next.projects.length, s.projects.length + 1);
});

test('updateDevice는 별칭·크레딧·메모를 저장하고 크레딧을 0 미만으로 두지 않는다', () => {
  const s = seed();
  const next = S.updateDevice(s, 'iphone', { alias: '계정 A2', credits: '-10', memo: '메모' });
  const d = next.devices.find((x) => x.id === 'iphone');
  assert.equal(d.alias, '계정 A2');
  assert.equal(d.credits, 0);
  assert.equal(d.memo, '메모');
});

test('filterProjects: 대기 필터는 waiting과 hold를 함께 보여 준다', () => {
  const s = seed();
  const waiting = S.filterProjects(s, 'waiting');
  assert.ok(waiting.some((p) => p.id === 'arrakis-prime'));
  assert.ok(waiting.some((p) => p.id === '3am-bus'));
  assert.ok(waiting.every((p) => p.status === 'waiting' || p.status === 'hold'));
  assert.equal(S.filterProjects(s, 'active')[0].id, 'seoul-2099');
  assert.ok(S.filterProjects(s, 'done').every((p) => p.status === 'done'));
  assert.equal(S.countByFilter(s, 'all'), s.projects.length);
});

test('nextTask는 진행 중 프로젝트의 첫 미완료 장면을 알려 준다', () => {
  const t = S.nextTask(seed());
  assert.equal(t.project.id, 'seoul-2099');
  assert.equal(t.scene.id, 'seoul-2099-s1');
  assert.equal(t.stage, 'scene');
});

test('연재 규격: 세 작품 모두 10부작 · 회당 40초 · 5장면', () => {
  const s = seed();
  for (const id of ['seoul-2099', '3am-bus', 'xmas-bells']) {
    const p = byId(s, id);
    assert.equal(p.spec.episodes, 20, `${id} 20부작`);
    assert.equal(p.spec.runtimeSeconds, 40, `${id} 회당 40초`);
    assert.equal(p.spec.scenesPerEpisode, 5, `${id} 5장면`);
    assert.equal(p.spec.clipSeconds, 8, `${id} 8초 클립`);
    assert.equal(p.spec.creditsPerDay, 50, `${id} 일 50크레딧`);
  }
  assert.equal(S.SERIES_SPEC.totalSeconds, 800);
  assert.match(S.SERIES_SPEC.label, /총 20부작 · 1회 40초 \(8초 × 5장면 \/ 일 50크레딧\)/);
});

test('nextTask: 모든 장면이 끝나면 조립 단계로 넘어간다', () => {
  let s = seed();
  for (const scene of byId(s, 'seoul-2099').scenes) s = S.toggleScene(s, 'seoul-2099', scene.id);
  const t = S.nextTask(s);
  assert.equal(t.stage, 'assemble');
  assert.equal(t.scene, null);
});

test('저장·불러오기: 수정 내용이 그대로 살아난다', () => {
  const storage = S.memoryStorage();
  let s = seed();
  s = S.setSceneField(s, 'seoul-2099', 'seoul-2099-s1', 'prompt', '수정된 프롬프트');
  s = S.toggleScene(s, 'seoul-2099', 'seoul-2099-s1');
  s = S.updateDevice(s, 'office', { credits: 47 });
  assert.equal(S.saveState(s, storage), true);

  const loaded = S.loadState(storage);
  assert.equal(loaded.projects[0].scenes[0].prompt, '수정된 프롬프트');
  assert.equal(loaded.projects[0].scenes[0].status, 'done');
  assert.equal(loaded.devices.find((d) => d.id === 'office').credits, 47);
  assert.equal(loaded.plans.length, 3);
});

test('불러오기: 저장본이 깨져 있으면 초기 데이터로 돌아간다', () => {
  const storage = S.memoryStorage({ [S.STORAGE_KEY]: '{broken' });
  assert.equal(S.loadState(storage).projects.length, seed().projects.length);
});

test('mergeSeed: 저장본에 없는 시드 프로젝트·기획안만 채워 넣는다', () => {
  const saved = seed();
  saved.projects = saved.projects.filter((p) => p.id !== 'xmas-bells');
  saved.plans = saved.plans.filter((p) => p.id !== 'plan-xmas-bells');
  const merged = S.mergeSeed(saved);
  assert.ok(merged.projects.some((p) => p.id === 'xmas-bells'));
  assert.ok(merged.plans.some((p) => p.id === 'plan-xmas-bells'));
  assert.equal(merged.projects.filter((p) => p.id === 'seoul-2099').length, 1);
});

test('JSON 내보내기 → 가져오기 왕복이 같다', () => {
  let s = seed();
  s = S.addScene(s, 'seoul-2099', { title: '장면 5', prompt: 'p5' });
  const back = S.parseImport(S.exportJSON(s));
  assert.equal(back.projects.length, s.projects.length);
  assert.equal(byId(back, 'seoul-2099').scenes.length, 6);
  assert.equal(back.plans.length, 3);
  assert.equal(back.devices.length, 3);
});

test('가져오기: 형식이 틀리면 이유를 알려 주며 거부한다', () => {
  assert.throws(() => S.parseImport('not json'), /JSON/);
  assert.throws(() => S.parseImport('{"foo":1}'), /projects/);
});

test('normalize는 잘못된 상태값과 숫자를 보정한다', () => {
  const n = S.normalize({
    projects: [{ title: 'T', status: '??', scenes: [{ title: 'S', start: '-5', end: 'x', status: '??' }] }],
    devices: [],
  });
  assert.equal(n.projects[0].status, 'waiting');
  assert.equal(n.projects[0].scenes[0].start, 0);
  assert.equal(n.projects[0].scenes[0].status, 'pending');
  assert.equal(n.devices.length, 3, '기기가 없으면 시드 기기로 채운다');
  assert.equal(n.plans.length, 3, '기획안이 없으면 시드 기획안으로 채운다');
});

test('timecode는 분:초 형태로 보여 준다', () => {
  assert.equal(S.timecode({ start: 0, end: 8 }), '0:00–0:08');
  assert.equal(S.timecode({ start: 24, end: 32 }), '0:24–0:32');
});
