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

/* ---- 2026-12-03 추가: 《압구정의 작은 손님》 · 《매트릭스: 코드의 귀환》 ---- */

test('압구정의 작은 손님: 40초 단편 5장면 · 고정 캐릭터 3명', () => {
  const p = byId(seed(), 'apgujeong-guest');
  assert.ok(p, '압구정의 작은 손님 프로젝트가 있어야 한다');
  assert.equal(p.status, 'waiting');
  assert.equal(p.kind, 'film');
  assert.equal(p.scenes.length, 5);
  assert.equal(S.totalDuration(p), 40);
  assert.deepEqual(
    p.scenes.map((s) => [s.start, s.end]),
    [[0, 8], [8, 16], [16, 24], [24, 32], [32, 40]],
  );
  assert.equal(p.spec.episodes, 1);
  assert.match(p.spec.label, /단편 40초/);
  assert.match(p.format, /힐링 드라마/);
  assert.match(p.character, /도현/);
  assert.match(p.character, /뭉치/);
  assert.match(p.character, /수진/);
});

test('압구정의 작은 손님: 한국어 나레이션·대사가 전달한 그대로다', () => {
  const scenes = byId(seed(), 'apgujeong-guest').scenes;
  assert.equal(scenes[0].narration, '크리스마스이브 밤, 누구보다 혼자였던 내 앞에 작은 손님이 찾아왔다.');
  assert.equal(scenes[1].dialogue, '어휴… 집이 삼성역 쪽이네. 일단 가자, 나도 그쪽이야.');
  assert.equal(scenes[2].narration, '차가웠던 겨울 바람 사이로, 이상하게 마음이 조금씩 풀렸다.');
  assert.equal(scenes[3].dialogue, '뭉치야! 정말 감사합니다… 혹시 괜찮으시면 따뜻한 차 한 잔 하실래요?');
  assert.equal(scenes[4].narration, '그날 밤, 나에게도 조금 늦은 크리스마스 선물이 도착했다.');
  for (const scene of scenes) {
    assert.ok(scene.prompt.length > 120, `${scene.title} 프롬프트가 충분히 길어야 한다`);
    assert.match(scene.prompt, /16:9/);
    assert.match(scene.prompt, /(Dohyun|Mungchi|Sujin)/);
  }
  assert.match(scenes[0].prompt, /Apgujeong Hyundai Department Store Christmas Village/);
  assert.match(scenes[2].prompt, /Starfield Library/);
});

test('압구정의 작은 손님: 캐릭터셋 3명이 이름·외형·영문 프롬프트를 가진다', () => {
  const p = byId(seed(), 'apgujeong-guest');
  assert.equal(p.characters.length, 3);
  assert.deepEqual(p.characters.map((c) => c.name), ['도현', '뭉치', '수진']);
  for (const c of p.characters) {
    assert.ok(c.role.length > 5);
    assert.ok(c.look.length > 3);
    assert.match(c.prompt, /reference sheet/i);
    assert.match(c.prompt, /photorealistic/);
  }
  assert.match(p.characters[0].prompt, /Dohyun/);
  assert.match(p.characters[0].prompt, /dark gray wool coat/);
  assert.match(p.characters[1].prompt, /cream-colored Pomeranian/);
  assert.match(p.characters[1].prompt, /red plaid collar/);
  assert.match(p.characters[2].prompt, /ivory long puffer coat/);
});

test('매트릭스 코드의 귀환: 1회차 40초 5장면 · 4인 캐릭터셋', () => {
  const p = byId(seed(), 'matrix-code-return');
  assert.ok(p, '매트릭스: 코드의 귀환 프로젝트가 있어야 한다');
  assert.equal(p.status, 'waiting');
  assert.equal(p.scenes.length, 5);
  assert.equal(S.totalDuration(p), 40);
  assert.equal(p.spec.episodes, 20);
  assert.match(p.spec.label, /1회차 40초/);
  assert.match(p.spec.label, /20부작 연재 예정/);
  assert.equal(p.episodes.length, 0, '20부작 회차 시놉시스는 아직 없으므로 비어 있어야 한다');
  assert.match(p.format, /사이버펑크 SF 액션/);
  assert.equal(p.characters.length, 4);
  assert.deepEqual(p.characters.map((c) => c.name), [
    '네오 (Neo)',
    '모피어스 (Morpheus)',
    '트리니티 (Trinity)',
    '스미스 요원 (Agent Smith)',
  ]);
});

test('매트릭스 코드의 귀환: 나레이션·대사와 Flow 프롬프트가 전달한 그대로다', () => {
  const scenes = byId(seed(), 'matrix-code-return').scenes;
  assert.equal(scenes[0].narration, '끝났다고 믿었던 그날 이후, 멈췄던 코드가 다시 움직이기 시작했다.');
  assert.equal(scenes[1].dialogue, '드디어 돌아왔군. 이번엔 시스템도 막지 못해.');
  assert.equal(scenes[2].dialogue, '미스터 앤더슨… 또 만났군요. 이번엔 끝을 보죠.');
  assert.equal(scenes[3].dialogue, '네오…? 정말 당신이야?');
  assert.equal(scenes[4].narration, '전쟁은 아직 끝나지 않았다. 그가 돌아왔다.');
  const joined = scenes.map((s) => s.prompt).join(' ');
  assert.match(joined, /neon green tint/);
  assert.match(joined, /Morpheus/);
  assert.match(joined, /Agent Smith/);
  assert.match(joined, /Trinity/);
  assert.match(joined, /Neo/);
  assert.ok(!/\(Neo\)|\(Trinity\)|\(Morpheus\)|\(Agent Smith\)/.test(joined), '장면 프롬프트는 이름만으로 지칭해야 한다');
  for (const scene of scenes) assert.match(scene.prompt, /16:9/);
});

test('매트릭스: 4인 캐릭터셋 영문 프롬프트에 의상·소품이 들어 있다', () => {
  const chars = byId(seed(), 'matrix-code-return').characters;
  assert.match(chars[0].prompt, /black wool trench coat/);
  assert.match(chars[0].prompt, /rectangular sunglasses/);
  assert.match(chars[1].prompt, /round rimless clip-on sunglasses/);
  assert.match(chars[1].prompt, /crocodile-leather long coat/);
  assert.match(chars[2].prompt, /leather biker jacket/);
  assert.match(chars[2].prompt, /slicked-back/);
  assert.match(chars[3].prompt, /tailored charcoal-black two-piece suit/);
  assert.match(chars[3].prompt, /rectangular black sunglasses/);
  for (const c of chars) {
    assert.match(c.prompt, /Front, side, and full-body|Three-quarter front/);
    assert.match(c.prompt, /dark charcoal studio background/);
  }
});

test('기존 3트랙과 Arrakis 보류 아카이브는 새 작품 추가 후에도 그대로다', () => {
  const s = seed();
  const ids = s.projects.map((p) => p.id);
  for (const id of ['seoul-2099', '3am-bus', 'xmas-bells', 'arrakis-prime', 'apgujeong-guest', 'matrix-code-return']) {
    assert.ok(ids.includes(id), `${id} 가 있어야 한다`);
  }
  assert.equal(byId(s, 'seoul-2099').status, 'active');
  assert.equal(byId(s, 'seoul-2099').scenes.length, 5);
  assert.equal(byId(s, '3am-bus').deviceId, 'office');
  assert.equal(byId(s, 'xmas-bells').deviceId, 'home');
  assert.equal(byId(s, 'xmas-bells').scenes[0].dialogue ?? '', '');
  assert.equal(byId(s, 'arrakis-prime').status, 'hold');
  assert.deepEqual(S.progress(byId(s, 'arrakis-prime')), { done: 3, total: 4, percent: 75 });
  assert.equal(byId(s, 'apgujeong-guest').deviceId, '', '집컴 배정은 아직 바꾸지 않는다');
  assert.equal(s.devices.length, 3);
  assert.equal(s.devices.find((d) => d.id === 'home').projectId, 'xmas-bells');
});

test('mergeSeed: 저장본에 없는 새 작품 2편만 채워 넣는다', () => {
  const saved = seed();
  saved.projects = saved.projects.filter((p) => !['apgujeong-guest', 'matrix-code-return'].includes(p.id));
  const merged = S.mergeSeed(saved);
  assert.ok(merged.projects.some((p) => p.id === 'apgujeong-guest'));
  assert.ok(merged.projects.some((p) => p.id === 'matrix-code-return'));
  assert.equal(merged.projects.filter((p) => p.id === 'seoul-2099').length, 1);
  assert.equal(merged.projects.length, saved.projects.length + 2);
});

test('setCharacterField는 캐릭터셋 프롬프트만 고치고 원본을 바꾸지 않는다', () => {
  const s = seed();
  const next = S.setCharacterField(s, 'matrix-code-return', 0, 'prompt', 'EDITED NEO SHEET');
  assert.equal(byId(next, 'matrix-code-return').characters[0].prompt, 'EDITED NEO SHEET');
  assert.match(byId(s, 'matrix-code-return').characters[0].prompt, /reference sheet/);
  assert.match(byId(next, 'matrix-code-return').characters[1].prompt, /Morpheus/);
  assert.equal(S.setCharacterField(next, 'matrix-code-return', 0, 'hacked', 'x'), next);
  assert.equal(S.setCharacterField(next, 'matrix-code-return', 9, 'prompt', 'x'), next);
});

test('characterSheetText는 4인 캐릭터셋을 한 덩어리로 묶는다', () => {
  const p = byId(seed(), 'matrix-code-return');
  const text = S.characterSheetText(p);
  assert.match(text, /^1\. 네오 \(Neo\)/);
  assert.match(text, /4\. 스미스 요원 \(Agent Smith\)/);
  assert.equal(text.split('\n\n').length, 4);
  assert.equal(S.characterSheetText({}), '');
});

test('저장·불러오기: 캐릭터셋과 새 작품이 왕복해도 남는다', () => {
  const storage = S.memoryStorage();
  let s = seed();
  s = S.setCharacterField(s, 'apgujeong-guest', 1, 'prompt', 'MUNGCHI EDIT');
  s = S.toggleScene(s, 'apgujeong-guest', 'apgujeong-guest-s1');
  assert.equal(S.saveState(s, storage), true);
  const loaded = S.loadState(storage);
  const p = byId(loaded, 'apgujeong-guest');
  assert.equal(p.characters[1].prompt, 'MUNGCHI EDIT');
  assert.equal(p.scenes[0].status, 'done');
  assert.equal(byId(loaded, 'matrix-code-return').characters.length, 4);
  assert.equal(loaded.plans.length, 3);
  assert.deepEqual(S.findSensitiveLeaks(loaded), []);
});

/* ---- 2026-12-08 추가: 날짜별 · 주제별 분류 (스토리보드 보관함) ---- */

const scenes5 = (prefix) =>
  [0, 1, 2, 3, 4].map((i) => ({
    title: `${prefix} 장면 ${i + 1}`,
    start: i * 8,
    end: (i + 1) * 8,
    prompt: `Cinematic 16:9 prompt ${i + 1}`,
    status: 'pending',
  }));

test('분류: 초기 데이터의 작품마다 제작 날짜와 주제가 있다', () => {
  const s = seed();
  const topics = Object.fromEntries(s.projects.map((p) => [p.id, p.topic]));
  const dates = Object.fromEntries(s.projects.map((p) => [p.id, p.date]));
  assert.equal(topics['seoul-2099'], 'SF 미스터리');
  assert.equal(topics['3am-bus'], '범죄 스릴러');
  assert.equal(topics['xmas-bells'], '크리스마스 드라마');
  assert.equal(topics['apgujeong-guest'], '크리스마스 드라마');
  assert.equal(topics['matrix-code-return'], '사이버펑크 SF');
  assert.equal(dates['seoul-2099'], '2026-12-02');
  assert.equal(dates['apgujeong-guest'], '2026-12-03', '12-03 추가 작품은 12-03으로 남는다');
  assert.equal(dates['matrix-code-return'], '2026-12-03');
  for (const p of s.projects) assert.ok(p.topic, `${p.id} 주제가 있어야 한다`);
});

test('분류: 스토리보드 목록은 1회차(project.scenes)와 추가 회차를 함께 돌려준다', () => {
  const s = seed();
  const seoul = byId(s, 'seoul-2099');
  const list = S.storyboardsOf(seoul);
  assert.equal(list.length, 5, '1회차(project.scenes) + 시드 2·3·4·5회차');
  assert.equal(list[0].id, 'seoul-2099-sb1');
  assert.equal(list[0].no, 1);
  assert.equal(list[0].primary, true);
  assert.equal(list[0].date, '2026-12-02');
  assert.equal(list[0].topic, 'SF 미스터리');
  assert.equal(list[0].projectTitle, '서울 2099: 마지막 전파');
  assert.match(list[0].title, /^1회차 · 대단절 7년 후/);
  assert.equal(list[0].scenes.length, 5);
  assert.equal(list[1].no, 2);
  assert.equal(list[1].date, '2026-12-09');
  assert.equal(list[1].primary, false);
  assert.equal(list[2].no, 3);
  assert.equal(list[2].date, '2026-12-10');
  assert.equal(list[3].no, 4);
  assert.equal(list[3].date, '2026-12-11');
  assert.equal(list[4].no, 5);
  assert.equal(list[4].date, '2026-12-12');
  assert.equal(list[4].primary, false);

  const withEp6 = S.addStoryboard(s, 'seoul-2099', { no: 6, date: '2026-12-13', scenes: scenes5('e6') });
  const six = S.storyboardsOf(byId(withEp6, 'seoul-2099'));
  assert.equal(six.length, 6);
  assert.equal(six[5].no, 6);
  assert.equal(six[5].date, '2026-12-13');
  assert.equal(six[5].primary, false);
  assert.deepEqual(
    S.storyboardStats(six[5]),
    { scenes: 5, done: 0, seconds: 40, percent: 0 },
  );

  const all = S.allStoryboards(seed());
  assert.equal(all.length, 18, '장면이 있는 6작품의 1회차 6편 + 12-09·12-10·12-11·12-12 각 3편');
  assert.equal(all.filter((sb) => sb.date === '2026-12-03').length, 2);
  assert.equal(all.filter((sb) => sb.date === '2026-12-02').length, 4);
  assert.equal(all.filter((sb) => sb.date === '2026-12-09').length, 3);
  assert.equal(all.filter((sb) => sb.date === '2026-12-10').length, 3);
  assert.equal(all.filter((sb) => sb.date === '2026-12-11').length, 3);
  assert.equal(all.filter((sb) => sb.date === '2026-12-12').length, 3);
  assert.equal(all[0].date, '2026-12-12', '최신 날짜가 먼저 온다');
});

test('분류: 날짜별 그룹은 최신 날짜 먼저, 주제별 그룹은 편수 많은 순', () => {
  let s = seed();
  s = S.addStoryboard(s, 'seoul-2099', { no: 4, date: '2026-12-05', topic: 'SF 미스터리', scenes: scenes5('a') });
  s = S.addStoryboard(s, '3am-bus', { no: 4, date: '2026-12-05', topic: '범죄 스릴러', scenes: scenes5('b') });
  s = S.addStoryboard(s, 'xmas-bells', { no: 4, date: '2026-12-05', topic: '크리스마스 드라마', scenes: scenes5('c') });

  const all = S.allStoryboards(s);
  const byDate = S.groupStoryboards(all, 'date');
  assert.equal(byDate[0].key, '2026-12-12');
  assert.equal(byDate[0].count, 3);
  assert.equal(byDate[1].key, '2026-12-11');
  assert.equal(byDate[1].count, 3);
  assert.equal(byDate[2].key, '2026-12-10');
  assert.equal(byDate[2].count, 3);
  assert.equal(byDate[3].key, '2026-12-09');
  assert.equal(byDate[3].count, 3);
  assert.equal(byDate[4].key, '2026-12-05');
  assert.equal(byDate[4].count, 3);
  assert.match(byDate[4].label, /^2026-12-05 \(/);
  assert.equal(byDate[5].key, '2026-12-03');
  assert.equal(byDate[byDate.length - 1].key, '2026-12-02');

  const byTopic = S.groupStoryboards(all, 'topic');
  assert.equal(byTopic[0].label, '크리스마스 드라마');
  assert.equal(byTopic[0].count, 7);
  for (let i = 1; i < byTopic.length; i += 1) assert.ok(byTopic[i - 1].count >= byTopic[i].count);

  const flat = S.groupStoryboards(all, 'all');
  assert.equal(flat.length, 1);
  assert.equal(flat[0].count, all.length);
});

test('분류: 날짜 칩·주제 칩은 최신 날짜·많은 편수 순으로 개수를 센다', () => {
  let s = seed();
  s = S.addStoryboard(s, 'seoul-2099', { no: 4, date: '2026-12-05', topic: 'SF 미스터리', scenes: scenes5('a') });
  const all = S.allStoryboards(s);

  const dates = S.facetDates(all);
  assert.deepEqual(dates[0], { value: '2026-12-12', count: 3 });
  assert.deepEqual(dates[1], { value: '2026-12-11', count: 3 });
  assert.deepEqual(dates[2], { value: '2026-12-10', count: 3 });
  assert.deepEqual(dates[3], { value: '2026-12-09', count: 3 });
  assert.deepEqual(dates[4], { value: '2026-12-05', count: 1 });
  assert.deepEqual(dates[5], { value: '2026-12-03', count: 2 });
  assert.deepEqual(dates[6], { value: '2026-12-02', count: 4 });

  const topics = S.facetTopics(all);
  for (let i = 1; i < topics.length; i += 1) assert.ok(topics[i - 1].count >= topics[i].count);
  assert.equal(topics.reduce((sum, t) => sum + t.count, 0), all.length);
  assert.equal(topics.find((t) => t.value === '크리스마스 드라마').count, 6);
  assert.equal(topics.find((t) => t.value === 'SF 미스터리').count, 6);
});

test('분류: 날짜·주제 필터로 원하는 스토리보드만 모은다', () => {
  const all = S.allStoryboards(seed());
  const only03 = S.filterStoryboards(all, { date: '2026-12-03' });
  assert.equal(only03.length, 2);
  assert.ok(only03.every((sb) => sb.date === '2026-12-03'));

  const xmas = S.filterStoryboards(all, { topic: '크리스마스 드라마' });
  assert.equal(xmas.length, 6, '《12월 24일》 1·2·3·4·5회차 + 《압구정의 작은 손님》');
  assert.deepEqual(
    xmas.map((sb) => sb.projectId).sort(),
    ['apgujeong-guest', 'xmas-bells', 'xmas-bells', 'xmas-bells', 'xmas-bells', 'xmas-bells'],
  );

  const both = S.filterStoryboards(all, { date: '2026-12-03', topic: '사이버펑크 SF' });
  assert.equal(both.length, 1);
  assert.equal(both[0].projectId, 'matrix-code-return');

  assert.equal(S.filterStoryboards(all, { date: '2026-12-31' }).length, 0);
  assert.equal(S.filterStoryboards(all, {}).length, all.length);
  assert.equal(S.filterStoryboards(all, { date: S.ALL, topic: S.ALL }).length, all.length);
});

test('분류: 작품 카드도 날짜·주제 또는 소속 스토리보드로 걸러진다', () => {
  const s = seed();
  const shorts = S.filterProjects(s, 'all', { date: S.ALL, topic: '숏폼' });
  assert.deepEqual(
    shorts.map((p) => p.id).sort(),
    ['byeok-tree-shorts', 'styrofoam-cones-shorts', 'yearend-tax-shorts'],
  );
  const day03 = S.filterProjects(s, 'all', { date: '2026-12-03', topic: S.ALL });
  assert.deepEqual(day03.map((p) => p.id).sort(), ['apgujeong-guest', 'matrix-code-return']);
  assert.equal(S.countByFilter(s, 'all', { date: S.ALL, topic: S.ALL }), s.projects.length);

  const withEp2 = S.addStoryboard(s, 'seoul-2099', { no: 2, date: '2026-12-06', scenes: scenes5('e2') });
  const day06 = S.filterProjects(withEp2, 'all', { date: '2026-12-06', topic: S.ALL });
  assert.deepEqual(day06.map((p) => p.id), ['seoul-2099'], '작품 날짜는 12-02여도 12-06 회차가 있으면 보인다');
});

test('addStoryboard: 새 회차를 저장하고 날짜·주제를 작품에서 물려받는다', () => {
  const s = seed();
  const next = S.addStoryboard(s, '3am-bus', { no: 6, title: '6회차 · 시화 공단 방면', scenes: scenes5('e6') });
  const p = byId(next, '3am-bus');
  assert.equal(p.storyboards.length, 5, '시드 2·3·4·5회차 + 새 6회차');
  const sb = p.storyboards.find((x) => x.no === 6);
  assert.equal(sb.title, '6회차 · 시화 공단 방면');
  assert.equal(sb.date, '2026-12-02', '날짜를 비우면 작품 제작일을 물려받는다');
  assert.equal(sb.topic, '범죄 스릴러');
  assert.equal(sb.scenes.length, 5);
  assert.equal(sb.scenes[0].start, 0);
  assert.equal(sb.scenes[4].end, 40);
  assert.equal(byId(s, '3am-bus').storyboards.length, 4, '원본은 그대로다');

  const twice = S.addStoryboard(next, '3am-bus', { scenes: scenes5('e7') });
  assert.deepEqual(byId(twice, '3am-bus').storyboards.map((x) => x.no), [2, 3, 4, 5, 6, 7]);
  assert.equal(S.addStoryboard(s, 'no-such-project', {}), s);
});

test('setStoryboardField: 1회차는 작품 분류를, 추가 회차는 그 스토리보드를 고친다', () => {
  let s = seed();
  s = S.setStoryboardField(s, 'apgujeong-guest', 'apgujeong-guest-sb1', 'topic', '크리스마스 힐링');
  assert.equal(byId(s, 'apgujeong-guest').topic, '크리스마스 힐링');
  s = S.setStoryboardField(s, 'apgujeong-guest', 'apgujeong-guest-sb1', 'date', '2026.12.4');
  assert.equal(byId(s, 'apgujeong-guest').date, '2026-12-04');

  const added = S.addStoryboard(s, 'apgujeong-guest', { no: 2, scenes: scenes5('e2') });
  const sbId = byId(added, 'apgujeong-guest').storyboards[0].id;
  const edited = S.setStoryboardField(added, 'apgujeong-guest', sbId, 'date', '2026-12-09');
  const p = byId(edited, 'apgujeong-guest');
  assert.equal(p.storyboards[0].date, '2026-12-09');
  assert.equal(p.date, '2026-12-04', '작품 날짜는 그대로');
  const topicEdit = S.setStoryboardField(edited, 'apgujeong-guest', sbId, 'topic', '가족 드라마');
  assert.equal(byId(topicEdit, 'apgujeong-guest').storyboards[0].topic, '가족 드라마');

  assert.equal(S.setStoryboardField(edited, 'apgujeong-guest', sbId, 'hacked', 'x'), edited);
  assert.equal(S.setStoryboardField(edited, 'apgujeong-guest', 'missing', 'topic', 'x'), edited);
});

test('normalizeDate: 점·슬래시·시간이 붙은 표기도 YYYY-MM-DD로 맞춘다', () => {
  assert.equal(S.normalizeDate('2026-12-03'), '2026-12-03');
  assert.equal(S.normalizeDate('2026.12.3'), '2026-12-03');
  assert.equal(S.normalizeDate('2026/12/03'), '2026-12-03');
  assert.equal(S.normalizeDate('2026-12-03T10:00:00+09:00'), '2026-12-03');
  assert.equal(S.normalizeDate(' 2026-1-9 '), '2026-01-09');
  assert.equal(S.normalizeDate(''), '');
  assert.equal(S.normalizeDate('12월 3일'), '');
  assert.equal(S.normalizeDate('2026-13-03'), '');
  assert.equal(S.dateLabel('2026-12-02'), '2026-12-02 (수)');
  assert.equal(S.dateLabel('2026-12-03'), '2026-12-03 (목)');
  assert.equal(S.dateLabel(''), '날짜 미지정');
  assert.match(S.todayStamp(new Date(2026, 11, 8)), /^2026-12-0[78]$/);
});

test('mergeSeed: 저장본에 없는 날짜·주제·추가 스토리보드를 시드에서 채운다', () => {
  // 시드에 2회차가 추가된 상황을 만들고, 옛 저장본(분류 없음)을 병합한다.
  const seeded = S.addStoryboard(seed(), 'seoul-2099', {
    no: 2,
    date: '2026-12-04',
    topic: 'SF 미스터리',
    title: '2회차 · 첫 인간 음성',
    scenes: scenes5('e2'),
  });
  const saved = seed();
  for (const p of saved.projects) {
    delete p.date;
    delete p.topic;
    delete p.storyboards;
  }
  saved.projects = saved.projects.filter((p) => p.id !== 'xmas-bells');

  const merged = S.mergeSeed(saved, seeded);
  const seoul = byId(merged, 'seoul-2099');
  assert.equal(seoul.date, '2026-12-02', '비어 있던 날짜를 시드에서 채운다');
  assert.equal(seoul.topic, 'SF 미스터리');
  assert.equal(seoul.storyboards.length, 5, '시드 2·3·4·5회차 + 주입한 2회차');
  assert.ok(seoul.storyboards.some((sb) => sb.no === 2));
  assert.ok(seoul.storyboards.some((sb) => sb.no === 3));
  assert.ok(merged.projects.some((p) => p.id === 'xmas-bells'));
  assert.equal(merged.projects.filter((p) => p.id === 'seoul-2099').length, 1);

  // 사용자가 고친 분류는 시드가 덮어쓰지 않는다.
  const mine = seed();
  byId(mine, 'seoul-2099').topic = '내가 고친 주제';
  byId(mine, 'seoul-2099').date = '2026-11-30';
  const kept = byId(S.mergeSeed(mine, seeded), 'seoul-2099');
  assert.equal(kept.topic, '내가 고친 주제');
  assert.equal(kept.date, '2026-11-30');
});

test('분류: JSON 내보내기 → 가져오기 왕복에도 추가 회차와 날짜·주제가 남는다', () => {
  let s = seed();
  s = S.addStoryboard(s, 'matrix-code-return', {
    no: 2,
    date: '2026-12-07',
    topic: '사이버펑크 SF',
    title: '2회차 · 시스템의 균열',
    scenes: scenes5('e2'),
  });
  const back = S.parseImport(S.exportJSON(s));
  const p = byId(back, 'matrix-code-return');
  assert.equal(p.date, '2026-12-03');
  assert.equal(p.topic, '사이버펑크 SF');
  assert.equal(p.storyboards.length, 1);
  assert.equal(p.storyboards[0].date, '2026-12-07');
  assert.equal(p.storyboards[0].scenes.length, 5);
  assert.equal(S.allStoryboards(back).filter((sb) => sb.projectId === 'matrix-code-return').length, 2);
  assert.deepEqual(S.findSensitiveLeaks(back), []);
});

/* ---- 2026-12-09 추가: 매일 3편 루틴 1회차(2회차 스토리보드 3편) ---- */

test('12-09 제작: 메인 3트랙에 2회차 스토리보드가 날짜·주제와 함께 들어 있다', () => {
  const s = seed();
  const expected = {
    'seoul-2099': { no: 2, topic: 'SF 미스터리', title: /^2회차 · 7년 전/ },
    '3am-bus': { no: 2, topic: '범죄 스릴러', title: /^2회차 · 서버실/ },
    'xmas-bells': { no: 2, topic: '크리스마스 드라마', title: /^2회차 · 조용히/ },
  };
  for (const [id, want] of Object.entries(expected)) {
    const p = byId(s, id);
    assert.equal(p.storyboards.length, 4, `${id} 2·3·4·5회차 각 1편`);
    const sb = p.storyboards.find((x) => x.no === want.no);
    assert.equal(sb.no, want.no);
    assert.equal(sb.date, '2026-12-09', `${id} 제작 날짜`);
    assert.equal(sb.topic, want.topic, `${id} 주제는 작품 분류를 따른다`);
    assert.match(sb.title, want.title);
    assert.ok(sb.summary.length > 30, `${id} 한 줄 줄거리`);
    assert.equal(sb.scenes.length, 5, `${id} 5장면`);
    assert.deepEqual(
      sb.scenes.map((sc) => [sc.start, sc.end]),
      [[0, 8], [8, 16], [16, 24], [24, 32], [32, 40]],
      `${id} 8초 × 5 = 40초`,
    );
    for (const sc of sb.scenes) {
      assert.ok(sc.title, `${id} 장면 제목`);
      assert.ok(sc.prompt.length > 150, `${id} ${sc.title} 프롬프트 길이`);
      assert.match(sc.prompt, /16:9/, `${id} ${sc.title} 화면비`);
      assert.match(sc.prompt, /photorealistic/i, `${id} ${sc.title} 포토리얼`);
      assert.match(sc.prompt, /8k/, `${id} ${sc.title} 8k`);
      assert.ok(sc.narration || sc.dialogue, `${id} ${sc.title} 한국어 나레이션/대사`);
      assert.equal(sc.status, 'pending');
    }
    assert.match(sb.scenes[4].title, /예고/, `${id} 5장면은 다음 화 예고`);
  }
});

test('12-09 제작: 고정 캐릭터 외형이 2회차 프롬프트에 그대로 유지된다', () => {
  const s = seed();
  const seoul = byId(s, 'seoul-2099').storyboards.find((x) => x.no === 2);
  const seoulText = seoul.scenes.map((sc) => sc.prompt).join(' ');
  assert.match(seoulText, /navy waterproof jacket/);
  assert.match(seoulText, /short black hair/);
  assert.match(seoulText, /slate-grey technician flight suit/);
  assert.equal(seoul.scenes[1].dialogue, '서연아, 내가 위에서 신호 보낼 때까지 절대 포기하지 마.');

  const bus = byId(s, '3am-bus').storyboards.find((x) => x.no === 2);
  const busText = bus.scenes.map((sc) => sc.prompt).join(' ');
  assert.match(busText, /dark charcoal wool coat/);
  assert.match(busText, /MINJAE\.K/);
  assert.match(busText, /12F-LEE/);
  assert.ok(!/마법|판타지|초능력/.test(bus.summary + busText), '판타지 요소가 없어야 한다');

  const xmas = byId(s, 'xmas-bells').storyboards.find((x) => x.no === 2);
  const xmasText = xmas.scenes.map((sc) => sc.prompt).join(' ');
  assert.match(xmasText, /cream knit sweater/);
  assert.match(xmasText, /camel wool coat/);
  assert.match(xmas.scenes[1].dialogue, /24일 저녁 7시, 두 명/);
  assert.ok(!/마법|판타지|유령/.test(xmas.summary + xmasText), '현실 드라마여야 한다');
});

test('12-09·12-10 제작: 보관함 날짜 그룹이 각 3편으로 생긴다', () => {
  const all = S.allStoryboards(seed());
  const day = S.filterStoryboards(all, { date: '2026-12-09' });
  assert.equal(day.length, 3);
  assert.deepEqual(day.map((sb) => sb.no), [2, 2, 2]);
  assert.deepEqual(day.map((sb) => sb.topic).sort(), ['SF 미스터리', '범죄 스릴러', '크리스마스 드라마']);
  const day10 = S.filterStoryboards(all, { date: '2026-12-10' });
  assert.equal(day10.length, 3);
  assert.deepEqual(day10.map((sb) => sb.no), [3, 3, 3]);
  const groups = S.groupStoryboards(all, 'date');
  assert.equal(groups[0].label, '2026-12-12 (토)');
  assert.equal(groups[0].count, 3);
  assert.equal(groups[1].label, '2026-12-11 (금)');
  assert.equal(groups[1].count, 3);
  assert.equal(groups[2].label, '2026-12-10 (목)');
  assert.equal(groups[2].count, 3);
  assert.equal(groups[3].label, '2026-12-09 (수)');
  assert.equal(groups[3].count, 3);
});

test('storyboardPromptText는 회차 프롬프트 5개를 차례대로 묶는다', () => {
  const sb = S.storyboardsOf(byId(seed(), '3am-bus'))[0];
  assert.equal(sb.no, 1);
  const text = S.storyboardPromptText(sb);
  assert.match(text, /^\[SC 01 · 새벽 3시의 정류장\]/);
  assert.match(text, /\[SC 05 · 예고 · 다음 화 연결\]/);
  assert.equal(text.split('\n\n').length, 5);
  assert.equal(S.storyboardPromptText({}), '');
});

test('분류: 스토리보드 id로 한 건을 찾고 없는 id는 null', () => {
  const s = seed();
  const sb = S.findStoryboard(s, 'xmas-bells', 'xmas-bells-sb1');
  assert.equal(sb.projectId, 'xmas-bells');
  assert.equal(sb.scenes.length, 5);
  assert.equal(S.findStoryboard(s, 'xmas-bells', 'nope'), null);
  assert.equal(S.findStoryboard(s, 'nope', 'nope'), null);
});

test('분류: 날짜가 없는 스토리보드는 정렬에서 맨 뒤로 간다', () => {
  const list = [
    { id: 'a', date: '', projectTitle: 'A', no: 1 },
    { id: 'b', date: '2026-12-02', projectTitle: 'B', no: 1 },
    { id: 'c', date: '2026-12-05', projectTitle: 'C', no: 1 },
  ];
  assert.deepEqual(S.sortStoryboards(list).map((x) => x.id), ['c', 'b', 'a']);
  assert.deepEqual(S.facetDates(list).map((d) => d.value), ['2026-12-05', '2026-12-02', '']);
});

/* ---- 2026-12-10 추가: 매일 3편 루틴 2회차(3회차 스토리보드 3편) ---- */

test('12-10 제작: 메인 3트랙에 3회차 스토리보드가 날짜·주제와 함께 들어 있다', () => {
  const s = seed();
  const expected = {
    'seoul-2099': { id: 'seoul-2099-ep3', topic: 'SF 미스터리', title: /^3회차 · 지하 통제실/ },
    '3am-bus': { id: '3am-bus-ep3', topic: '범죄 스릴러', title: /^3회차 · 우회하는 노선/ },
    'xmas-bells': { id: 'xmas-bells-ep3', topic: '크리스마스 드라마', title: /^3회차 · 코트 안주머니/ },
  };
  for (const [projectId, want] of Object.entries(expected)) {
    const sb = byId(s, projectId).storyboards.find((x) => x.no === 3);
    assert.ok(sb, `${projectId} 3회차가 있어야 한다`);
    assert.equal(sb.id, want.id);
    assert.equal(sb.date, '2026-12-10', `${projectId} 제작 날짜`);
    assert.equal(sb.topic, want.topic, `${projectId} 주제는 작품 분류를 따른다`);
    assert.match(sb.title, want.title);
    assert.ok(sb.summary.length > 30, `${projectId} 한 줄 줄거리`);
    assert.equal(sb.scenes.length, 5, `${projectId} 5장면`);
    assert.deepEqual(
      sb.scenes.map((sc) => [sc.start, sc.end]),
      [[0, 8], [8, 16], [16, 24], [24, 32], [32, 40]],
      `${projectId} 8초 × 5 = 40초`,
    );
    for (const sc of sb.scenes) {
      assert.ok(sc.title, `${projectId} 장면 제목`);
      assert.ok(sc.camera, `${projectId} ${sc.title} 카메라`);
      assert.ok(sc.lighting, `${projectId} ${sc.title} 조명`);
      assert.ok(sc.prompt.length > 150, `${projectId} ${sc.title} 프롬프트 길이`);
      assert.match(sc.prompt, /16:9/, `${projectId} ${sc.title} 화면비`);
      assert.match(sc.prompt, /photorealistic/i, `${projectId} ${sc.title} 포토리얼`);
      assert.match(sc.prompt, /8k/, `${projectId} ${sc.title} 8k`);
      assert.ok(sc.narration || sc.dialogue, `${projectId} ${sc.title} 한국어 나레이션/대사`);
      assert.equal(sc.status, 'pending');
    }
    assert.match(sb.scenes[4].title, /예고/, `${projectId} 5장면은 다음 화 예고`);
  }
});

test('12-10 제작: 3회차가 2회차 예고에서 자연스럽게 이어진다', () => {
  const s = seed();
  const ep2 = (id) => byId(s, id).storyboards.find((x) => x.no === 2);
  const ep3 = (id) => byId(s, id).storyboards.find((x) => x.no === 3);

  assert.match(ep3('seoul-2099').scenes[0].narration, /짧게, 길게, 짧게/);
  assert.match(ep2('seoul-2099').scenes[4].narration, /짧게, 길게, 짧게/);
  assert.match(ep3('seoul-2099').scenes[1].dialogue, /좌표/);

  assert.match(ep3('3am-bus').scenes[0].narration, /바로 뒤/);
  assert.match(ep2('3am-bus').scenes[4].narration, /일어섰다/);
  assert.match(ep3('3am-bus').scenes[4].title, /끊긴 신호/);

  assert.match(ep3('xmas-bells').scenes[2].dialogue, /늦을 수도/);
  assert.match(ep3('xmas-bells').scenes[4].narration, /다른 곳을 향해/);
});

test('12-10 제작: 고정 캐릭터 외형이 3회차 프롬프트에 그대로 유지된다', () => {
  const s = seed();
  const text = (id) => byId(s, id).storyboards.find((x) => x.no === 3).scenes.map((sc) => sc.prompt).join(' ');

  const seoul = text('seoul-2099');
  assert.match(seoul, /navy waterproof jacket/);
  assert.match(seoul, /short black hair/);
  assert.match(seoul, /Seoyeon/);

  const bus = text('3am-bus');
  assert.match(bus, /dark charcoal wool coat/);
  assert.match(bus, /Minjae/);
  assert.ok(!/마법|판타지|초능력|유령/.test(bus), '현실 범죄 스릴러여야 한다');

  const xmas = text('xmas-bells');
  assert.match(xmas, /camel wool coat/);
  assert.match(xmas, /Jihoon/);
  assert.match(xmas, /Sua/);
  assert.match(xmas, /Starfield Library/);
  assert.ok(!/마법|판타지|유령/.test(xmas), '현실 드라마여야 한다');
});

test('12-10 제작: 보관함에서 12-10 그룹 3편과 주제 칩·필터가 갱신된다', () => {
  const all = S.allStoryboards(seed());
  assert.equal(all.length, 18);
  const day = S.filterStoryboards(all, { date: '2026-12-10' });
  assert.equal(day.length, 3);
  assert.deepEqual(day.map((sb) => sb.no), [3, 3, 3]);
  assert.deepEqual(
    day.map((sb) => sb.topic).sort(),
    ['SF 미스터리', '범죄 스릴러', '크리스마스 드라마'],
  );
  const chips = S.facetDates(all);
  assert.deepEqual(chips[0], { value: '2026-12-12', count: 3 });
  assert.deepEqual(chips[1], { value: '2026-12-11', count: 3 });
  assert.deepEqual(chips[2], { value: '2026-12-10', count: 3 });
  const topics = Object.fromEntries(S.facetTopics(all).map((t) => [t.value, t.count]));
  assert.equal(topics['SF 미스터리'], 5);
  assert.equal(topics['범죄 스릴러'], 5);
  assert.equal(topics['크리스마스 드라마'], 6);
  const octXmas = S.filterStoryboards(all, { date: '2026-12-10', topic: '크리스마스 드라마' });
  assert.equal(octXmas.length, 1);
  assert.equal(octXmas[0].id, 'xmas-bells-ep3');
  assert.equal(S.findStoryboard(seed(), 'seoul-2099', 'seoul-2099-ep3').date, '2026-12-10');
});

/* ---- 2026-12-11 추가: 매일 3편 루틴 3회차(4회차 스토리보드 3편, 발단 마무리) ---- */

test('12-11 제작: 메인 3트랙에 4회차 스토리보드가 날짜·주제와 함께 들어 있다', () => {
  const s = seed();
  const expected = {
    'seoul-2099': { id: 'seoul-2099-ep4', topic: 'SF 미스터리', title: /^4회차 · 지하의 발신자/ },
    '3am-bus': { id: '3am-bus-ep4', topic: '범죄 스릴러', title: /^4회차 · 12층의 목소리/ },
    'xmas-bells': { id: 'xmas-bells-ep4', topic: '크리스마스 드라마', title: /^4회차 · 반차라는/ },
  };
  for (const [projectId, want] of Object.entries(expected)) {
    const sb = byId(s, projectId).storyboards.find((x) => x.no === 4);
    assert.ok(sb, `${projectId} 4회차가 있어야 한다`);
    assert.equal(sb.id, want.id);
    assert.equal(sb.date, '2026-12-11', `${projectId} 제작 날짜`);
    assert.equal(sb.topic, want.topic, `${projectId} 주제는 작품 분류를 따른다`);
    assert.match(sb.title, want.title);
    assert.ok(sb.summary.length > 30, `${projectId} 한 줄 줄거리`);
    assert.equal(sb.scenes.length, 5, `${projectId} 5장면`);
    assert.deepEqual(
      sb.scenes.map((sc) => [sc.start, sc.end]),
      [[0, 8], [8, 16], [16, 24], [24, 32], [32, 40]],
      `${projectId} 8초 × 5 = 40초`,
    );
    for (const sc of sb.scenes) {
      assert.ok(sc.title, `${projectId} 장면 제목`);
      assert.ok(sc.camera, `${projectId} ${sc.title} 카메라`);
      assert.ok(sc.lighting, `${projectId} ${sc.title} 조명`);
      assert.ok(sc.prompt.length > 150, `${projectId} ${sc.title} 프롬프트 길이`);
      assert.match(sc.prompt, /16:9/, `${projectId} ${sc.title} 화면비`);
      assert.match(sc.prompt, /photorealistic/i, `${projectId} ${sc.title} 포토리얼`);
      assert.match(sc.prompt, /8k/, `${projectId} ${sc.title} 8k`);
      assert.ok(sc.narration || sc.dialogue, `${projectId} ${sc.title} 한국어 나레이션/대사`);
      assert.equal(sc.status, 'pending');
    }
    assert.match(sb.scenes[4].title, /예고/, `${projectId} 5장면은 다음 화 예고`);
  }
});

test('12-11 제작: 4회차가 3회차 예고에서 자연스럽게 이어진다', () => {
  const s = seed();
  const ep3 = (id) => byId(s, id).storyboards.find((x) => x.no === 3);
  const ep4 = (id) => byId(s, id).storyboards.find((x) => x.no === 4);

  assert.match(ep3('seoul-2099').scenes[4].narration, /붉은/);
  assert.match(ep4('seoul-2099').scenes[0].narration, /붉은 경고등/);
  assert.match(ep4('seoul-2099').scenes[1].dialogue, /도윤/);
  assert.match(ep4('seoul-2099').scenes[4].narration, /내 이름을 불렀다/);

  assert.match(ep3('3am-bus').scenes[4].narration, /터널/);
  assert.match(ep4('3am-bus').scenes[0].narration, /터널/);
  assert.match(ep4('3am-bus').scenes[2].dialogue, /3\.2테라/);
  assert.match(ep4('3am-bus').scenes[3].narration, /지운 척했다/);
  assert.match(ep4('3am-bus').scenes[4].narration, /시화공단/);

  assert.match(ep3('xmas-bells').scenes[4].narration, /웃음/);
  assert.match(ep4('xmas-bells').scenes[1].narration, /웃음/);
  assert.match(ep4('xmas-bells').scenes[3].dialogue, /반차/);
  assert.match(ep4('xmas-bells').scenes[4].dialogue, /이사 서류/);
});

test('12-11 제작: 고정 캐릭터 외형이 4회차 프롬프트에도 유지되고 판타지가 없다', () => {
  const s = seed();
  const text = (id) => byId(s, id).storyboards.find((x) => x.no === 4).scenes.map((sc) => sc.prompt).join(' ');
  const summary = (id) => byId(s, id).storyboards.find((x) => x.no === 4).summary;

  const seoul = text('seoul-2099');
  assert.match(seoul, /navy waterproof jacket/);
  assert.match(seoul, /short black hair/);
  assert.match(seoul, /Seoyeon/);

  const bus = text('3am-bus');
  assert.match(bus, /dark charcoal wool coat/);
  assert.match(bus, /Minjae/);
  assert.match(bus, /Lee Jaehyuk/);
  assert.match(bus, /SIHWA INDUSTRIAL COMPLEX/);
  assert.ok(!/마법|판타지|초능력|유령/.test(summary('3am-bus') + bus), '현실 범죄 스릴러여야 한다');

  const xmas = text('xmas-bells');
  assert.match(xmas, /camel wool coat/);
  assert.match(xmas, /Jihoon/);
  assert.match(xmas, /Sua/);
  assert.match(xmas, /wine-red scarf/);
  assert.match(xmas, /Starfield Library/);
  assert.ok(!/마법|판타지|유령/.test(summary('xmas-bells') + xmas), '현실 드라마여야 한다');
});

test('12-11 제작: 4회차는 세 작품 모두 발단(1~4회)의 마지막 회차다', () => {
  const s = seed();
  for (const id of ['seoul-2099', '3am-bus', 'xmas-bells']) {
    const ep4 = byId(s, id).episodes.find((e) => e.no === 4);
    assert.equal(ep4.stage, '발단', `${id} 4회차는 발단`);
    const ep5 = byId(s, id).episodes.find((e) => e.no === 5);
    assert.equal(ep5.stage, '전개', `${id} 5회차부터 전개`);
  }
});

test('12-11 제작: 보관함에서 12-11 그룹 3편·총 18편으로 갱신된다', () => {
  const all = S.allStoryboards(seed());
  assert.equal(all.length, 18);
  const day = S.filterStoryboards(all, { date: '2026-12-11' });
  assert.equal(day.length, 3);
  assert.deepEqual(day.map((sb) => sb.no), [4, 4, 4]);
  assert.deepEqual(
    day.map((sb) => sb.topic).sort(),
    ['SF 미스터리', '범죄 스릴러', '크리스마스 드라마'],
  );
  assert.equal(S.groupStoryboards(all, 'date')[0].label, '2026-12-12 (토)');
  assert.equal(S.groupStoryboards(all, 'date')[1].label, '2026-12-11 (금)');
  assert.deepEqual(S.facetDates(all)[0], { value: '2026-12-12', count: 3 });
  assert.deepEqual(S.facetDates(all)[1], { value: '2026-12-11', count: 3 });
  const topics = Object.fromEntries(S.facetTopics(all).map((t) => [t.value, t.count]));
  assert.equal(topics['SF 미스터리'], 5);
  assert.equal(topics['범죄 스릴러'], 5);
  assert.equal(topics['크리스마스 드라마'], 6);
  const only11Xmas = S.filterStoryboards(all, { date: '2026-12-11', topic: '크리스마스 드라마' });
  assert.equal(only11Xmas.length, 1);
  assert.equal(only11Xmas[0].id, 'xmas-bells-ep4');
  assert.equal(S.findStoryboard(seed(), '3am-bus', '3am-bus-ep4').date, '2026-12-11');
});

/* ---- 2026-12-12 추가: 매일 3편 루틴 4회차(5회차 스토리보드 3편, 전개 시작) ---- */

test('12-12 제작: 메인 3트랙에 5회차 스토리보드가 날짜·주제와 함께 들어 있다', () => {
  const s = seed();
  const expected = {
    'seoul-2099': { id: 'seoul-2099-ep5', topic: 'SF 미스터리', title: /^5회차 · 강 건너의 송신탑/ },
    '3am-bus': { id: '3am-bus-ep5', topic: '범죄 스릴러', title: /^5회차 · 철문 안/ },
    'xmas-bells': { id: 'xmas-bells-ep5', topic: '크리스마스 드라마', title: /^5회차 · 이사 서류의 의미/ },
  };
  for (const [projectId, want] of Object.entries(expected)) {
    const sb = byId(s, projectId).storyboards.find((x) => x.no === 5);
    assert.ok(sb, `${projectId} 5회차가 있어야 한다`);
    assert.equal(sb.id, want.id);
    assert.equal(sb.date, '2026-12-12', `${projectId} 제작 날짜`);
    assert.equal(sb.topic, want.topic, `${projectId} 주제는 작품 분류를 따른다`);
    assert.match(sb.title, want.title);
    assert.ok(sb.summary.length > 30, `${projectId} 한 줄 줄거리`);
    assert.equal(sb.scenes.length, 5, `${projectId} 5장면`);
    assert.deepEqual(
      sb.scenes.map((sc) => [sc.start, sc.end]),
      [[0, 8], [8, 16], [16, 24], [24, 32], [32, 40]],
      `${projectId} 8초 × 5 = 40초`,
    );
    for (const sc of sb.scenes) {
      assert.ok(sc.title, `${projectId} 장면 제목`);
      assert.ok(sc.camera, `${projectId} ${sc.title} 카메라`);
      assert.ok(sc.lighting, `${projectId} ${sc.title} 조명`);
      assert.ok(sc.prompt.length > 150, `${projectId} ${sc.title} 프롬프트 길이`);
      assert.match(sc.prompt, /16:9/, `${projectId} ${sc.title} 화면비`);
      assert.match(sc.prompt, /photorealistic/i, `${projectId} ${sc.title} 포토리얼`);
      assert.match(sc.prompt, /8k/, `${projectId} ${sc.title} 8k`);
      assert.ok(sc.narration || sc.dialogue, `${projectId} ${sc.title} 한국어 나레이션/대사`);
      assert.equal(sc.status, 'pending');
    }
    assert.match(sb.scenes[4].title, /예고/, `${projectId} 5장면은 다음 화 예고`);
  }
});

test('12-12 제작: 5회차가 4회차 예고에서 자연스럽게 이어지고 전개 구간에 든다', () => {
  const s = seed();
  const ep4 = (id) => byId(s, id).storyboards.find((x) => x.no === 4);
  const ep5 = (id) => byId(s, id).storyboards.find((x) => x.no === 5);

  assert.match(ep4('seoul-2099').scenes[4].narration, /내 이름을 불렀다/);
  assert.match(ep5('seoul-2099').scenes[0].dialogue, /서연/);
  assert.match(ep5('seoul-2099').scenes[1].narration, /관제 안내/);
  assert.match(ep5('seoul-2099').scenes[2].dialogue, /여의도/);
  assert.match(ep5('seoul-2099').scenes[4].narration, /같은 리듬/);

  assert.match(ep4('3am-bus').scenes[4].narration, /시화공단/);
  assert.match(ep5('3am-bus').scenes[0].narration, /철문/);
  assert.match(ep5('3am-bus').scenes[2].dialogue, /내리세요/);
  assert.match(ep5('3am-bus').scenes[3].narration, /주차 스티커/);
  assert.match(ep5('3am-bus').scenes[4].narration, /서류/);

  assert.match(ep4('xmas-bells').scenes[4].dialogue, /이사 서류/);
  assert.match(ep5('xmas-bells').scenes[0].dialogue, /잠깐만/);
  assert.match(ep5('xmas-bells').scenes[3].narration, /테이프로 봉한 상자/);
  assert.match(ep5('xmas-bells').scenes[4].narration, /한 사람 몫/);

  for (const id of ['seoul-2099', '3am-bus', 'xmas-bells']) {
    const ep5 = byId(s, id).episodes.find((e) => e.no === 5);
    assert.equal(ep5.stage, '전개', `${id} 5회차는 전개`);
  }
});

test('12-12 제작: 고정 캐릭터 외형이 5회차 프롬프트에도 유지되고 판타지가 없다', () => {
  const s = seed();
  const text = (id) => byId(s, id).storyboards.find((x) => x.no === 5).scenes.map((sc) => sc.prompt).join(' ');
  const summary = (id) => byId(s, id).storyboards.find((x) => x.no === 5).summary;

  const seoul = text('seoul-2099');
  assert.match(seoul, /navy waterproof jacket/);
  assert.match(seoul, /short black hair/);
  assert.match(seoul, /Seoyeon/);
  assert.match(seoul, /Yeouido/);

  const bus = text('3am-bus');
  assert.match(bus, /dark charcoal wool coat/);
  assert.match(bus, /Minjae/);
  assert.match(bus, /dark flat cap/);
  assert.ok(!/마법|판타지|초능력|유령/.test(summary('3am-bus') + bus), '현실 범죄 스릴러여야 한다');

  const xmas = text('xmas-bells');
  assert.match(xmas, /camel wool coat/);
  assert.match(xmas, /Jihoon/);
  assert.match(xmas, /Sua/);
  assert.match(xmas, /wine-red scarf/);
  assert.match(xmas, /Starfield Library/);
  assert.ok(!/마법|판타지|유령/.test(summary('xmas-bells') + xmas), '현실 드라마여야 한다');
});

test('12-12 제작: 보관함에서 12-12 그룹 3편·총 18편으로 갱신된다', () => {
  const all = S.allStoryboards(seed());
  assert.equal(all.length, 18);
  const day = S.filterStoryboards(all, { date: '2026-12-12' });
  assert.equal(day.length, 3);
  assert.deepEqual(day.map((sb) => sb.no), [5, 5, 5]);
  assert.deepEqual(
    day.map((sb) => sb.topic).sort(),
    ['SF 미스터리', '범죄 스릴러', '크리스마스 드라마'],
  );
  const groups = S.groupStoryboards(all, 'date');
  assert.equal(groups[0].key, '2026-12-12');
  assert.equal(groups[0].label, '2026-12-12 (토)');
  assert.equal(groups[0].count, 3);
  assert.deepEqual(S.facetDates(all)[0], { value: '2026-12-12', count: 3 });
  const topics = Object.fromEntries(S.facetTopics(all).map((t) => [t.value, t.count]));
  assert.equal(topics['SF 미스터리'], 5);
  assert.equal(topics['범죄 스릴러'], 5);
  assert.equal(topics['크리스마스 드라마'], 6);
  const only12Xmas = S.filterStoryboards(all, { date: '2026-12-12', topic: '크리스마스 드라마' });
  assert.equal(only12Xmas.length, 1);
  assert.equal(only12Xmas[0].id, 'xmas-bells-ep5');
  assert.equal(S.findStoryboard(seed(), '3am-bus', '3am-bus-ep5').date, '2026-12-12');
  assert.match(S.storyboardPromptText(S.findStoryboard(seed(), 'seoul-2099', 'seoul-2099-ep5')), /^\[SC 01 · 장면 1 · 부르는 목소리\]/);
});
