/**
 * store.js — 상태 모델과 순수 함수들.
 * DOM을 전혀 건드리지 않으므로 Node 테스트에서 그대로 돌릴 수 있다.
 */

export const STORAGE_KEY = 'ai-film-dashboard:v1';
export const STATE_VERSION = 2;
export const BASE_TIME = '2026-12-02T00:59:00+09:00';

/** 2026-12-02 확정 연재 규격: 총 10부작 · 회당 40초(8초 × 5장면) · 하루 50크레딧 */
export const SERIES_SPEC = {
  episodes: 20,
  runtimeSeconds: 40,
  scenesPerEpisode: 5,
  clipSeconds: 8,
  creditsPerDay: 50,
  totalSeconds: 800,
  label: '총 20부작 · 1회 40초 (8초 × 5장면 / 일 50크레딧)',
};

/** 완결 단편 규격: 1편 40초(8초 × 5장면) · 하루 50크레딧. */
export const SHORT_SPEC = {
  episodes: 1,
  runtimeSeconds: 40,
  scenesPerEpisode: 5,
  clipSeconds: 8,
  creditsPerDay: 50,
  totalSeconds: 40,
  label: '단편 40초 (8초 × 5장면 / 일 50크레딧)',
};

export const PROJECT_STATUS = {
  active: { label: '진행 중', icon: '▶' },
  waiting: { label: '대기', icon: '⏳' },
  hold: { label: '보류', icon: '⏸' },
  done: { label: '완료', icon: '✓' },
};

export const SCENE_STATUS = {
  done: { label: '완료', icon: '✅' },
  pending: { label: '대기', icon: '⏳' },
};

/** 프로젝트 필터: '대기'는 waiting + hold를 함께 보여 준다. */
export const FILTERS = [
  { id: 'all', label: '전체' },
  { id: 'active', label: '진행 중' },
  { id: 'waiting', label: '대기' },
  { id: 'done', label: '완료' },
];

const SEOUL_PROMPTS = {
  s1: 'Cinematic sci-fi film shot, 16:9. Rain-drenched ruined observation deck of Namsan Tower in Seoul, 2099. A Korean woman in her early 30s with wet short black hair and a worn navy waterproof jacket (Seoyeon) stands holding an old analog radio transceiver. Slow tracking shot from behind moving to her side. Cold cyan dawn light, heavy rain particles, volumetric fog, photorealistic, 8k, anamorphic lens flare.',
  s2: 'Cinematic sci-fi film shot, 16:9. Continuing seamlessly from the previous scene. Extreme close-up on the dusty analog radio transceiver as a glowing electric-blue waveform suddenly flickers to life, then camera pans up to Seoyeon\u2019s shocked face. Dramatic blue glow reflecting in her dark eyes against warm amber emergency lights behind her. Shallow depth of field, photorealistic, high contrast.',
  s3: 'Cinematic sci-fi film shot, 16:9. Seoyeon looks out through the shattered glass window. Low-angle shot tilting up toward the stormy sky. Massive silhouette of a colossal orbital elevator structure slowly descending through dark clouds, faint red warning beacons blinking on its hull. Epic scale, dramatic storm lighting, photorealistic sci-fi blockbuster aesthetic.',
  s4: 'Cinematic sci-fi film shot, 16:9. Medium close-up of Seoyeon gripping the radio microphone tightly, determined expression, rain dripping from her hair. Subtle handheld camera motion, dramatic blue and amber rim lighting. She presses the transmit button and speaks. Cinematic film grain, intense cliffhanger ending.',
};

const BUS_PROMPTS = {
  s1: 'Cinematic thriller film shot, 16:9. Present day 2026 Seoul street at 3 AM, wet asphalt reflecting warm orange streetlights and distant neon signs. A tired Korean man in his mid-30s wearing a dark charcoal wool coat and black backpack (Minjae) stands alone at an empty bus stop, looking down the foggy road. Slow push-in shot, photorealistic, film grain.',
  s2: 'Cinematic thriller film shot, 16:9. Continuing from the previous scene. An old city bus with a blank dark LED route display slowly emerges from the thick night fog, bright headlights cutting through the mist. The bus stops right in front of Minjae and the front door hisses open. Low-angle shot, dramatic backlight, photorealistic.',
  s3: 'Cinematic thriller film shot, 16:9. Minjae steps onto the empty bus. Cold flickering greenish fluorescent ceiling lights inside the bus. A silent driver in a dark cap faces forward without answering. Empty seats stretch to the back. Handheld subtle movement, eerie quiet atmosphere, photorealistic.',
  s4: 'Cinematic thriller film shot, 16:9. Minjae sits by the window as the bus starts moving. Through the glass, modern Seoul buildings suddenly look eerily deserted with all lights turned off. Camera focuses on Minjae\u2019s shocked reflection in the dark window glass. Intense mystery cliffhanger, photorealistic.',
};

const XMAS_PROMPTS = {
  s1: 'Cinematic realistic drama shot, 16:9. Present day 2026 Apgujeong Hyundai Department Store Christmas Village in Seoul at night, dazzling European-style market huts and warm golden fairy lights. A Korean man in his early 30s wearing a camel wool coat (Jihoon) walks alone through the festive crowd, hands in his pockets, glancing around with a quiet excited smile. Slow tracking shot following him from behind, photorealistic, 8k, shallow depth of field.',
  s2: 'Cinematic realistic drama shot, 16:9. Jewelry shop window of a luxury department store in Apgujeong, warm spotlights on engagement rings. Jihoon leans close to the glass, carefully comparing two rings, his reflection overlapping the display, a nervous but hopeful expression. Close-up over-the-shoulder shot, photorealistic, film grain.',
  s3: 'Cinematic realistic drama shot, 16:9. Close-up of Jihoon\u2019s hands as he tucks a small velvet ring box into the inner pocket of his camel coat, then pats it once with a soft smile. Blurred golden Christmas lights and bustling shoppers behind him. Intimate medium close-up, warm lighting, photorealistic, 8k.',
  s4: 'Cinematic realistic drama shot, 16:9. Jihoon stands under a streetlight on a busy Apgujeong street, phone to his ear, smiling as he talks. His breath fogs in the cold air, snow beginning to fall, Christmas displays glowing behind him. Medium shot, natural street lighting, photorealistic.',
  s5: 'Cinematic realistic drama shot, 16:9. Wide shot from behind as Jihoon walks away down the brightly lit Apgujeong street toward the Christmas village, golden lights and giant festive displays filling the frame, snow falling around him. Hopeful, warm atmosphere, photorealistic, 8k, cinematic composition.',
};

/* ---- 《압구정의 작은 손님》 2026-12-02 01:53 확정 40초 단편 ---- */

const APGUJEONG_PROMPTS = {
  s1: 'Cinematic heartwarming realistic drama shot, 16:9. Present day 2026 Apgujeong Hyundai Department Store Christmas Village in Seoul at night, dazzling golden lights and festive crowds. A reserved Korean man in his early 30s wearing a dark gray wool coat and black scarf (Dohyun) walks alone with earbuds. Suddenly a tiny fluffy cream Pomeranian wearing a red plaid collar (Mungchi) trots up and gently tugs at his coat hem. Slow tracking shot, warm golden bokeh, photorealistic, 8k.',
  s2: 'Cinematic realistic drama shot, 16:9. Dohyun crouches down in gentle snowfall and reads the small brass tag on Mungchi\u2019s red collar. He lets out a soft sigh, picks the fluffy puppy up gently into his warm coat arms, and begins walking toward the subway station. Warm streetlamp lighting, photorealistic.',
  s3: 'Cinematic heartwarming realistic drama shot, 16:9. Inside Starfield Library at COEX Samseong Station in Seoul, towering illuminated bookshelves and a colossal glowing golden Christmas tree. Holding Mungchi in his arms, the puppy wags its tail happily and licks Dohyun\u2019s cheek; Dohyun\u2019s stoic expression melts into a genuine soft smile under the golden tree lights. Photorealistic, 8k.',
  s4: 'Cinematic realistic drama shot, 16:9. Outside Samseong Station under gentle snowfall and glittering Christmas lights. A Korean woman in her early 30s wearing an ivory long puffer coat (Sujin) spots Mungchi, rushes over with happy tears, hugs her puppy warmly, and turns to Dohyun with a bright grateful smile. Warm golden holiday ambiance, photorealistic.',
  s5: 'Cinematic uplifting finale shot, 16:9. Dohyun and Sujin walk side by side down the glowing festive street holding warm takeaway coffee cups and smiling together, with Mungchi trotting happily on a leash between them under falling snow and dazzling Seoul Christmas lights. Heartwarming ending, photorealistic 8k.',
};

const APGUJEONG_CHARACTERS = [
  {
    name: '도현',
    role: '1인 가구 직장인 · 무뚝뚝하지만 다정한 30대 초반 남성',
    look: '짙은 그레이 울 코트 · 검은 목도리 · 이어폰',
    prompt:
      'Character reference sheet of Dohyun, a reserved Korean man in his early 30s with neatly trimmed dark hair, wearing a dark gray wool coat over a dark sweater, a black scarf, and dark trousers. Three-quarter front, side profile, and full-body standing views on a clean dark charcoal studio background. Warm golden bokeh rim lighting, photorealistic 8k cinema costume design.',
  },
  {
    name: '뭉치',
    role: '길을 잃은 작은 손님 · 삼성역 근처 주인을 찾는 크림색 포메라니안',
    look: '작은 크림색 포메라니안 · 빨간 체크무늬 목줄 · 황동 이름표(삼성역 근처 주소)',
    prompt:
      'Character reference sheet of Mungchi, a tiny fluffy cream-colored Pomeranian with round dark eyes, wearing a red plaid collar with a small brass name tag. Front, side, and full-body standing views plus a close-up head detail on a clean dark charcoal studio background. Soft warm studio lighting, photorealistic 8k.',
  },
  {
    name: '수진',
    role: '뭉치의 주인 · 뭉치를 애타게 찾는 따뜻한 인상의 30대 초반 여성',
    look: '아이보리 롱패딩 · 붉은 니트 장갑',
    prompt:
      'Character reference sheet of Sujin, a warm-hearted Korean woman in her early 30s with long dark wavy hair, wearing an ivory long puffer coat and red knit gloves. Three-quarter front, side profile, and full-body standing views on a clean dark charcoal studio background. Warm golden rim lighting, photorealistic 8k cinema costume design.',
  },
];

/* ---- 《매트릭스: 코드의 귀환》 2026-12-02 09:09 확정 1회차(4인 캐릭터셋) ---- */

const MATRIX_PROMPTS = {
  s1: 'Cinematic cyberpunk sci-fi film shot, 16:9. Dark rain-soaked metropolis alley at night, neon green tint and glowing wet asphalt. Inside an old glass phone booth, an analog telephone receiver suddenly lifts slightly as cascading glowing green digital matrix code flickers across the glass reflections. Moody atmospheric fog, photorealistic, 8k.',
  s2: 'Cinematic sci-fi film shot, 16:9. Inside a dark gritty underground control room illuminated only by glowing green CRT monitors streaming falling code. Morpheus, a dignified Black man in a dark leather coat wearing round rimless sunglasses, watches the screens closely, then slowly turns his head with quiet awe. Dramatic green rim lighting, photorealistic 8k.',
  s3: 'Cinematic sci-fi thriller shot, 16:9. Dark rainy city street with cool green-tinted neon shadows. Agent Smith, a cold-faced man in a sharp black suit, black tie, and rectangular black sunglasses, steps forward out of the mist, tilting his head slightly with a chilling, subtle smirk. Raindrops freezing around his shoulders, photorealistic 8k.',
  s4: 'Cinematic sci-fi drama shot, 16:9. On a rain-swept skyscraper rooftop overlooking a dark neon city. Trinity, a fierce woman with sleek dark hair wearing a glossy black leather biker jacket, stares down toward the street, her breath catching in emotional disbelief as she recognizes a familiar silhouette below. Dramatic wind and rain, photorealistic.',
  s5: 'Cinematic epic sci-fi finale shot, 16:9. On the rain-drenched asphalt street, falling raindrops suddenly freeze mid-air in slow motion. Neo, a man in a flowing black long trench coat and dark sunglasses, slowly raises his head to look straight into the camera, faint golden and green digital code shimmering around his silhouette. Epic blockbuster cinematography, photorealistic 8k.',
};

const MATRIX_CHARACTERS = [
  {
    name: '네오 (Neo)',
    role: '시스템 너머에서 다시 접속해 돌아온 구원자',
    look: '검은 롱 트렌치코트 · 어두운 선글라스',
    prompt:
      'Character reference sheet of Neo, a lean East Asian-mixed or sharp-featured man in his late 30s with short neat dark hair, wearing a floor-length matte black wool trench coat with high mandarin collar, black turtleneck, and sleek dark rectangular sunglasses. Three-quarter front, side profile, and full-body standing views on a clean dark charcoal studio background. Subtle emerald-green rim lighting, photorealistic 8k cinema costume design.',
  },
  {
    name: '모피어스 (Morpheus)',
    role: '사라졌던 네오의 신호를 가장 먼저 포착한 지도자',
    look: '짙은 가죽 롱코트 · 둥근 무테 선글라스',
    prompt:
      'Character reference sheet of Morpheus, a dignified bald Black man in his late 40s with calm authoritative expression, wearing a dark textured crocodile-leather long coat over a deep burgundy vest, dark tie, and iconic round rimless clip-on sunglasses. Front, side, and full-body standing views on a clean dark charcoal studio background. Subtle green CRT monitor rim lighting, photorealistic 8k cinema costume design.',
  },
  {
    name: '트리니티 (Trinity)',
    role: '데이터 흔적 속에서 네오의 귀환을 가장 먼저 느낀 연인',
    look: '검은 바이커 가죽 재킷 · 올백 쇼트 헤어',
    prompt:
      'Character reference sheet of Trinity, a fierce athletic woman in her mid 30s with slicked-back glossy dark hair and sharp cheekbones, wearing a form-fitting glossy black leather biker jacket, black leather pants, and narrow dark wraparound sunglasses. Front, side, and full-body standing views on a clean dark charcoal studio background. Rain-slick sheen, cool emerald rim lighting, photorealistic 8k cinema costume design.',
  },
  {
    name: '스미스 요원 (Agent Smith)',
    role: '삭제된 줄 알았으나 다시 복제되어 깨어난 숙적',
    look: '각 잡힌 검은 정장 · 검은 선글라스',
    prompt:
      'Character reference sheet of Agent Smith, a cold-faced sharp-featured man in his 40s with neatly parted dark hair, wearing an immaculate tailored charcoal-black two-piece suit, crisp white dress shirt, black tie with silver tie clip, translucent earpiece wire, and classic rectangular black sunglasses. Front, side, and full-body standing views on a clean dark charcoal studio background. Cold green-tinted lighting, photorealistic 8k.',
  },
];

/** 2026-12-02 기준 실제 확정 데이터. */
export function seedState() {
  return {
    version: STATE_VERSION,
    baseTime: BASE_TIME,
    updatedAt: BASE_TIME,
    projects: [
      {
        id: 'seoul-2099',
        title: '서울 2099: 마지막 전파',
        titleEn: 'Seoul 2099: The Last Signal',
        date: '2026-12-02',
        topic: 'SF 미스터리',
        status: 'active',
        kind: 'film',
        deviceId: 'iphone',
        spec: { ...SERIES_SPEC },
        episodes: [
          { no: 1, stage: '발단', title: '대단절 7년 후 남산 타워, 서연의 생존 일상' },
          { no: 2, stage: '발단', title: '7년 전 궤도 엘리베이터로 떠난 오빠 도윤과의 약속 회상' },
          { no: 3, stage: '발단', title: '고장 난 무전기에서 잡힌 푸른 모스 부호' },
          { no: 4, stage: '발단', title: '구름 너머 거대 궤도 구조물, 붉은 경고등 점등' },
          { no: 5, stage: '전개', title: '모스 부호 좌표 해독 — 여의도 · 한강 송신탑' },
          { no: 6, stage: '전개', title: '폐허가 된 명동 · 서울역 통과' },
          { no: 7, stage: '전개', title: '무전기 너머 7년 만의 첫 인간 음성' },
          { no: 8, stage: '전개', title: '지상 경고 낙서 “궤도를 믿지 마라” 발견' },
          { no: 9, stage: '전개', title: '침수된 한강 다리를 건너 송신탑 진입' },
          { no: 10, stage: '전개', title: '궤도 내부 이상 기류 감지' },
          { no: 11, stage: '전개', title: '7년 전 블랙박스 로그 복구' },
          { no: 12, stage: '전개', title: '통신 두절은 사고가 아닌 궤도 측의 의도적 지상 격리였음' },
          { no: 13, stage: '절정', title: '궤도에 진실 추궁' },
          { no: 14, stage: '절정', title: '궤도 엘리베이터 하강 목적은 구출이 아닌 잔존 자원 회수' },
          { no: 15, stage: '절정', title: '서울 하늘을 덮는 거대 캡슐과 스캔 광선' },
          { no: 16, stage: '절정', title: '송신탑 옥상, 문을 열 것인가 폭파할 것인가' },
          { no: 17, stage: '결말', title: '도윤의 마지막 녹음 “절대 문을 열지 마”' },
          { no: 18, stage: '결말', title: '송신탑 과부하로 궤도 케이블 절단' },
          { no: 19, stage: '결말', title: '섬광 속 궤도 구조물 분리' },
          { no: 20, stage: '결말', title: '남산으로 돌아와 지상 생존자들을 향한 새로운 지상 주파수 방송' },
        ],
        format: '16:9 시네마틱 · 총 20부작 · 1회 40초(8초 × 5장면) · 한국어 나레이션 + 시네마틱 BGM',
        character: '서연 — 30대 초반 한국인 여성 엔지니어, 낡은 네이비 방수 재킷, 젖은 단발머리, 손목 홀로그램 단말기',
        due: '2026-12-02',
        notes: [
          '총 20부작 연재 · 1회 40초(8초 × 5장면) · 하루 50크레딧',
          '앞 클립의 마지막 장면을 다음 클립 시작으로 이어 붙이는 8초 클립 연결 방식',
          '장면 1~4는 1막 본편, 장면 5는 다음 화 예고/연결 슬롯',
          '4장면 생성 후 1막 본편으로 조립 (TTS 나레이션 + BGM), 이어 5장면으로 다음 화 연결',
        ],
        scenes: [
          {
            id: 'seoul-2099-s1',
            title: '빗속의 침묵',
            start: 0,
            end: 8,
            camera: '와이드 트래킹 샷',
            lighting: '차가운 시안(Cyan) 새벽 빗빛',
            narration: '모든 통신이 끊긴 지 7년. 오늘 밤에도 아무 응답은 없었다.',
            dialogue: '',
            prompt: SEOUL_PROMPTS.s1,
            status: 'pending',
            memo: '',
          },
          {
            id: 'seoul-2099-s2',
            title: '깨어난 신호',
            start: 8,
            end: 16,
            camera: '익스트림 클로즈업 → 페이스 패닝',
            lighting: '푸른 홀로그램 vs 앰버 대비',
            narration: '그때, 죽어 있던 수신기에서 빛이 켜졌다.',
            dialogue: '',
            prompt: SEOUL_PROMPTS.s2,
            status: 'pending',
            memo: '',
          },
          {
            id: 'seoul-2099-s3',
            title: '하늘 위의 거신',
            start: 16,
            end: 24,
            camera: '로우 앵글 틸트 업',
            lighting: '붉은 노을빛과 어두운 구름 역광',
            narration: '지상에는 아무도 남지 않았다고 믿었는데…',
            dialogue: '',
            prompt: SEOUL_PROMPTS.s3,
            status: 'pending',
            memo: '',
          },
          {
            id: 'seoul-2099-s4',
            title: '첫 번째 응답',
            start: 24,
            end: 32,
            camera: '미디엄 클로즈업 (핸드헬드)',
            lighting: '블루 & 앰버 림 라이트',
            narration: '',
            dialogue: '여기는 서울. 지금 듣고 있나요?',
            prompt: SEOUL_PROMPTS.s4,
            status: 'pending',
            memo: '',
          },
          {
            id: 'seoul-2099-s5',
            title: '예고 · 다음 화 연결',
            start: 32,
            end: 40,
            camera: '다음 화 오프닝 연결 클립',
            lighting: '',
            narration: '',
            dialogue: '',
            prompt: '',
            status: 'pending',
            memo: '5장면 슬롯 — 다음 화로 이어지는 예고/연결 프롬프트를 입력하세요',
          },
        ],
        storyboards: [
          {
            id: 'seoul-2099-ep2',
            no: 2,
            title: '2회차 · 7년 전, 궤도로 떠난 오빠',
            date: '2026-12-09',
            topic: 'SF 미스터리',
            summary:
              '7년 전 궤도 엘리베이터로 떠난 오빠 도윤의 마지막 약속을 떠올리는 서연. 무전기 잡음 속 모스 부호가 그날의 약속과 같은 리듬으로 반복된다.',
            scenes: [
              {
                id: 'seoul-2099-ep2-s1',
                title: '장면 1 · 응답 없는 밤',
                start: 0,
                end: 8,
                camera: '슬로우 돌리인',
                lighting: '차가운 시안 새벽빛 · 무전기 앰버 표시등',
                narration:
                  '7년 전, 오빠는 하늘로 올라가며 말했다. “꼭 다시 연락할게.”',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Interior of the ruined Namsan Tower radio room at cold cyan dawn, rain streaking the cracked windows. A Korean woman in her early 30s with wet short black hair and a worn navy waterproof jacket (Seoyeon) sits at a cluttered desk, leaning toward an old analog radio transceiver, an amber indicator light reflected in her tired eyes. Slow dolly-in, shallow depth of field, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '2회차 발단 — 1회차 무전 송신 직후',
              },
              {
                id: 'seoul-2099-ep2-s2',
                title: '장면 2 · 7년 전 승강장',
                start: 8,
                end: 16,
                camera: '미디엄 투샷 · 회상 플래시백',
                lighting: '따뜻한 산업 조명 vs 차가운 하늘',
                narration: '그 약속은 3년 뒤, 모든 통신이 끊기면서 함께 사라졌다.',
                dialogue: '서연아, 내가 위에서 신호 보낼 때까지 절대 포기하지 마.',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Flashback, seven years earlier inside the departure terminal of an orbital elevator base in Incheon. A Korean man in his early 30s with short black hair, wearing a dark slate-grey technician flight suit with a teal shoulder stripe and an ID lanyard (Doyun), holds a canvas duffel bag and speaks gently to Seoyeon, the same Korean woman with short black hair wearing her worn navy waterproof jacket. Massive white tether cables rise behind them through a glass ceiling. Warm industrial light against cold blue sky, photorealistic, 8k.',
                status: 'pending',
                memo: '회상 — 고정 캐릭터 도윤 첫 등장(슬레이트 그레이 비행복)',
              },
              {
                id: 'seoul-2099-ep2-s3',
                title: '장면 3 · 올라가는 케이블',
                start: 16,
                end: 24,
                camera: '와이드 로우 앵글 틸트 업',
                lighting: '흐린 하늘 · 차가운 청회색',
                narration: '나는 그 손을 오래 흔들었다. 그게 마지막 얼굴이 될 줄은 모른 채.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Continuing from the previous scene. Wide low-angle shot of a white orbital elevator pod ascending a colossal carbon tether into dark clouds, tiny against the sky. In the lower foreground Seoyeon stands at a railing, raising her hand in a small wave, her navy jacket flapping in the wind. Epic scale, cool blue-grey palette, anamorphic lens flare, photorealistic, 8k.',
                status: 'pending',
                memo: '회상 이어짐 — 이별의 순간',
              },
              {
                id: 'seoul-2099-ep2-s4',
                title: '장면 4 · 손목 위의 사진',
                start: 24,
                end: 32,
                camera: '미디엄 클로즈업 → 손목 홀로그램',
                lighting: '푸른 홀로그램광 · 앰버 무전기 역광',
                narration: '그런데 지금, 7년 만에 그 약속의 리듬이 돌아오고 있었다.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Back in the ruined Namsan radio room in the present. Medium close-up of Seoyeon holding up her wrist hologram terminal, a translucent photo of Doyun in his slate-grey flight suit glowing above her forearm, while her other hand presses an earpiece toward the crackling radio. Cyan hologram light on her face, warm amber radio glow behind, photorealistic, 8k.',
                status: 'pending',
                memo: '현재로 복귀 — 무전기와 사진 대조',
              },
              {
                id: 'seoul-2099-ep2-s5',
                title: '장면 5 · 예고 · 같은 리듬의 신호',
                start: 32,
                end: 40,
                camera: '익스트림 클로즈업 → 유리 반사',
                lighting: '짙은 그림자 · 푸른 파형 발광',
                narration: '짧게, 길게, 짧게. 도윤. 이번엔 내가 대답할 차례였다.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Extreme close-up of the dusty analog radio speaker grille as a faint electric-blue waveform pulses in a short-long-short rhythm; reflected in the glass beside it, Seoyeon’s widened eye and rain running down the window. Deep shadows, high contrast, photorealistic, 8k, suspenseful cliffhanger framing.',
                status: 'pending',
                memo: '3회차 예고 — 모스 부호 해독으로 연결',
              },
            ],
          },
          {
            id: 'seoul-2099-ep3',
            no: 3,
            title: '3회차 · 지하 통제실의 첫 좌표',
            date: '2026-12-10',
            topic: 'SF 미스터리',
            summary:
              '무전기의 모스 부호를 종이에 받아 적은 서연은 그것이 남산 바로 아래를 가리키는 좌표임을 알아낸다. 봉인됐던 정비 샤프트를 열고 지하 통제실에 내려선 그녀는 7년 전 궤도 관제 로그가 아직 살아 있는 콘솔과, 다시 켜지는 붉은 경고등을 마주한다.',
            scenes: [
              {
                id: 'seoul-2099-ep3-s1',
                title: '장면 1 · 받아 적는 손',
                start: 0,
                end: 8,
                camera: '탑다운 클로즈업 → 손',
                lighting: '앰버 스탠드 · 푸른 무전기 발광',
                narration: '짧게, 길게, 짧게. 나는 그 리듬을 종이에 하나씩 옮겨 적었다.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Top-down close-up of a scarred wooden desk in the ruined Namsan Tower radio room at cold cyan dawn. A Korean woman in her early 30s with wet short black hair and a worn navy waterproof jacket (Seoyeon) writes out dots and dashes with a pencil on a rain-wrinkled notebook page, her other hand steadying a dusty analog radio transceiver that glows faint amber. Rain streaks the cracked window behind her, blue pre-dawn light, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '3회차 발단 — 2회차 예고의 모스 리듬을 받아 적음',
              },
              {
                id: 'seoul-2099-ep3-s2',
                title: '장면 2 · 좌표',
                start: 8,
                end: 16,
                camera: '미디엄 클로즈업 · 노트 → 얼굴',
                lighting: '푸른 새벽광 vs 앰버 보조광',
                narration: '글자가 숫자가 되고, 숫자가 한 지점을 가리켰다.',
                dialogue: '이건… 좌표야. 남산. 바로 이 아래.',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Medium close-up of Seoyeon in her worn navy waterproof jacket, holding the open notebook up beside the crackling radio, eyes moving from the decoded numbers to the window, lips slightly parted in disbelief. Cyan dawn light on one side of her face, warm amber radio glow on the other, wet hair stuck to her cheek. Shallow depth of field, photorealistic, 8k.',
                status: 'pending',
                memo: '해독 — 좌표가 남산 지하를 가리킴',
              },
              {
                id: 'seoul-2099-ep3-s3',
                title: '장면 3 · 봉인된 샤프트',
                start: 16,
                end: 24,
                camera: '핸드헬드 팔로우 · 하강',
                lighting: '손전등 한 줄기 · 콘크리트 회청색',
                narration: '7년 묵은 자물쇠는 쇠지레 두 번에 부러졌다.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Seoyeon, in her worn navy waterproof jacket, descends a rusted maintenance ladder inside a narrow concrete shaft beneath Namsan Tower, a flashlight clamped in her teeth lighting wet concrete walls and dripping cables, a broken padlock and crowbar on the ledge beside the open hatch, the pale square of dawn sky above her. Handheld follow shot from above, dust floating in the beam, photorealistic, 8k, tense atmosphere.',
                status: 'pending',
                memo: '지하 정비 샤프트 하강',
              },
              {
                id: 'seoul-2099-ep3-s4',
                title: '장면 4 · 아직 살아 있는 콘솔',
                start: 24,
                end: 32,
                camera: '슬로우 돌리인 · 와이드 → 콘솔',
                lighting: '관제 콘솔의 푸른 모니터광 · 먼지 낀 비상등',
                narration:
                  '7년 동안 아무도 들어오지 않은 방인데, 화면 하나는 아직 켜져 있었다.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Wide slow dolly into a long-abandoned underground control room beneath Namsan Tower: a curved 2000s-era control console with banks of dusty CRT monitors, tangled cables and a thick layer of dust, only one screen still alive with a pale blue orbital uplink log scrolling in monospace text. Seoyeon walks into frame from the left, flashlight lowered, her navy silhouette small against the glow. Cold blue monitor light, drifting dust, photorealistic, 8k.',
                status: 'pending',
                memo: '지하 통제실 — 궤도 관제 로그가 살아 있음',
              },
              {
                id: 'seoul-2099-ep3-s5',
                title: '장면 5 · 예고 · 다시 켜지는 경고등',
                start: 32,
                end: 40,
                camera: '로우 앵글 틸트 업 → 계기판',
                lighting: '푸른 화면광 → 붉은 경고등',
                narration: '그리고 콘솔 위 낡은 계기판에, 7년 만에 붉은 불이 하나 들어왔다.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Low-angle shot from beside the control console as Seoyeon slowly lifts her head, her face lit from below by the pale blue monitor glow, then tilts up toward an old status board on the concrete wall where a single red warning lamp has just lit up and begun to pulse. Her reflection faintly visible in the dust-covered glass of the panel. Deep shadows, red versus cyan contrast, photorealistic, 8k, cliffhanger framing.',
                status: 'pending',
                memo: '4회차 예고 — 궤도 구조물의 붉은 경고등으로 연결',
              },
            ],
          },
          {
            id: 'seoul-2099-ep4',
            no: 4,
            title: '4회차 · 지하의 발신자',
            date: '2026-12-11',
            topic: 'SF 미스터리',
            summary:
              '붉은 경고등 아래 콘솔이 뱉어 낸 것은 7년 전 마지막 발신 로그였다. 발신자 서명은 하늘로 떠난 오빠 도윤. 서연은 지상 콘솔에 왜 그의 이름이 남았는지 알 수 없는 채 샤프트를 다시 올라와, 구름 너머 궤도 구조물과 마주 선다.',
            scenes: [
              {
                id: 'seoul-2099-ep4-s1',
                title: '장면 1 · 붉은 불의 날짜',
                start: 0,
                end: 8,
                camera: '미디엄 → 계기판 클로즈업',
                lighting: '푸른 모니터광 vs 붉은 경고등',
                narration: '붉은 경고등은, 7년 전 그날의 시각에 맞춰 깜빡이고 있었다.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Inside the long-abandoned underground control room beneath Namsan Tower. Medium shot of Seoyeon, a Korean woman in her early 30s with wet short black hair and a worn navy waterproof jacket, standing before a curved console of dusty CRT monitors, her face lit pale blue by the screens; above her a single red warning lamp on the bare concrete wall pulses in a slow rhythm. Drifting dust in the light beam, tangled cables on the floor, deep shadows, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '4회차 발단 마무리 — 3회차 예고의 붉은 경고등 직후',
              },
              {
                id: 'seoul-2099-ep4-s2',
                title: '장면 2 · 7년 전 마지막 발신',
                start: 8,
                end: 16,
                camera: '익스트림 클로즈업 · CRT 화면',
                lighting: '모노크롬 로그의 푸른 발광',
                narration: '7년 전 마지막으로 하늘에 닿았던 신호의 서명이, 오빠 이름이었다.',
                dialogue: '발신 2092년 12월 4일 03시 17분. … 발신자, 도윤.',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Extreme close-up of a dusty CRT monitor in the dark control room, monospace text scrolling: a transmission log with one highlighted row reading 2092-12-04 03:17 TX ORBIT OPERATOR D.YOON. Glowing scan lines and subtle screen curvature cast pale blue light onto Seoyeon’s fingertip resting on the glass and onto the edge of her worn navy waterproof jacket. Sheen of dust on the screen, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '로그 해독 — 발신자 도윤(D.YOON), 지상 콘솔에 남은 이름',
              },
              {
                id: 'seoul-2099-ep4-s3',
                title: '장면 3 · 지워진 두 자리',
                start: 16,
                end: 24,
                camera: '탑다운 클로즈업 · 수첩과 화면',
                lighting: '앰버 스탠드 · 푸른 화면광',
                narration: '로그 끝에는 좌표가 하나 더 있었지만, 마지막 두 자리가 지워져 있었다.',
                dialogue: '37.52… 여기서 끊겼어.',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Top-down close-up of Seoyeon’s rain-wrinkled notebook lying on a dusty console surface beside the glowing CRT, her pencil tracing a partial set of coordinates that ends in a corrupted, glitching block of pixels; a few decoded dots and dashes sit in the margin. Warm amber penlight from one side, cold blue screen light from the other, her navy waterproof sleeve and wet short black hair at the edge of frame. Photorealistic, 8k, shallow depth of field.',
                status: 'pending',
                memo: '좌표 일부 소실 — 다음 회차(여의도)로 이어질 단서',
              },
              {
                id: 'seoul-2099-ep4-s4',
                title: '장면 4 · 구름 위의 붉은 눈',
                start: 24,
                end: 32,
                camera: '로우 앵글 · 해치에서 올라오는 인물',
                lighting: '새벽 청회색 · 궤도 구조물의 붉은 점멸',
                narration: '샤프트를 다시 올라오자, 7년 만에 그 구조물이 나를 내려다보고 있었다.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Dawn on the windswept rooftop of the ruined Namsan Tower. Seoyeon climbs out of a rusted roof hatch, her worn navy waterproof jacket whipping in the wind, wet short black hair across her face, and slowly raises her head. High above the cloud deck a colossal orbital ring structure hangs in the pale grey sky, a chain of red warning lights blinking along its rim. Rain-wet concrete in the foreground, epic scale, cold blue-grey palette, photorealistic, 8k.',
                status: 'pending',
                memo: '발단 마무리 — 구름 너머 궤도 구조물의 붉은 경고등(4회차 시놉시스)',
              },
              {
                id: 'seoul-2099-ep4-s5',
                title: '장면 5 · 예고 · 다시 불리는 이름',
                start: 32,
                end: 40,
                camera: '미디엄 클로즈업 · 허리춤의 무전기',
                lighting: '새벽 흐린 빛 · 푸른 파형',
                narration: '그때, 허리춤의 무전기에서 누군가 내 이름을 불렀다.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Medium close-up on the Namsan rooftop at dawn: Seoyeon looks down and pulls the dusty analog radio from her belt, its speaker grille glowing faint electric blue as a voice-shaped waveform pulses, the red warning lights of the orbital structure reflected in the wet lenses of her eyes. Wind-blown hair, cold grey light, deep shadow, photorealistic, 8k, cliffhanger framing.',
                status: 'pending',
                memo: '5회차 예고 — 무전기 너머 이름을 부르는 목소리',
              },
            ],
          },
          {
            id: 'seoul-2099-ep5',
            no: 5,
            title: '5회차 · 강 건너의 송신탑',
            date: '2026-12-12',
            topic: 'SF 미스터리',
            summary:
              '무전기 너머 목소리는 사람이 아니라 7년 전 관제 안내의 반복 재생이었다. 목소리가 읽어 준 여섯 자리 숫자가 4회차에서 끊긴 좌표 37.52…를 완성하자 목적지는 강 건너 여의도 한강 송신탑으로 확정된다. 서연은 남산을 내려서 처음으로 지상으로 향하고, 강 건너 송신탑의 등대 불빛이 7년 전 도윤과 약속한 리듬으로 그녀를 기다린다.',
            scenes: [
              {
                id: 'seoul-2099-ep5-s1',
                title: '장면 1 · 부르는 목소리',
                start: 0,
                end: 8,
                camera: '미디엄 클로즈업 · 무전기 → 얼굴',
                lighting: '새벽 청회색 · 푸른 파형 발광',
                narration: '새벽 공기 속에서, 그 목소리는 내 이름을 두 번 불렀다.',
                dialogue: '서연. 서연. …응답하세요.',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Dawn on the windswept rooftop of the ruined Namsan Tower. Medium close-up of Seoyeon, a Korean woman in her early 30s with wet short black hair and a worn navy waterproof jacket, holding a dusty analog radio transceiver up beside her ear with both hands, her lips parted as she freezes mid-breath; the radio’s speaker grille glows faint electric blue and a thin voice waveform shivers on its small display. Pale grey dawn sky, wind-blown hair across her cheek, rain-wet concrete, shallow depth of field, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '전개 시작 — 4회차 예고의 이름을 부르는 목소리 직후',
              },
              {
                id: 'seoul-2099-ep5-s2',
                title: '장면 2 · 숫자를 읽는 목소리',
                start: 8,
                end: 16,
                camera: '익스트림 클로즈업 · 무전기 스피커',
                lighting: '푸른 발광 · 차가운 금속 질감',
                narration: '그 목소리에는 감정이 없었다. 7년 전 관제 안내가 그대로 반복되고 있었다.',
                dialogue: '삼 칠. 오 이. 하나 아홉. 일 이 육. 구 이. …반복합니다.',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Extreme close-up of the dusty analog radio transceiver in Seoyeon’s hands on the Namsan rooftop at dawn: scratched dark metal casing, a speaker grille caked with dust, and a thin strip display scrolling plain digits under a pulsing electric-blue glow. Behind it, softly out of focus, the cuff of her worn navy waterproof jacket and the pale grey sky; a single rain droplet runs down the casing. High contrast blue against cold grey, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '목소리의 정체 — 도윤이 아닌 7년 전 관제 안내의 기록 재생',
              },
              {
                id: 'seoul-2099-ep5-s3',
                title: '장면 3 · 완성된 좌표',
                start: 16,
                end: 24,
                camera: '오버숄더 → 손목 홀로그램 틸트',
                lighting: '앰버 펜라이트 · 푸른 홀로그램 지도',
                narration: '빠진 두 자리가 채워지자, 좌표는 강 건너 한 지점을 가리켰다.',
                dialogue: '여의도. 한강 송신탑.',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Over Seoyeon’s shoulder at the Namsan rooftop railing as she raises her wrist hologram terminal: a translucent cyan map of Seoul hovers above her forearm, a thin route line running from Namsan across the Han River to a single pinned point on Yeouido, while her other hand holds a rain-wrinkled notebook with the completed coordinates 37.52 / 126.92 penciled in. Cold hologram light on her tired face, worn navy waterproof sleeve, wet short black hair moving in the wind, grey dawn behind, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '4회차에서 끊긴 37.52… + 숫자 여섯 자리 = 여의도 한강 송신탑',
              },
              {
                id: 'seoul-2099-ep5-s4',
                title: '장면 4 · 남산을 내려서다',
                start: 24,
                end: 32,
                camera: '와이드 트래킹 · 뒤에서 따라가기',
                lighting: '흐린 새벽 · 젖은 아스팔트 반사',
                narration: '7년 만에 처음으로, 나는 하늘 대신 지상을 향해 걸었다.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Wide tracking shot from behind as Seoyeon descends the rubble-strewn road below Namsan Tower at cold grey dawn, a worn navy waterproof jacket and a canvas backpack on her shoulders, the ruined city of Seoul opening ahead: collapsed overpasses, empty bus shells, rain-wet asphalt mirroring the pale sky, and high above the cloud deck the colossal orbital ring structure with its chain of tiny red warning lights. Epic scale, desaturated blue-grey palette, drifting mist, photorealistic, 8k, anamorphic lens flare.',
                status: 'pending',
                memo: '지상 이동 시작 — 6회차(명동·서울역 통과)로 이어짐',
              },
              {
                id: 'seoul-2099-ep5-s5',
                title: '장면 5 · 예고 · 같은 리듬의 불빛',
                start: 32,
                end: 40,
                camera: '롱 렌즈 · 강 건너 송신탑',
                lighting: '새벽 안개 · 붉은 점멸',
                narration: '강 건너에서, 누군가 나와 같은 리듬으로 불을 깜빡이고 있었다.',
                dialogue: '',
                prompt:
                  'Cinematic sci-fi film shot, 16:9. Long-lens shot across the misty Han River at dawn: on the far bank the skeletal red-and-white lattice of the Yeouido riverside transmission tower rises out of the fog, its top beacon blinking in a slow short-long-short rhythm. In the foreground corner, seen from behind and out of focus, Seoyeon’s navy silhouette and the radio antenna she holds up against the pale sky. Cold blue dawn, mist drifting over the water, half-sunken bridges, photorealistic, 8k, suspenseful cliffhanger framing.',
                status: 'pending',
                memo: '6회차 예고 — 송신탑의 등대 불빛이 약속의 리듬으로 점멸',
              },
            ],
          },
        ],
      },
      {
        id: '3am-bus',
        title: '새벽 3시, 마지막 버스',
        titleEn: 'The 3 AM Bus',
        date: '2026-12-02',
        topic: '범죄 스릴러',
        status: 'waiting',
        kind: 'film',
        deviceId: 'office',
        spec: { ...SERIES_SPEC },
        episodes: [
          { no: 1, stage: '발단', title: '종로 대기업 보안팀 민재의 새벽 2시 50분 야근' },
          { no: 2, stage: '발단', title: '서버실 대용량 기밀 반출 로그 발견' },
          { no: 3, stage: '발단', title: '새벽 3시, 비 오는 정류장에 멈춘 번호 없는 위장 버스' },
          { no: 4, stage: '발단', title: '종이 안내판만 보고 탑승, 무표정한 기사' },
          { no: 5, stage: '전개', title: '종로가 아닌 외곽 고가도로 진입' },
          { no: 6, stage: '전개', title: '하차 벨 무시와 침묵' },
          { no: 7, stage: '전개', title: '뒷좌석 감시자(공범) 발견, 터널 신호 두절' },
          { no: 8, stage: '전개', title: '비상 레버 탐색과 기사의 주시' },
          { no: 9, stage: '전개', title: '“시화 공단 방면” 표지판을 보고 납치 확신' },
          { no: 10, stage: '전개', title: '공범 재킷 속 회사 출입증 포착' },
          { no: 11, stage: '전개', title: '자는 척하며 스마트워치 녹음 · 위치 공유 작동' },
          { no: 12, stage: '전개', title: '불 꺼진 외곽 폐차고지 진입, 철문 폐쇄' },
          { no: 13, stage: '절정', title: '폰 · 사원증을 요구하며 다가오는 공범' },
          { no: 14, stage: '절정', title: '비상 망치로 대치' },
          { no: 15, stage: '절정', title: '창문을 깨고 빗속 차고지 탈출, 추격전' },
          { no: 16, stage: '절정', title: '컨테이너 뒤에 숨어 경찰 SOS 도착 대기' },
          { no: 17, stage: '결말', title: '경광등 · 사이렌 소리에 당황하는 공범들' },
          { no: 18, stage: '결말', title: '새벽 5시 첫차 큰길로 탈출해 경찰 조우' },
          { no: 19, stage: '결말', title: '스마트워치 녹음과 서버 로그로 팀장 배후 입증' },
          { no: 20, stage: '결말', title: '다음 날 아침 뉴스 검거 속보와 정류장에 선 민재의 서늘한 미소' },
        ],
        format: '16:9 시네마틱 범죄 스릴러 · 총 20부작 · 1회 40초(8초 × 5장면)',
        character: '민재 — 30대 중반 한국인 남성 회사원 · 짙은 차콜 코트 · 검은 백팩',
        due: '2026-12-02',
        notes: [
          '현재 시점(2026년 서울 밤) · 총 20부작 연재 · 1회 40초(8초 × 5장면) · 100% 현실 범죄 스릴러',
          '장면 1~4는 1막 본편, 장면 5는 다음 화 예고/연결 슬롯',
          '기업 기밀 유출 · 위장 버스 납치 범죄 스릴러 — 판타지 요소 없이 20부작으로 전개',
          '🏢 회사컴 계정 배정 — 기획안 확정 2026-12-02',
        ],
        scenes: [
          {
            id: '3am-bus-s1',
            title: '새벽 3시의 정류장',
            start: 0,
            end: 8,
            camera: '슬로우 푸시인',
            lighting: '주황 가로등 · 젖은 아스팔트 반사',
            narration: '막차는 이미 두 시간 전에 끊겼는데, 이 버스는 뭐지?',
            dialogue: '',
            prompt: BUS_PROMPTS.s1,
            status: 'pending',
            memo: '',
          },
          {
            id: '3am-bus-s2',
            title: '번호 없는 전조등',
            start: 8,
            end: 16,
            camera: '로우 앵글 · 역광',
            lighting: '짙은 밤안개 · 강한 헤드라이트',
            narration: '노선 번호가 비어 있는 낡은 버스가 내 앞에 멈춰 섰다.',
            dialogue: '',
            prompt: BUS_PROMPTS.s2,
            status: 'pending',
            memo: '',
          },
          {
            id: '3am-bus-s3',
            title: '텅 빈 객석',
            start: 16,
            end: 24,
            camera: '핸드헬드 미세 흔들림',
            lighting: '차가운 녹색 형광등 깜빡임',
            narration: '',
            dialogue: '저기… 종로3가 가나요?',
            prompt: BUS_PROMPTS.s3,
            status: 'pending',
            memo: '',
          },
          {
            id: '3am-bus-s4',
            title: '바뀐 밤거리',
            start: 24,
            end: 32,
            camera: '창유리 반사 클로즈업',
            lighting: '불 꺼진 도시 · 유리 반사',
            narration: '버스가 출발한 순간, 창밖의 서울이 달라져 있었다.',
            dialogue: '',
            prompt: BUS_PROMPTS.s4,
            status: 'pending',
            memo: '',
          },
          {
            id: '3am-bus-s5',
            title: '예고 · 다음 화 연결',
            start: 32,
            end: 40,
            camera: '다음 화 오프닝 연결 클립',
            lighting: '',
            narration: '',
            dialogue: '',
            prompt: '',
            status: 'pending',
            memo: '5장면 슬롯 — 다음 화로 이어지는 예고/연결 프롬프트를 입력하세요',
          },
        ],
        storyboards: [
          {
            id: '3am-bus-ep2',
            no: 2,
            title: '2회차 · 서버실의 반출 로그',
            date: '2026-12-09',
            topic: '범죄 스릴러',
            summary:
              '버스에 오르기 20분 전, 민재는 서버실에서 자기 계정으로 3.2TB 기밀이 빠져나간 로그를 발견하고 휴대폰으로 찍어 둔다. 버스 안에서 그 사진 속 목적지 이름을 다시 확인하는 순간, 뒷좌석 남자가 일어선다.',
            scenes: [
              {
                id: '3am-bus-ep2-s1',
                title: '장면 1 · 20분 전의 기억',
                start: 0,
                end: 8,
                camera: '핸드헬드 미디엄 샷',
                lighting: '차가운 녹색 형광등 · 창밖 암흑',
                narration: '그 버스에 오르기 20분 전. 나는 서버실에서 뭔가를 봤다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Interior of the moving old city bus at night, cold greenish fluorescent light flickering overhead. A tired Korean man in his mid-30s wearing a dark charcoal wool coat (Minjae) sits by the window looking down at his phone, where a photo of a server monitor is open. Empty seats stretch behind him. Handheld medium shot, shallow depth of field, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '2회차 발단 — 1회차 버스 안에서 회상 시작',
              },
              {
                id: '3am-bus-ep2-s2',
                title: '장면 2 · 02시 41분의 로그',
                start: 8,
                end: 16,
                camera: '어깨 너머 클로즈업 → 모니터',
                lighting: '차가운 블루 화이트 서버룸 조명',
                narration: '내 계정으로, 내가 없는 시간에, 3.2테라가 빠져나갔다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Flashback, 2:41 AM inside a corporate server room. Rows of black server racks with blinking status LEDs under cold blue-white light. Over-the-shoulder close-up of a monitor showing a data export log table, one bold row reading 3.2TB export, account MINJAE.K, destination terminal 12F-LEE. Minjae’s hand rests on the desk, the sleeve of his dark charcoal wool coat in frame. Photorealistic, 8k, tense quiet atmosphere.',
                status: 'pending',
                memo: '회상 — 반출 로그(계정 MINJAE.K · 목적지 12F-LEE)',
              },
              {
                id: '3am-bus-ep2-s3',
                title: '장면 3 · 찰칵, 그리고 발소리',
                start: 16,
                end: 24,
                camera: '로우 핸드헬드 · 랙 사이 은신',
                lighting: '로키 조명 · 복도 쪽 역광',
                narration: '찰칵. 그 셔터 소리가 복도 끝까지 들린 것 같았다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Continuing in the server room. Minjae crouches behind a server rack, raising his phone to photograph the monitor, its pale glow lighting his tense face and dark charcoal coat. In the blurred background a door opens and a long shadow falls across the aisle floor. Handheld camera, low-key lighting, shallow depth of field, photorealistic, 8k.',
                status: 'pending',
                memo: '증거 확보 — 접근하는 발소리',
              },
              {
                id: '3am-bus-ep2-s4',
                title: '장면 4 · 12층 LEE',
                start: 24,
                end: 32,
                camera: '클로즈업 → 얼굴 반사',
                lighting: '휴대폰 화면광 · 녹색 형광등',
                narration: '12층 LEE. 이재혁 팀장실이다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Back inside the moving bus at night. Close-up of the phone in Minjae’s hands showing the photographed export log, its pale glow on his face as his eyes narrow in realization; the dark window behind him reflects his own face. Cold green fluorescent light, film grain, photorealistic, 8k.',
                status: 'pending',
                memo: '현재 — 목적지 단말이 팀장실임을 깨달음',
              },
              {
                id: '3am-bus-ep2-s5',
                title: '장면 5 · 예고 · 일어서는 남자',
                start: 32,
                end: 40,
                camera: '로우 앵글 · 뒷좌석 실루엣',
                lighting: '꺼지는 통로등 · 짙은 그림자',
                narration: '그리고 그때, 뒷좌석의 남자가 천천히 일어섰다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Inside the bus aisle: a man in a dark jacket rises from the rear seat, his face hidden in shadow, one hand braced on the seat back, while the ceiling light above the aisle flickers and goes dark. In the foreground Minjae is seen from behind, shoulders tense, phone clutched at his side. Low-key dramatic lighting, photorealistic, 8k, cliffhanger framing.',
                status: 'pending',
                memo: '3회차 예고 — 뒷좌석 공범 접근',
              },
            ],
          },
          {
            id: '3am-bus-ep3',
            no: 3,
            title: '3회차 · 우회하는 노선',
            date: '2026-12-10',
            topic: '범죄 스릴러',
            summary:
              '일어선 남자는 아무 말 없이 민재 바로 뒤 좌석에 앉아 유리창에 비친 눈으로 그를 지켜본다. 버스는 종로를 벗어나 외곽순환로로 접어들고, 하차 벨은 눌러도 울리지 않는다. 터널에 들어서는 순간 휴대폰 신호까지 끊긴다.',
            scenes: [
              {
                id: '3am-bus-ep3-s1',
                title: '장면 1 · 바로 뒤에 앉은 남자',
                start: 0,
                end: 8,
                camera: '로우 핸드헬드 · 통로',
                lighting: '녹색 형광등 · 좁은 통로 그림자',
                narration: '일어선 남자는 아무 말 없이 내 바로 뒤 좌석에 앉았다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Interior of the moving old city bus at night, cold greenish fluorescent light flickering down the aisle. A tired Korean man in his mid-30s wearing a dark charcoal wool coat (Minjae) sits stiffly by the window seen from a low three-quarter angle, while a broad-shouldered man in a dark worn jacket sits down in the seat directly behind him, face turned away, one hand on the seat back. Empty seats recede behind them. Handheld camera, shallow depth of field, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '3회차 발단 — 2회차 마지막 장면 직후',
              },
              {
                id: '3am-bus-ep3-s2',
                title: '장면 2 · 유리창에 비친 시선',
                start: 8,
                end: 16,
                camera: '미디엄 → 창유리 반사 클로즈업',
                lighting: '창밖 가로등 · 차내 녹색광',
                narration: '창에 비친 그의 눈은, 한 번도 앞을 보지 않았다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Close-up of the dark bus window beside Minjae in his dark charcoal wool coat, the black glass acting as a mirror: the reflection of the man seated behind him, his unblinking eyes fixed forward, city streetlights sliding across the glass between their reflected faces. Cold green interior light, rain-flecked window, extremely shallow depth of field, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '감시 확인 — 유리 반사로만 보이는 시선',
              },
              {
                id: '3am-bus-ep3-s3',
                title: '장면 3 · 지도에 없는 길',
                start: 16,
                end: 24,
                camera: '오버숄더 → 휴대폰 화면',
                lighting: '화면광 · 어두운 차내',
                narration: '종로3가로 가야 할 버스가, 외곽순환로 표지판 아래로 미끄러졌다.',
                dialogue: '기사님… 이 길 아니지 않습니까.',
                prompt:
                  'Cinematic thriller film shot, 16:9. Over-the-shoulder shot from behind Minjae in his dark charcoal wool coat as he holds up his phone: a navigation map showing the bus icon sliding off the city route onto a thin outer ring road, the planned route line greyed out. Beyond the windshield, a blurred blue-green expressway sign and sodium lights sweep past in the rain. Pale screen glow on his hands, cold green ambient light, photorealistic, 8k.',
                status: 'pending',
                memo: '노선 이탈 확인 — 외곽순환로 진입',
              },
              {
                id: '3am-bus-ep3-s4',
                title: '장면 4 · 눌러도 울리지 않는 벨',
                start: 24,
                end: 32,
                camera: '클로즈업 · 손 → 백미러',
                lighting: '차가운 형광등 · 미러 속 눈',
                narration: '하차 벨을 세 번 눌렀다. 소리는 한 번도 나지 않았다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Extreme close-up of Minjae’s finger pressing a red stop-request button on the bus handrail, the button’s indicator light dark and dead. In the soft focus beyond, the rearview mirror holds the driver’s eyes, a silent man in a dark cap watching the aisle. Cold flickering fluorescent light, tight framing, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '하차 요구 무시 — 고립 시작',
              },
              {
                id: '3am-bus-ep3-s5',
                title: '장면 5 · 예고 · 끊긴 신호',
                start: 32,
                end: 40,
                camera: '미디엄 클로즈업 → 터널',
                lighting: '터널 나트륨등 · 스크린 광',
                narration: '터널에 들어서자, 휴대폰에서 마지막 한 칸의 신호도 사라졌다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Inside the bus as it enters a long tunnel: medium close-up of Minjae’s face lit only by his phone screen showing no service and an unsent emergency message, sodium tunnel lights strobing across the windows. Behind him in the blurred background, the man in the dark jacket leans slowly forward in the aisle. Deep shadows, strobing light, photorealistic, 8k, cliffhanger framing.',
                status: 'pending',
                memo: '4회차 예고 — 터널 신호 두절과 접근',
              },
            ],
          },
          {
            id: '3am-bus-ep4',
            no: 4,
            title: '4회차 · 12층의 목소리',
            date: '2026-12-11',
            topic: '범죄 스릴러',
            summary:
              '터널 안에서 뒷좌석 남자는 말 대신 전화를 건넨다. 수화기 너머는 12층 이재혁 팀장 — 3.2테라가 아니라 그 사진 한 장이 문제라고 말한다. 민재는 지운 척하며 사진을 좌석 틈에 숨기고, 버스는 시화공단 철문 앞에 멈춘다.',
            scenes: [
              {
                id: '3am-bus-ep4-s1',
                title: '장면 1 · 끝나지 않는 터널',
                start: 0,
                end: 8,
                camera: '로우 핸드헬드 · 좌석 사이',
                lighting: '터널 나트륨등 스트로브 · 차내 암흑',
                narration: '터널은 끝나지 않았고, 창밖에는 불빛 하나 없었다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Interior of the old city bus racing through a long tunnel at night, amber sodium lights strobing across the windows in hard rhythmic bands. A tired Korean man in his mid-30s wearing a dark charcoal wool coat (Minjae) sits rigid by the window, knuckles white on the seat edge, while the broad-shouldered man in a dark worn jacket leans into the aisle behind him. Low handheld camera between the seats, deep shadows, motion blur on the tunnel wall, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '4회차 발단 마무리 — 3회차 예고의 터널 직후',
              },
              {
                id: '3am-bus-ep4-s2',
                title: '장면 2 · 건네진 전화',
                start: 8,
                end: 16,
                camera: '오버숄더 · 좌석 등받이 너머',
                lighting: '휴대폰 화면광 · 녹색 형광등',
                narration: '그 남자는 아무 말 없이, 내 어깨 너머로 전화기를 건넸다.',
                dialogue: '받아. / 민재 씨. 그 사진, 지워요.',
                prompt:
                  'Cinematic thriller film shot, 16:9. Over-the-shoulder shot inside the dark bus: a broad male hand in a worn dark jacket reaches over the seat back, holding out a phone with an active call screen glowing pale white. Minjae, a Korean man in his mid-30s in a dark charcoal wool coat, turns his head slightly, his face split by the phone’s cold light, unwilling to take it. Green fluorescent flicker, tight framing, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '전화 — 수화기 너머 목소리로 이어짐',
              },
              {
                id: '3am-bus-ep4-s3',
                title: '장면 3 · 12층 LEE',
                start: 16,
                end: 24,
                camera: '클로즈업 → 회상 플래시백',
                lighting: '따뜻한 팀장실 조명 vs 차내 어둠',
                narration: '12층 LEE는, 내가 매일 아침 문을 열어 주던 사람이었다.',
                dialogue: '3.2테라가 문제가 아니야. 네가 찍은 그 사진 한 장이 문제지.',
                prompt:
                  'Cinematic thriller film shot, 16:9. Flashback intercut into the dark bus: a Korean man in his early 50s with short greying hair, wearing a dark grey suit and a loosened tie (Lee Jaehyuk), stands beside a corner-office window at night holding a paper cup of coffee, half-turned toward camera with a calm, tired smile, warm desk-lamp light behind him and the Seoul skyline beyond the glass. In the lower frame edge Minjae’s hand grips the phone at his ear. Slightly desaturated memory look, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '이재혁 팀장 첫 등장 — 지상 증거의 진짜 이유',
              },
              {
                id: '3am-bus-ep4-s4',
                title: '장면 4 · 민재의 선택',
                start: 24,
                end: 32,
                camera: '익스트림 클로즈업 · 손과 좌석 틈',
                lighting: '화면광이 꺼지는 순간의 암흑',
                narration: '나는 지운 척했다. 사진은 지우지 않고, 좌석 틈으로 밀어 넣었다.',
                dialogue: '…지웠습니다.',
                prompt:
                  'Cinematic thriller film shot, 16:9. Extreme close-up in the dark bus interior: Minjae’s thumb slides across a phone screen and the glow dies, then his other hand pushes the phone down into the narrow gap between the seat cushion and the wall panel, the sleeve of his dark charcoal wool coat bunched at his wrist. A sliver of cold green fluorescent light falls across his forearm. Very shallow depth of field, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '민재의 선택 — 증거를 숨기고 순응하는 척',
              },
              {
                id: '3am-bus-ep4-s5',
                title: '장면 5 · 예고 · 시화공단',
                start: 32,
                end: 40,
                camera: '와이드 · 버스 전면 → 철문',
                lighting: '터널 출구의 하얀 광 · 공단 나트륨등',
                narration: '터널 끝에 불이 켜졌다. 시화공단. 철문이 우리를 기다리고 있었다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. The unmarked old bus rolls out of a tunnel exit into the rain at night, headlights sweeping across a chain-link fence and a heavy steel gate of an empty industrial yard, a weathered blue road sign reading SIHWA INDUSTRIAL COMPLEX beside the road. Through the wet rear window, Minjae’s silhouette is small and still, the broad-shouldered man’s hand resting on his shoulder. Cold white exit light behind, sodium lamps ahead, photorealistic, 8k, film grain, cliffhanger framing.',
                status: 'pending',
                memo: '5회차 예고 — 시화공단 폐차고지 진입',
              },
            ],
          },
          {
            id: '3am-bus-ep5',
            no: 5,
            title: '5회차 · 철문 안',
            date: '2026-12-12',
            topic: '범죄 스릴러',
            summary:
              '번호 없는 버스가 시화공단 철문을 지나 폐차장 안으로 들어서고, 철문은 저절로 닫힌다. 작업등 아래에는 똑같이 생긴 버스가 일곱 대 서 있고, 세 시간 동안 한마디도 없던 기사가 처음으로 뒤를 돌아본다. 검은 세단의 회사 주차 스티커와 컨테이너 사무실의 서류를 본 민재는, 이것이 즉흥적인 납치가 아니라 회사 안쪽에서 설계된 계획임을 깨닫는다.',
            scenes: [
              {
                id: '3am-bus-ep5-s1',
                title: '장면 1 · 닫히는 철문',
                start: 0,
                end: 8,
                camera: '와이드 · 차량 뒷유리 너머',
                lighting: '나트륨등 · 젖은 철망',
                narration: '철문은 버스가 지나간 뒤에 닫혔다. 누가 손대지도 않았는데.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. View through the rain-streaked rear window of an old city bus at night as it rolls into an empty industrial yard: a heavy steel gate with chain-link mesh swings shut behind the bus on its own, a rusted chain and padlock hanging from it, sodium lamps flaring in the drizzle and wet asphalt reflecting the orange light. In the blurry foreground the back of Minjae’s head and the collar of his dark charcoal wool coat, the broad-shouldered man in a worn dark jacket out of focus beside him. Shallow depth of field, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '전개 시작 — 4회차 예고의 시화공단 철문 직후',
              },
              {
                id: '3am-bus-ep5-s2',
                title: '장면 2 · 같은 버스들',
                start: 8,
                end: 16,
                camera: '미디엄 · 창밖 → 객석',
                lighting: '작업등 백색 · 차내 암흑',
                narration: '차고지에는 우리가 탄 것과 똑같은 버스가 일곱 대 서 있었다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Interior of the dark bus looking out through the side windows: a row of seven identical unmarked old city buses parked nose-in under harsh white work lights across a vast scrap yard, their blank route displays dark, chain-link fence and stacked car shells behind them. In the foreground the silhouette of empty seats and Minjae’s shoulder in a dark charcoal wool coat, a patch of his breath fogging the cold glass. Strong light-and-dark contrast, wet concrete, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '규모 확인 — 반복된 같은 수법, 조직적인 범행',
              },
              {
                id: '3am-bus-ep5-s3',
                title: '장면 3 · 처음으로 돌아본 기사',
                start: 16,
                end: 24,
                camera: '프런트 미디엄 · 운전석',
                lighting: '녹색 형광등 · 계기판 불빛',
                narration: '세 시간 동안 한마디도 없던 기사가, 처음으로 뒤를 돌아봤다.',
                dialogue: '여기서 내리세요.',
                prompt:
                  'Cinematic thriller film shot, 16:9. Medium shot from the aisle of the parked bus: the driver, a lean Korean man in his late 50s wearing a dark flat cap and a navy work jacket, half-turns in his seat toward the camera for the first time, his face half in shadow under the cap brim, green dashboard light on his weathered cheek, one hand still on the steering wheel. Cold flickering fluorescent tube overhead, dust hanging in the air, deep shadow behind him, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '기사의 첫 말 — 침묵의 종료',
              },
              {
                id: '3am-bus-ep5-s4',
                title: '장면 4 · 즉흥이 아니었다',
                start: 24,
                end: 32,
                camera: '로우 앵글 와이드 · 차고지 전경',
                lighting: '작업등 · 검은 세단 반사광',
                narration: '검은 세단의 앞유리에는, 우리 회사 주차 스티커가 붙어 있었다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Low-angle wide shot of the scrap yard apron outside the bus door: three men in dark work jackets stand waiting under white work lights beside a black sedan whose windshield holds a small square parking permit sticker with a corporate logo, a fourth man aiming a heavy flashlight at the ground. In the right foreground, seen from behind and slightly out of focus, Minjae in his dark charcoal wool coat steps down the bus stairs with his black backpack on one shoulder. Wet asphalt, steam from a vent, cold white light against deep night, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '회사 주차 스티커 — 배후가 회사 안쪽임을 암시',
              },
              {
                id: '3am-bus-ep5-s5',
                title: '장면 5 · 예고 · 서류가 있는 방',
                start: 32,
                end: 40,
                camera: '미디엄 · 컨테이너 사무실 창',
                lighting: '형광등 · 창유리 반사',
                narration: '컨테이너 사무실 문이 열렸다. 그 안 책상 위에는, 우리 회사 서류가 놓여 있었다.',
                dialogue: '',
                prompt:
                  'Cinematic thriller film shot, 16:9. Medium shot across the dark yard toward a lit container-office window: through the rain-streaked glass, a stack of company security documents with a printed corporate header lies open on a metal desk beside a desk phone and a paper cup, a man’s back in a dark suit bent over them, the fluorescent tube above buzzing. In the foreground the wet chain-link fence and the shoulder of Minjae’s dark charcoal wool coat, his reflection faint in the glass. Cold green-white light, heavy shadows, photorealistic, 8k, film grain, cliffhanger framing.',
                status: 'pending',
                memo: '6회차 예고 — 회사 서류와 컨테이너 사무실의 사내 배후',
              },
            ],
          },
        ],
      },
      {
        id: 'xmas-bells',
        title: '12월 24일, 서울의 종소리',
        titleEn: 'Christmas Bells of Seoul',
        date: '2026-12-02',
        topic: '크리스마스 드라마',
        status: 'waiting',
        kind: 'film',
        deviceId: 'home',
        spec: { ...SERIES_SPEC },
        format: '16:9 시네마틱 현실 드라마(판타지 0%) · 총 20부작 · 1회 40초(8초 × 5장면)',
        character: '지훈 — 30대 초반 한국인 남성 · 짙은 카멜 코트 · 작은 선물 상자',
        due: '2026-12-02',
        notes: [
          '현재 시점(2026년 12월 24일 서울) · 판타지 요소 0%, 100% 현실 사건',
          '총 20부작 · 1회 40초(8초 × 5장면) · 하루 50크레딧 (총 13분 20초)',
          '구성: 발단 1~4회 → 전개 5~12회 → 절정 13~16회 → 파국 17~20회',
          '배경: 압구정 현대백화점 크리스마스 마을 → 삼성역 스타필드 별마당 도서관 → 눈 내리는 서울 야경',
          '🏠 집컴 계정 배정 — 기획안 확정 2026-12-02',
        ],
        episodes: [
          { no: 1, stage: '발단', title: '작년 겨울 압구정 거리에서 처음 손을 잡았던 따뜻한 회상과 3년째 연애' },
          { no: 2, stage: '발단', title: '지훈의 소소한 일상, 수아를 위해 연말 휴가와 레스토랑을 몰래 예약하는 밤' },
          { no: 3, stage: '발단', title: '압구정 현대백화점 크리스마스 마을 데이트, 수아가 쇼윈도 반지를 눈여겨보는 순간' },
          { no: 4, stage: '발단', title: '그 반지를 몰래 사러 다시 찾은 지훈, 12월 24일 프러포즈를 결심' },
          { no: 5, stage: '전개', title: '수아 회사의 연말 대형 프로젝트 시작, 야근이 잦아지며 피곤해하는 수아' },
          { no: 6, stage: '전개', title: '프로젝트 팀장 서진의 등장, 수아에게 잦아지는 업무 연락과 배려' },
          { no: 7, stage: '전개', title: '지훈과의 주말 약속 당일 취소, 혼자 남산 근처 카페에서 기다리다 돌아오는 지훈' },
          { no: 8, stage: '전개', title: '회사 앞까지 커피를 사 들고 갔다가 서진과 함께 나오는 수아를 멀리서 봄' },
          { no: 9, stage: '전개', title: '반지 각인을 마치고 집에 숨겨두는 지훈, 반면 말수가 줄어든 수아' },
          { no: 10, stage: '전개', title: '12월 22일 밤, “이브엔 꼭 보자”는 지훈과 애매하게 고개만 끄덕이는 수아' },
          { no: 11, stage: '전개', title: '12월 23일 삼성역 코엑스 몰, 거래처 미팅 후 선물을 고르던 중 스친 낯선 기류' },
          { no: 12, stage: '전개', title: '이브 전날 밤, “내일 7시 별마당 트리 앞” 마지막 확인 통화' },
          { no: 13, stage: '절정', title: '12월 24일 오후, 정장을 차려입고 반지와 꽃을 챙겨 설레며 집을 나서는 지훈' },
          { no: 14, stage: '절정', title: '7시 삼성역 스타필드 별마당 도서관 도착, 인파 속에서 연락이 닿지 않아 초조해지는 시간' },
          { no: 15, stage: '절정', title: '7시 40분, 별마당 트리 반대편 인파 속에서 서진과 나란히 웃으며 사진 찍는 수아 발견' },
          { no: 16, stage: '절정', title: '그 순간 울린 폰 — “미안, 오늘 갑작스런 야근이라 못 갈 것 같아” 문자 후 얼어붙는 지훈' },
          { no: 17, stage: '파국', title: '결국 다가가 마주 선 세 사람, 캐럴이 울려 퍼지는 트리 아래서의 정적과 변명' },
          { no: 18, stage: '파국', title: '아무 말 없이 등을 돌려 삼성역 밖 눈 내리는 거리로 걸어 나오는 지훈' },
          { no: 19, stage: '파국', title: '뒤늦게 걸려오는 수아의 전화와 사과 메시지, 받지 않고 압구정 크리스마스 마을을 홀로 걷는 밤' },
          { no: 20, stage: '파국', title: '작년에 함께 웃었던 그 벤치 위에 반지 상자를 조용히 내려놓고, 화려한 서울의 불빛을 뒤로한 채 사라지는 뒷모습' },
        ],
        scenes: [
          {
            id: 'xmas-bells-s1',
            title: '1회 · 압구정 크리스마스 마을을 걷는 지훈',
            start: 0,
            end: 8,
            camera: '뒤에서 따라가는 슬로우 트래킹',
            lighting: '따뜻한 골든 페어리 라이트 · 눈',
            narration: '12월 24일 밤, 압구정은 온통 불빛이었다.',
            dialogue: '',
            prompt: XMAS_PROMPTS.s1,
            status: 'pending',
            memo: '1회차 발단',
          },
          {
            id: 'xmas-bells-s2',
            title: '1회 · 쇼윈도 앞, 반지 고르기',
            start: 8,
            end: 16,
            camera: '쇼윈도 너머 어깨 너머 클로즈업',
            lighting: '주얼리 매장 스포트라이트 · 유리 반사',
            narration: '쇼윈도 앞에서 한참을 망설였다.',
            dialogue: '',
            prompt: XMAS_PROMPTS.s2,
            status: 'pending',
            memo: '1회차 발단',
          },
          {
            id: 'xmas-bells-s3',
            title: '1회 · 반지 상자를 주머니에 넣으며',
            start: 16,
            end: 24,
            camera: '손 클로즈업 · 미디엄',
            lighting: '따뜻한 매장 조명 → 거리 불빛',
            narration: '작은 상자를 주머니 깊숙이 넣고, 한 번 더 만져 보았다.',
            dialogue: '',
            prompt: XMAS_PROMPTS.s3,
            status: 'pending',
            memo: '1회차 발단',
          },
          {
            id: 'xmas-bells-s4',
            title: '1회 · 이브 약속 통화',
            start: 24,
            end: 32,
            camera: '미디엄 샷 · 자연스러운 거리 조명',
            lighting: '가로등 · 내리는 눈',
            narration: '"내일 저녁, 별마당 트리 앞에서 보자."',
            dialogue: '',
            prompt: XMAS_PROMPTS.s4,
            status: 'pending',
            memo: '1회차 발단',
          },
          {
            id: 'xmas-bells-s5',
            title: '1회 · 화려한 불빛 아래 기대에 찬 뒷모습',
            start: 32,
            end: 40,
            camera: '와이드 · 뒤에서 멀어지는 인물',
            lighting: '거리 가득한 크리스마스 조명 · 눈',
            narration: '그때는 몰랐다. 그 불빛이 이렇게 아프게 남을 줄은.',
            dialogue: '',
            prompt: XMAS_PROMPTS.s5,
            status: 'pending',
            memo: '1회차 마지막 장면 — 2회 예고 연결',
          },
        ],
        storyboards: [
          {
            id: 'xmas-bells-ep2',
            no: 2,
            title: '2회차 · 조용히 준비한 밤',
            date: '2026-12-09',
            topic: '크리스마스 드라마',
            summary:
              '12월 초, 지훈은 연말 휴가와 레스토랑을 몰래 예약하고 달력에 24일을 표시한다. 수아의 “아마도”라는 늦은 답이 유난히 오래 마음에 남는다.',
            scenes: [
              {
                id: 'xmas-bells-ep2-s1',
                title: '장면 1 · 조용한 원룸의 계획',
                start: 0,
                end: 8,
                camera: '미디엄 샷 · 옆에서',
                lighting: '따뜻한 스탠드 조명 vs 푸른 창밖',
                narration: '12월 초, 나는 조용히 연말 계획을 세우기 시작했다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Cozy small Seoul apartment at night in early December, warm desk lamp glow. A Korean man in his early 30s with short neatly styled dark hair, wearing a cream knit sweater (Jihoon), sits at a wooden desk with a laptop showing a year-end leave request form and a restaurant reservation page; his camel wool coat is draped over the chair behind him. Medium shot from the side, warm tungsten light against a cold blue window, photorealistic, 8k, shallow depth of field.',
                status: 'pending',
                memo: '2회차 발단 — 12월 초 회상',
              },
              {
                id: 'xmas-bells-ep2-s2',
                title: '장면 2 · 24일 저녁 7시, 두 명',
                start: 8,
                end: 16,
                camera: '미디엄 클로즈업',
                lighting: '따뜻한 실내 조명',
                narration: '',
                dialogue: '네, 24일 저녁 7시, 두 명이요. 창가 자리로 부탁드립니다.',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Close-up of Jihoon holding his phone to his ear with a small hopeful smile, a reservation confirmation page visible on the laptop screen beside him, warm lamp light on his face and the dark apartment behind. Photorealistic, 8k, intimate film grain.',
                status: 'pending',
                memo: '예약 통화 — 프러포즈 준비',
              },
              {
                id: 'xmas-bells-ep2-s3',
                title: '장면 3 · 늦게 온 대답',
                start: 16,
                end: 24,
                camera: '어깨 너머 클로즈업 · 휴대폰 화면',
                lighting: '화면광 · 어두운 방',
                narration: '대답은 늦게 왔고, 마지막 물음표가 오래 남았다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Over-the-shoulder close-up of the phone screen in Jihoon’s hand: a messaging app showing a short message asking about Christmas Eve and her late reply ending in a hesitant question mark; his thumb hovers above the keyboard, the screen reflected in his eyes. Warm dim room light, photorealistic, 8k.',
                status: 'pending',
                memo: '복선 — 수아의 “아마도”',
              },
              {
                id: 'xmas-bells-ep2-s4',
                title: '장면 4 · 적어 두는 밤',
                start: 24,
                end: 32,
                camera: '탑다운 클로즈업',
                lighting: '책상 스탠드 한 줄기',
                narration: '그래도 나는 준비했다. 그게 내가 할 수 있는 전부였으니까.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Top-down close-up of a wooden desk: a small notebook with a circled ring photograph, a sticky note with Korean handwriting reading 24일 19:00 별마당, and Jihoon’s hand with a pen finishing the line. Warm pool of desk-lamp light, soft shadows, photorealistic, 8k.',
                status: 'pending',
                memo: '수첩에 약속 시간 기록',
              },
              {
                id: 'xmas-bells-ep2-s5',
                title: '장면 5 · 예고 · 창밖의 눈',
                start: 32,
                end: 40,
                camera: '와이드 미디엄 · 창가',
                lighting: '푸른 밤 · 따뜻한 실내광',
                narration: '그때는 그 물음표가 예고였다는 걸 몰랐다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Jihoon stands at his apartment window looking out at snow falling over Seoul apartment blocks at night, his faint reflection in the glass and a wall calendar with the 24th circled in red behind him. Wide medium shot, cool blue night against warm interior light, quiet melancholy, photorealistic, 8k.',
                status: 'pending',
                memo: '3회차 예고 — 24일을 기다리는 밤',
              },
            ],
          },
          {
            id: 'xmas-bells-ep3',
            no: 3,
            title: '3회차 · 코트 안주머니의 무게',
            date: '2026-12-10',
            topic: '크리스마스 드라마',
            summary:
              '각인을 마친 반지 케이스를 코트 안주머니에 넣은 지훈이 퇴근길 삼성역 별마당 트리 앞으로 향한다. 통화 속 수아의 목소리는 평소보다 한 박자 늦고, 트리 앞에서 마주친 그녀의 웃음은 지훈을 보기 전까지 다른 곳을 향해 있었다.',
            scenes: [
              {
                id: 'xmas-bells-ep3-s1',
                title: '장면 1 · 안주머니를 한 번 눌러 확인',
                start: 0,
                end: 8,
                camera: '미디엄 샷 · 사무실 로비',
                lighting: '차가운 사무실 조명 vs 거리 네온',
                narration: '각인을 맡긴 반지는, 그날 오후 내 코트 안주머니에 들어왔다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Modern Seoul office lobby at dusk in December. A Korean man in his early 30s with short neatly styled dark hair, wearing a camel wool coat over a dark sweater (Jihoon), pauses by the glass entrance doors and presses one hand lightly against the inner chest pocket of his coat, checking it is there. Revolving doors behind him with cold white office light, warm street neon and early Christmas lights visible through the glass. Medium shot from the side, photorealistic, 8k, shallow depth of field.',
                status: 'pending',
                memo: '3회차 발단 — 반지 케이스를 품은 퇴근길',
              },
              {
                id: 'xmas-bells-ep3-s2',
                title: '장면 2 · 별마당 트리 앞에서',
                start: 8,
                end: 16,
                camera: '클로즈업 · 휴대폰 화면',
                lighting: '화면광 · 지하철 실내광',
                narration: '“오늘 7시, 별마당 트리 앞.” 나는 그 문장을 두 번 확인했다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Inside a Seoul subway car at evening rush hour. Close-up of Jihoon’s hands in the camel wool coat holding his phone, a messaging conversation open with a short message reading a time and a meeting place, his thumb resting on the screen. Warm interior light, blurred commuters reflected in the dark window behind, a thin line of the coat pocket visible at the bottom of frame. Photorealistic, 8k, intimate film grain.',
                status: 'pending',
                memo: '약속 확인 — 7시 별마당 트리 앞',
              },
              {
                id: 'xmas-bells-ep3-s3',
                title: '장면 3 · 한 박자 늦은 목소리',
                start: 16,
                end: 24,
                camera: '미디엄 샷 · 통화',
                lighting: '역 출구 조명 · 내리는 눈',
                narration: '',
                dialogue: '응, 지금 회사에서 나왔어. 조금 늦을 수도 있어… 미안. / 괜찮아, 기다릴게.',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Jihoon in his camel wool coat stands at a subway station exit at night, phone pressed to his ear with a small forced smile, his breath fogging in the cold air, light snow starting to fall past the station canopy. Distant crowd noise, warm shop lights behind him, a faint hesitation in his eyes that does not match his smile. Medium shot, natural street lighting, photorealistic, 8k.',
                status: 'pending',
                memo: '통화 — 수아의 한 박자 늦은 대답(복선)',
              },
              {
                id: 'xmas-bells-ep3-s4',
                title: '장면 4 · 트리 아래, 사람들 사이',
                start: 24,
                end: 32,
                camera: '와이드 미디엄 · 에스컬레이터 쪽',
                lighting: '별마당 골든 트리 조명 · 사람들 보케',
                narration: '별마당의 트리는 작년과 똑같이, 너무 밝았다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Inside Starfield Library at COEX Samseong Station in Seoul, towering illuminated bookshelves and a colossal glowing golden Christmas tree. Jihoon in his camel wool coat stands alone among the holiday crowd in the lower foreground, seen from behind at three-quarter angle, hands in his pockets, looking toward the escalators where new arrivals come up. Warm golden bokeh, blurred shoppers, photorealistic, 8k, cinematic composition.',
                status: 'pending',
                memo: '도착 — 트리 앞에서 기다리는 지훈',
              },
              {
                id: 'xmas-bells-ep3-s5',
                title: '장면 5 · 예고 · 다른 곳을 향한 웃음',
                start: 32,
                end: 40,
                camera: '롱 렌즈 · 인파 너머 클로즈업',
                lighting: '트리 골든광 · 눈 내리는 유리벽',
                narration: '그녀가 웃고 있었다. 다만 그 웃음은, 나를 보기 전까지 다른 곳을 향해 있었다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Telephoto shot across the crowded library floor: Sua, a Korean woman in her early 30s with long dark hair, a light grey wool coat and a wine-red scarf, steps up the escalator laughing openly, half turned toward a tall Korean man in a dark navy overcoat beside her whose face is out of frame. In the blurred foreground, Jihoon’s shoulder and the back of his camel wool coat edge into shot, his head beginning to turn. Golden tree lights, snow through the glass wall, photorealistic, 8k, restrained unsettling mood.',
                status: 'pending',
                memo: '4회차 예고 — 낯선 남자와 함께 웃는 수아(서진 첫 암시)',
              },
            ],
          },
          {
            id: 'xmas-bells-ep4',
            no: 4,
            title: '4회차 · 반차라는 한마디',
            date: '2026-12-11',
            topic: '크리스마스 드라마',
            summary:
              '지훈은 인파를 지나 수아 앞에 선다. 옆에는 처음 보는 남자, 서진. 서진은 지훈의 이름을 알고 손을 내밀고, 수아는 “회사 사람들과 잠깐”이라고 말한다. 그러나 서진의 “오늘 반차 쓰고도 나왔네요”라는 한마디가 지훈이 들은 하루 종일 야근과 어긋난다.',
            scenes: [
              {
                id: 'xmas-bells-ep4-s1',
                title: '장면 1 · 사람들 사이로',
                start: 0,
                end: 8,
                camera: '핸드헬드 · 뒤에서 따라가기',
                lighting: '별마당 골든 트리 조명 · 사람들 보케',
                narration: '나는 그 웃음이 누구를 향한 건지 확인하러, 인파를 가로질렀다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Inside Starfield Library at COEX in Seoul on Christmas Eve: towering illuminated bookshelves and a colossal glowing golden Christmas tree. A Korean man in his early 30s with short neatly styled dark hair, wearing a camel wool coat (Jihoon), walks through the holiday crowd seen from behind at three-quarter angle, shoulders squared, people parting around him. Warm golden bokeh, handheld camera, shallow depth of field, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '4회차 발단 마무리 — 3회차 예고의 인파 속으로',
              },
              {
                id: 'xmas-bells-ep4-s2',
                title: '장면 2 · 먼저 멈춘 웃음',
                start: 8,
                end: 16,
                camera: '롱 렌즈 · 인파 너머 클로즈업',
                lighting: '트리 골든광 · 유리벽의 눈',
                narration: '그녀가 나를 봤다. 웃음이 먼저 멈추고, 표정이 한 박자 늦게 따라왔다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Telephoto close-up across the crowded library floor: Sua, a Korean woman in her early 30s with long dark hair, a light grey wool coat and a wine-red scarf, has just noticed someone out of frame; her open laugh fades, lips still parted, eyes widening with something like guilt. The blurred shoulder of a tall man in a dark navy overcoat fills the foreground beside her. Golden tree lights and snow beyond the glass wall, photorealistic, 8k, restrained tension.',
                status: 'pending',
                memo: '목격 — 웃음이 멈추는 순간',
              },
              {
                id: 'xmas-bells-ep4-s3',
                title: '장면 3 · 처음 보는 사람',
                start: 16,
                end: 24,
                camera: '미디엄 쓰리샷',
                lighting: '골든 트리 조명 · 따뜻한 매장광',
                narration: '그 남자는, 내 이름을 알고 있었다.',
                dialogue: '지훈 씨죠. 수아 씨한테 얘기 많이 들었어요. 서진입니다.',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Three-shot in front of the giant golden Christmas tree: a tall Korean man in his late 30s with neatly combed dark hair and a dark navy overcoat (Seojin) extends his hand with a composed, polite smile; Jihoon in his camel wool coat takes it, his expression carefully neutral; Sua in the wine-red scarf stands half a step between them, eyes lowered. Warm golden light, blurred shoppers and book towers behind, photorealistic, 8k, natural staging.',
                status: 'pending',
                memo: '서진 첫 대면 — 지훈의 이름을 아는 남자',
              },
              {
                id: 'xmas-bells-ep4-s4',
                title: '장면 4 · 어긋난 한마디',
                start: 24,
                end: 32,
                camera: '미디엄 클로즈업 · 세 사람 사이',
                lighting: '트리 골든광 · 지훈 얼굴의 반그늘',
                narration: '반차. 나는 오늘 종일 야근이라고 들었는데.',
                dialogue: '회사 사람들이랑 잠깐 모인 거야. 금방 갈게. / 오늘 반차 쓰고도 나오셨네요. 팀 회식은 취소됐을 텐데.',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Tight medium close-up: Jihoon in his camel wool coat stands very still, a polite smile freezing on his face while his eyes go distant, the golden tree light cutting across one cheek. Slightly behind him Sua looks away toward the floor, her gloved hand tightening on her bag strap, and Seojin’s calm profile at the frame edge. Holiday crowd blurred into warm bokeh, photorealistic, 8k, quiet dread.',
                status: 'pending',
                memo: '실마리 — 반차와 야근이 어긋남',
              },
              {
                id: 'xmas-bells-ep4-s5',
                title: '장면 5 · 예고 · 이사 서류',
                start: 32,
                end: 40,
                camera: '와이드 미디엄 → 롱 렌즈',
                lighting: '캐럴 조명 · 유리벽 반사',
                narration: '이사. 그 말이 무슨 뜻인지, 아직 아무도 설명해 주지 않았다.',
                dialogue: '이사 서류는 새해에 정리하죠. 결정은 수아 씨 몫이니까.',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Wide medium shot under the towering golden tree: Seojin in his dark navy overcoat turns away into the crowd, raising one hand in a light farewell; Sua’s head snaps toward him with a flash of alarm, her wine-red scarf slipping off her shoulder; Jihoon in his camel wool coat remains facing away from camera, motionless while the holiday crowd flows around him. Warm carol lights, glass wall reflecting snow, photorealistic, 8k, uneasy cliffhanger framing.',
                status: 'pending',
                memo: '5회차 예고 — 이사 서류와 수아의 결정',
              },
            ],
          },
          {
            id: 'xmas-bells-ep5',
            no: 5,
            title: '5회차 · 이사 서류의 의미',
            date: '2026-12-12',
            topic: '크리스마스 드라마',
            summary:
              '별마당 트리 아래에서 지훈은 수아의 손을 조용히 풀고 돌아온다. 다음 날 그녀의 오피스텔 문 앞에 선 그는 테이프로 봉한 상자와 부동산 매물 시트를 본다. 수아는 새해에 회사 근처로 옮길 생각이라 말하고, 탁자 위 이사 견적서에는 한 사람 몫이 아닌 숫자가 적혀 있다.',
            scenes: [
              {
                id: 'xmas-bells-ep5-s1',
                title: '장면 1 · 풀려난 손',
                start: 0,
                end: 8,
                camera: '미디엄 클로즈업 · 소매와 손',
                lighting: '골든 트리 조명 · 인파 보케',
                narration: '그녀가 내 소매를 잡았다. 나는 그 손을 아주 천천히 풀었다.',
                dialogue: '지훈아, 잠깐만. 설명할게.',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Medium close-up under the towering golden Christmas tree at Starfield Library: Sua, a Korean woman in her early 30s with long dark hair, a light grey wool coat and a wine-red scarf, has caught Jihoon’s coat sleeve in both hands, her face pleading; Jihoon, a Korean man in his early 30s wearing a camel wool coat, is half turned away, gently closing his hand over hers to loosen her grip, eyes lowered. Warm golden lights melting into bokeh, holiday crowd blurred behind them, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '전개 시작 — 4회차 트리 아래 직후',
              },
              {
                id: 'xmas-bells-ep5-s2',
                title: '장면 2 · 돌아오는 지하철',
                start: 8,
                end: 16,
                camera: '미디엄 · 창가 좌석',
                lighting: '형광등 · 터널 창 반사',
                narration: '돌아오는 지하철은 조용했다. 주머니 속 상자는 끝까지 열지 않았다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. A late-night subway car in Seoul, nearly empty: Jihoon, a Korean man in his early 30s in a camel wool coat, sits by the window with snow melting on his shoulders and hair, one hand resting on a small velvet ring box in his lap, unopened, his reflection doubled in the dark glass as tunnel lights sweep past. Cold fluorescent light overhead, one sleeping passenger far down the car, photorealistic, 8k, quiet melancholy, film grain.',
                status: 'pending',
                memo: '돌아오는 길 — 반지 상자는 열지 않음',
              },
              {
                id: 'xmas-bells-ep5-s3',
                title: '장면 3 · 문 앞에서',
                start: 16,
                end: 24,
                camera: '와이드 · 복도',
                lighting: '복도 형광등 · 창밖 흐린 눈',
                narration: '다음 날, 나는 그녀의 집 문 앞에 섰다. 초인종을 누르기까지 오 분이 걸렸다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Narrow corridor of a Seoul officetel on a grey snowy afternoon: Jihoon in his camel wool coat stands before a pale door, one hand raised toward the doorbell and not touching it, shoulders slightly bowed, a plastic bag of fruit hanging from his other wrist. Beyond the small window at the corridor’s end, snow falls over the city. Cold window light on the concrete walls, a warm strip of lamp glow under the door, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '다음 날 — 오피스텔 문 앞',
              },
              {
                id: 'xmas-bells-ep5-s4',
                title: '장면 4 · 테이프로 봉한 상자',
                start: 24,
                end: 32,
                camera: '미디엄 · 문 너머 거실',
                lighting: '거실 스탠드 · 창밖 눈빛',
                narration: '문이 열렸고, 거실에는 테이프로 봉한 상자가 쌓여 있었다.',
                dialogue: '새해에 회사 근처로 옮기려고. …아직 안 정했어.',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Medium shot from the doorway of a small Seoul officetel as Sua, in a light grey knit sweater with her wine-red scarf hanging loose on her shoulders, holds the door open with a tired, caught expression; behind her the living room is half packed: stacked cardboard boxes sealed with tape, a rolled rug, a bare bookshelf, and a printed real-estate listing sheet lying on the low table. Jihoon’s blurred camel-coated shoulder in the foreground. Grey window light, warm floor lamp, photorealistic, 8k, film grain.',
                status: 'pending',
                memo: '이사의 실체 — 반쯤 싸인 집',
              },
              {
                id: 'xmas-bells-ep5-s5',
                title: '장면 5 · 예고 · 두 사람 몫',
                start: 32,
                end: 40,
                camera: '탑다운 클로즈업 · 견적서',
                lighting: '따뜻한 스탠드 · 종이 질감',
                narration: '견적서에는, 한 사람 몫이 아닌 숫자가 적혀 있었다.',
                dialogue: '',
                prompt:
                  'Cinematic realistic drama shot, 16:9. Top-down close-up of a low wooden table in the half-packed officetel: a moving-company estimate sheet with a January move date and a line reading 2-PERSON HOUSEHOLD circled in blue pen, beside it a realtor’s listing printout with two apartment floor plans, a small stack of business cards and a cooling cup of tea, and the edge of Jihoon’s hand in a camel coat sleeve resting motionless at the frame edge. Warm lamp light from the left, cold snow light from the window, photorealistic, 8k, shallow depth of field, uneasy cliffhanger framing.',
                status: 'pending',
                memo: '6회차 예고 — 두 사람 몫 견적서, 서진과의 관계 암시',
              },
            ],
          },
        ],
      },
      {
        id: 'apgujeong-guest',
        title: '압구정의 작은 손님',
        titleEn: 'A Small Guest in Apgujeong',
        date: '2026-12-03',
        topic: '크리스마스 드라마',
        status: 'waiting',
        kind: 'film',
        deviceId: '',
        spec: { ...SHORT_SPEC },
        episodes: [],
        format:
          '16:9 시네마틱 힐링 드라마 · 단편 40초 (8초 × 5장면) · 압구정 현대백화점 크리스마스 마을 → 삼성역 스타필드 별마당 도서관',
        character:
          '도현 — 30대 초반 한국인 남성 · 짙은 그레이 울 코트 · 검은 목도리 / 뭉치 — 작은 크림색 포메라니안 · 빨간 체크무늬 목줄 · 황동 이름표 / 수진 — 30대 초반 한국인 여성 · 아이보리 롱패딩 · 붉은 니트 장갑',
        due: '',
        notes: [
          '2026-12-02 01:53 기획 확정 — 크리스마스 단편 40초(8초 × 5장면), 압구정·삼성역 배경',
          '장면 1~5 전부 실제 대사·프롬프트 채움 — 별도 예고 슬롯 없이 완결되는 단편',
          '🏠 집컴 후속 단편 후보 — 《12월 24일, 서울의 종소리》를 갈아 끼우지 않고 별도 카드로 추가(기기 배정은 아직 그대로)',
          '캐릭터셋 프롬프트는 확정된 외형 설명(코트·목줄·패딩 등)으로 Flow 레퍼런스 시트용 영문 프롬프트를 맞춘 것',
        ],
        characters: APGUJEONG_CHARACTERS.map((c) => ({ ...c })),
        scenes: [
          {
            id: 'apgujeong-guest-s1',
            title: '장면 1 · 발밑의 작은 손님',
            start: 0,
            end: 8,
            camera: '와이드 → 로우 앵글',
            lighting: '따뜻한 골든 불빛 · 눈 내리는 밤',
            narration: '크리스마스이브 밤, 누구보다 혼자였던 내 앞에 작은 손님이 찾아왔다.',
            dialogue: '',
            prompt: APGUJEONG_PROMPTS.s1,
            status: 'pending',
            memo: '',
          },
          {
            id: 'apgujeong-guest-s2',
            title: '장면 2 · 이름표 확인과 동행',
            start: 8,
            end: 16,
            camera: '클로즈업 → 미디엄 샷',
            lighting: '따뜻한 가로등 · 내리는 눈',
            narration: '',
            dialogue: '어휴… 집이 삼성역 쪽이네. 일단 가자, 나도 그쪽이야.',
            prompt: APGUJEONG_PROMPTS.s2,
            status: 'pending',
            memo: '',
          },
          {
            id: 'apgujeong-guest-s3',
            title: '장면 3 · 처음 지은 미소',
            start: 16,
            end: 24,
            camera: '미디엄 클로즈업',
            lighting: '별마당 트리 골든 조명 · 조명 책장',
            narration: '차가웠던 겨울 바람 사이로, 이상하게 마음이 조금씩 풀렸다.',
            dialogue: '',
            prompt: APGUJEONG_PROMPTS.s3,
            status: 'pending',
            memo: '',
          },
          {
            id: 'apgujeong-guest-s4',
            title: '장면 4 · 트리 앞에서의 극적 재회',
            start: 24,
            end: 32,
            camera: '미디엄 투샷',
            lighting: '눈 내리는 삼성역 거리 · 크리스마스 조명',
            narration: '',
            dialogue: '뭉치야! 정말 감사합니다… 혹시 괜찮으시면 따뜻한 차 한 잔 하실래요?',
            prompt: APGUJEONG_PROMPTS.s4,
            status: 'pending',
            memo: '',
          },
          {
            id: 'apgujeong-guest-s5',
            title: '장면 5 · 나란히 걷는 밤',
            start: 32,
            end: 40,
            camera: '롱 샷 틸트 업',
            lighting: '화려한 서울 크리스마스 거리 · 눈',
            narration: '그날 밤, 나에게도 조금 늦은 크리스마스 선물이 도착했다.',
            dialogue: '',
            prompt: APGUJEONG_PROMPTS.s5,
            status: 'pending',
            memo: '단편 마지막 장면 — 완결',
          },
        ],
      },
      {
        id: 'matrix-code-return',
        title: '매트릭스: 코드의 귀환',
        titleEn: 'The Matrix: Return of the Code',
        date: '2026-12-03',
        topic: '사이버펑크 SF',
        status: 'waiting',
        kind: 'film',
        deviceId: '',
        spec: { ...SERIES_SPEC, totalSeconds: 40, label: '1회차 40초 (8초 × 5장면 / 일 50크레딧) · 20부작 연재 예정' },
        episodes: [],
        format:
          '16:9 사이버펑크 SF 액션 · 1회차 40초 (8초 × 5장면) · 매트릭스 3부작 결말 이후 속편',
        character:
          '네오 — 검은 롱 트렌치코트 · 어두운 선글라스 / 모피어스 — 짙은 가죽 롱코트 · 둥근 무테 선글라스 / 트리니티 — 검은 바이커 가죽 재킷 / 스미스 요원 — 각 잡힌 검은 정장 · 검은 선글라스',
        due: '',
        notes: [
          '2026-12-02 01:56·09:09 확정 — 매트릭스 3부작 이후 속편, 1회차 40초(8초 × 5장면)와 4인 캐릭터 레퍼런스 시트 프롬프트',
          '장면 1~5 모두 실제 나레이션·대사·영문 Flow 프롬프트 채움',
          '20부작 연재 예정이지만 2회차 이후 회차 시놉시스는 아직 작성 전 — 1회차만 확정',
          '캐릭터 레퍼런스 시트를 먼저 뽑아 장면 프롬프트에 연결하면 얼굴·의상이 일관되게 나옴',
        ],
        characters: MATRIX_CHARACTERS.map((c) => ({ ...c })),
        scenes: [
          {
            id: 'matrix-code-return-s1',
            title: '장면 1 · 다시 흐르는 녹색 코드',
            start: 0,
            end: 8,
            camera: '익스트림 클로즈업 → 줌 아웃',
            lighting: '네온 그린 틴트 · 젖은 아스팔트 반사',
            narration: '끝났다고 믿었던 그날 이후, 멈췄던 코드가 다시 움직이기 시작했다.',
            dialogue: '',
            prompt: MATRIX_PROMPTS.s1,
            status: 'pending',
            memo: '',
          },
          {
            id: 'matrix-code-return-s2',
            title: '장면 2 · 모피어스의 확신',
            start: 8,
            end: 16,
            camera: '미디엄 클로즈업',
            lighting: '녹색 CRT 모니터 림 라이트',
            narration: '',
            dialogue: '드디어 돌아왔군. 이번엔 시스템도 막지 못해.',
            prompt: MATRIX_PROMPTS.s2,
            status: 'pending',
            memo: '',
          },
          {
            id: 'matrix-code-return-s3',
            title: '장면 3 · 깨어난 검은 정장',
            start: 16,
            end: 24,
            camera: '로우 앵글 클로즈업',
            lighting: '차가운 녹색 네온 그림자 · 빗줄기',
            narration: '',
            dialogue: '미스터 앤더슨… 또 만났군요. 이번엔 끝을 보죠.',
            prompt: MATRIX_PROMPTS.s3,
            status: 'pending',
            memo: '',
          },
          {
            id: 'matrix-code-return-s4',
            title: '장면 4 · 옥상 위의 트리니티',
            start: 24,
            end: 32,
            camera: '미디엄 샷 → 페이스 클로즈업',
            lighting: '비 내리는 밤 · 네온 도시 역광',
            narration: '',
            dialogue: '네오…? 정말 당신이야?',
            prompt: MATRIX_PROMPTS.s4,
            status: 'pending',
            memo: '',
          },
          {
            id: 'matrix-code-return-s5',
            title: '장면 5 · 네오의 귀환',
            start: 32,
            end: 40,
            camera: '히어로 로우 앵글 · 슬로 모션',
            lighting: '정지한 빗방울 · 금빛+녹색 코드 발광',
            narration: '전쟁은 아직 끝나지 않았다. 그가 돌아왔다.',
            dialogue: '',
            prompt: MATRIX_PROMPTS.s5,
            status: 'pending',
            memo: '1회차 마지막 장면 — 2회차 예고 연결',
          },
        ],
      },
      {
        id: 'byeok-tree-shorts',
        title: '벽트리 쇼츠 2개',
        titleEn: '',
        date: '2026-12-02',
        topic: '숏폼',
        status: 'waiting',
        kind: 'shorts',
        deviceId: '',
        format: '쇼츠 · 2편',
        character: '',
        due: '2026-12-02',
        notes: ['12-02(내일)로 연기', '약 20크레딧 예정'],
        scenes: [],
      },
      {
        id: 'yearend-tax-shorts',
        title: '연말정산 30초 재테크 쇼츠',
        titleEn: '',
        date: '',
        topic: '숏폼',
        status: 'done',
        kind: 'shorts',
        deviceId: '',
        format: '30초 세로 쇼츠',
        character: '',
        due: '',
        notes: ['shorts-yearend-tax-tips.mp4 제작 완료', '업로드 대기'],
        scenes: [],
      },
      {
        id: 'styrofoam-cones-shorts',
        title: '스티로폼 쇼츠 · cones.asia AI 에이전트 쇼츠',
        titleEn: '',
        date: '',
        topic: '숏폼',
        status: 'done',
        kind: 'shorts',
        deviceId: '',
        format: '15초 / 30초 쇼츠',
        character: '',
        due: '',
        notes: ['스티로폼 쇼츠 제작 완료', 'cones.asia AI 에이전트 15초 · 30초 쇼츠 제작 완료'],
        scenes: [],
      },
      {
        id: 'arrakis-prime',
        title: 'Arrakis Prime',
        titleEn: 'Arrakis Prime',
        date: '2026-12-02',
        topic: 'SF 어드벤처',
        status: 'hold',
        kind: 'film',
        deviceId: '',
        format: '16:9 시네마틱 연재 영화 · 8초 클립 연결 · 한국어 나레이션 + 시네마틱 BGM',
        character: '베스퍼 박사 — 캐릭터 고정',
        due: '',
        notes: [
          '보류 · 아카이브 — 1막 4장면 중 3장면 완료 상태로 보관',
          'Flow 자동화 감지로 Instinct 측 클릭이 막혀 한일 님 직접 생성으로 전환',
          'Flow 계정 크레딧 01:07경 50으로 리셋',
          '프레임 3은 영상 안에 영어 대사가 있어 조립 시 오디오를 제거하고 한국어 나레이션으로 대체 예정',
          '1막 최종 조립(TTS 나레이션 4줄 + BGM, 약 32초) 예정 — 프레임 4 생성 후',
          '프레임 원본 영문 프롬프트는 Instinct 방 기록에서 옮겨 적어 주세요 (지금은 비어 있음)',
        ],
        scenes: [
          {
            id: 'arrakis-f1',
            title: '프레임 1 · 붉은 사막 언덕과 두 개의 태양',
            start: 0,
            end: 8,
            camera: '',
            lighting: '',
            narration: '',
            dialogue: '',
            prompt: '',
            status: 'done',
            memo: '8초 클립 생성 완료',
          },
          {
            id: 'arrakis-f2',
            title: '프레임 2',
            start: 8,
            end: 16,
            camera: '',
            lighting: '',
            narration: '',
            dialogue: '',
            prompt: '',
            status: 'done',
            memo: '한일 님 직접 생성 완료',
          },
          {
            id: 'arrakis-f3',
            title: '프레임 3',
            start: 16,
            end: 24,
            camera: '',
            lighting: '',
            narration: '',
            dialogue: '',
            prompt: '',
            status: 'done',
            memo: '생성 완료 · 영상 내 영어 대사 포함 → 조립 시 오디오 제거',
          },
          {
            id: 'arrakis-f4',
            title: '프레임 4',
            start: 24,
            end: 32,
            camera: '',
            lighting: '',
            narration: '',
            dialogue: '',
            prompt: '',
            status: 'pending',
            memo: '크레딧 리셋 후 진행',
          },
        ],
      },
    ],
    devices: [
      {
        id: 'iphone',
        emoji: '📱',
        name: '아이폰',
        alias: '계정 A (Flow 메인)',
        projectId: 'seoul-2099',
        status: 'active',
        credits: 50,
        resetAt: '2026-12-02T01:07',
        memo: '《서울 2099: 마지막 전파》 1막 진행 · Flow 자동화 감지로 직접 생성 중',
      },
      {
        id: 'office',
        emoji: '🏢',
        name: '회사컴',
        alias: '계정 B (회사컴 전용)',
        projectId: '3am-bus',
        status: 'waiting',
        credits: 50,
        resetAt: '',
        memo: '《새벽 3시, 마지막 버스》 1막 배정 · 하루 50크레딧',
      },
      {
        id: 'home',
        emoji: '🏠',
        name: '집컴',
        alias: '계정 C (집컴 전용)',
        projectId: 'xmas-bells',
        status: 'waiting',
        credits: 50,
        resetAt: '',
        memo: '《12월 24일, 서울의 종소리》 1막 배정 · Arrakis Prime은 보류본으로 보관',
      },
    ],
    plans: [
      {
        id: 'plan-seoul-2099',
        projectId: 'seoul-2099',
        title: '《서울 2099: 마지막 전파》 전체 기획안',
        date: '2026-12-02',
        spec: SERIES_SPEC.label,
        overview:
          '16:9 시네마틱 SF 미스터리 연재 영화 — 총 20부작 · 1회 40초(8초 × 5장면 = 800초, 약 13분 20초) · 하루 50크레딧 · 고정 캐릭터 서연 (30대 초반 한국인 여성 엔지니어, 낡은 네이비 방수 재킷, 젖은 단발머리, 손목 홀로그램 단말기)',
        logline:
          '모든 통신이 끊긴 지 7년, 폐허가 된 남산 타워에서 홀로 신호를 기다리던 엔지니어 서연이 죽어 있던 무전기에서 깨어난 푸른 전파와 하늘 위 거대 궤도 구조물을 마주하며 인류의 마지막 진실을 찾아가는 이야기',
        acts: [
          {
            no: '발단',
            title: '1~4회 · 남산의 생존자와 푸른 모스 부호',
            status: '1회차 제작 중',
            deviceId: 'iphone',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '1회 — 대단절 7년 후 남산 타워, 서연의 생존 일상',
              '2회 — 7년 전 궤도 엘리베이터로 떠난 오빠 도윤과의 약속 회상',
              '3회 — 고장 난 무전기에서 잡힌 푸른 모스 부호',
              '4회 — 구름 너머 거대 궤도 구조물, 붉은 경고등 점등',
            ],
          },
          {
            no: '전개',
            title: '5~12회 · 한강 송신탑과 7년 전의 진실',
            status: '예정',
            deviceId: 'iphone',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '5회 — 모스 부호 좌표 해독 (여의도 · 한강 송신탑)',
              '6회 — 폐허가 된 명동 · 서울역 통과',
              '7회 — 무전기 너머 7년 만의 첫 인간 음성',
              '8회 — 지상 경고 낙서 “궤도를 믿지 마라” 발견',
              '9회 — 침수된 한강 다리를 건너 송신탑 진입',
              '10회 — 궤도 내부 이상 기류 감지',
              '11회 — 7년 전 블랙박스 로그 복구',
              '12회 — 통신 두절이 사고가 아닌 궤도 측 의도적 지상 격리였음을 알게 됨',
            ],
          },
          {
            no: '절정',
            title: '13~16회 · 하강하는 캡슐과 마지막 선택',
            status: '예정',
            deviceId: 'iphone',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '13회 — 궤도에 진실 추궁',
              '14회 — 궤도 엘리베이터 하강 목적은 구출이 아닌 잔존 자원 회수',
              '15회 — 서울 하늘을 덮는 거대 캡슐과 스캔 광선',
              '16회 — 송신탑 옥상, 문을 열 것인가 폭파할 것인가',
            ],
          },
          {
            no: '결말',
            title: '17~20회 · 도윤의 녹음과 새로운 지상 주파수',
            status: '예정',
            deviceId: 'iphone',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '17회 — 도윤의 마지막 녹음 “절대 문을 열지 마”',
              '18회 — 송신탑 과부하로 궤도 케이블 절단',
              '19회 — 섬광 속 궤도 구조물 분리',
              '20회 — 남산으로 돌아와 지상 생존자들을 향한 새로운 지상 주파수 방송 시작',
            ],
          },
        ],
        strategy:
          '📱 아이폰이 1회차를 진행 중이고 이후 회차를 이어서 배정합니다. 총 20부작 · 1회 40초(8초 × 5장면) · 하루 50크레딧 규격으로 연재하고, 기기마다 계정을 하나씩 분리 운영해 계정 돌려쓰기 제재를 피합니다.',
      },
      {
        id: 'plan-3am-bus',
        projectId: '3am-bus',
        title: '《새벽 3시, 마지막 버스》 전체 기획안',
        date: '2026-12-02',
        spec: SERIES_SPEC.label,
        overview:
          '현재 시점(2026년 서울 밤) · 16:9 시네마틱 범죄 스릴러 — 총 20부작 · 1회 40초(8초 × 5장면 = 약 13분 20초) · 100% 현실 (기업 기밀 유출 · 위장 버스 납치) · 고정 캐릭터 민재 (30대 중반 한국인 남성 회사원 · 짙은 차콜 코트 · 검은 백팩)',
        logline:
          '막차가 끊긴 줄 알았던 새벽 3시 종로 정류장에 멈춰 선 번호 없는 낡은 버스에 오른 회사원 민재가 평소와 다른 서울의 밤을 마주하는 이야기 — 그 버스는 기밀을 빼돌리려는 조직의 위장 차량이었다.',
        acts: [
          {
            no: '발단',
            title: '1~4회 · 새벽 3시의 정류장',
            status: '1회차 제작 중',
            deviceId: 'office',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '1회 — 종로 대기업 보안팀 민재의 새벽 2시 50분 야근',
              '2회 — 서버실 대용량 기밀 반출 로그 발견',
              '3회 — 새벽 3시, 비 오는 정류장에 멈춘 번호 없는 위장 버스',
              '4회 — 종이 안내판만 보고 탑승, 무표정한 기사',
            ],
          },
          {
            no: '전개',
            title: '5~12회 · 멈추지 않는 노선, 폐차고지로',
            status: '예정',
            deviceId: 'office',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '5회 — 종로가 아닌 외곽 고가도로 진입',
              '6회 — 하차 벨 무시와 침묵',
              '7회 — 뒷좌석 감시자(공범) 발견, 터널 신호 두절',
              '8회 — 비상 레버 탐색과 기사의 주시',
              '9회 — “시화 공단 방면” 표지판을 보고 납치 확신',
              '10회 — 공범 재킷 속 회사 출입증 포착',
              '11회 — 자는 척하며 스마트워치 녹음 · 위치 공유 작동',
              '12회 — 불 꺼진 외곽 폐차고지 진입, 철문 폐쇄',
            ],
          },
          {
            no: '절정',
            title: '13~16회 · 차고지 탈출과 추격',
            status: '예정',
            deviceId: 'office',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '13회 — 폰 · 사원증을 요구하며 다가오는 공범',
              '14회 — 비상 망치로 대치',
              '15회 — 창문을 깨고 빗속 차고지 탈출, 추격전',
              '16회 — 컨테이너 뒤에 숨어 경찰 SOS 도착 대기',
            ],
          },
          {
            no: '결말',
            title: '17~20회 · 검거와 남은 서늘함',
            status: '예정',
            deviceId: 'office',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '17회 — 경광등 · 사이렌 소리에 당황하는 공범들',
              '18회 — 새벽 5시 첫차 큰길로 탈출해 경찰 조우',
              '19회 — 스마트워치 녹음과 서버 로그로 팀장 배후 입증',
              '20회 — 다음 날 아침 뉴스 검거 속보와 정류장에 선 민재의 서늘한 미소',
            ],
          },
        ],
        strategy:
          '🏢 회사컴 계정 전용 작품으로 총 20부작 · 1회 40초(8초 × 5장면) · 하루 50크레딧 규격으로 연재합니다. 판타지 없이 기업 기밀 유출과 위장 버스 납치만으로 긴장을 끌고 가며, 아이폰(서울 2099) · 집컴(12월 24일)과 계정을 분리해 돌려쓰기 제재를 피합니다.',
      },
      {
        id: 'plan-xmas-bells',
        projectId: 'xmas-bells',
        title: '《12월 24일, 서울의 종소리》 전체 기획안',
        date: '2026-12-02',
        spec: SERIES_SPEC.label,
        overview:
          '현재 시점(2026년 12월 24일 서울) · 16:9 시네마틱 현실 드라마 — 판타지 요소 0%, 화려한 크리스마스 명소에서 겪는 이별 · 배신 · 총 20부작 · 1회 40초(8초 × 5장면 = 약 13분 20초) · 고정 캐릭터 지훈 (30대 초반 한국인 남성, 짙은 카멜 코트, 작은 선물 상자)',
        logline:
          '12월 24일 밤, 압구정과 삼성역의 화려한 크리스마스 거리에서 프러포즈를 준비하던 남자가 야근이라던 연인의 거짓말을 현장에서 목격하며 맞이하는 현실적인 파국 드라마.',
        acts: [
          {
            no: '발단',
            title: '1~4회 · 두 사람의 시간과 프러포즈 결심',
            status: '1회차 제작 중',
            deviceId: 'home',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '1회 — 작년 겨울 압구정 거리에서 처음 손을 잡았던 회상과 3년째 연애',
              '2회 — 수아를 위해 연말 휴가와 레스토랑을 몰래 예약하는 밤',
              '3회 — 압구정 크리스마스 마을 데이트, 수아가 쇼윈도 반지를 눈여겨보는 순간',
              '4회 — 그 반지를 몰래 사러 다시 찾은 지훈, 12월 24일 프러포즈 결심',
            ],
          },
          {
            no: '전개',
            title: '5~12회 · 바쁜 연말, 조금씩 어긋나는 틈',
            status: '예정',
            deviceId: 'home',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '5회 — 수아 회사의 연말 대형 프로젝트, 잦아지는 야근',
              '6회 — 프로젝트 팀장 서진의 등장, 잦아지는 업무 연락과 배려',
              '7회 — 주말 약속 당일 취소, 혼자 남산 근처 카페에서 기다리다 돌아오는 지훈',
              '8회 — 회사 앞까지 커피를 사 들고 갔다가 서진과 함께 나오는 수아를 멀리서 봄',
              '9회 — 반지 각인을 마치고 집에 숨겨두는 지훈, 말수가 줄어든 수아',
              '10회 — 12월 22일 밤, “이브엔 꼭 보자”는 지훈과 애매하게 끄덕이는 수아',
              '11회 — 12월 23일 삼성역 코엑스 몰에서 스친 낯선 기류',
              '12회 — 이브 전날 밤, “내일 7시 별마당 트리 앞” 마지막 확인 통화',
            ],
          },
          {
            no: '절정',
            title: '13~16회 · 12월 24일, 무너지는 밤',
            status: '예정',
            deviceId: 'home',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '13회 — 정장을 차려입고 반지와 꽃을 챙겨 설레며 집을 나서는 지훈',
              '14회 — 7시 별마당 도서관 도착, 연락이 닿지 않아 초조해지는 시간',
              '15회 — 7시 40분, 트리 반대편에서 서진과 웃으며 사진 찍는 수아 발견',
              '16회 — “미안, 오늘 갑작스런 야근이라 못 갈 것 같아” 문자에 얼어붙는 지훈',
            ],
          },
          {
            no: '파국',
            title: '17~20회 · 침묵, 이별, 그리고 남은 겨울',
            status: '예정',
            deviceId: 'home',
            sceneCount: '회당 5장면 · 40초',
            beats: [
              '17회 — 마주 선 세 사람, 캐럴이 울리는 트리 아래의 정적과 변명',
              '18회 — 아무 말 없이 등을 돌려 눈 내리는 거리로 걸어 나오는 지훈',
              '19회 — 뒤늦은 수아의 전화와 사과 메시지, 받지 않고 홀로 걷는 밤',
              '20회(완결) — 작년에 함께 웃었던 벤치에 반지 상자를 내려놓고 불빛을 뒤로한 채 사라지는 뒷모습',
            ],
          },
        ],
        strategy:
          '🏠 집컴 계정 전용 작품으로 총 20부작 · 1회 40초(8초 × 5장면) · 하루 50크레딧 규격으로 연재합니다. 판타지 없이 현실 사건만으로 발단 1~4회 → 전개 5~12회 → 절정 13~16회 → 파국 17~20회를 진행하고, Arrakis Prime은 보류본으로 보관합니다.',
      },
    ],
  };
}

/* ------------------------------------------------------------------ */
/* 유틸                                                               */
/* ------------------------------------------------------------------ */

export const uid = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const str = (v, fallback = '') => (typeof v === 'string' ? v : fallback);
const num = (v, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

export function timecode(scene) {
  const fmt = (s) => {
    const sec = Math.max(0, Math.round(num(s)));
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  };
  return `${fmt(scene.start)}–${fmt(scene.end)}`;
}

export function progress(project) {
  const scenes = Array.isArray(project?.scenes) ? project.scenes : [];
  const total = scenes.length;
  const done = scenes.filter((s) => s.status === 'done').length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export function totalDuration(project) {
  const scenes = Array.isArray(project?.scenes) ? project.scenes : [];
  return scenes.reduce((max, s) => Math.max(max, num(s.end)), 0);
}

/* ------------------------------------------------------------------ */
/* 상태 변경 (모두 새 상태를 돌려주는 순수 함수)                      */
/* ------------------------------------------------------------------ */

function clone(state) {
  return typeof structuredClone === 'function'
    ? structuredClone(state)
    : JSON.parse(JSON.stringify(state));
}

const touch = (state) => ({ ...state, updatedAt: new Date().toISOString() });

export function getProject(state, projectId) {
  return state.projects.find((p) => p.id === projectId) || null;
}

export function updateProject(state, projectId, patch) {
  const next = clone(state);
  const p = next.projects.find((x) => x.id === projectId);
  if (!p) return state;
  Object.assign(p, patch);
  return touch(next);
}

export function toggleScene(state, projectId, sceneId) {
  const next = clone(state);
  const p = next.projects.find((x) => x.id === projectId);
  const s = p?.scenes.find((x) => x.id === sceneId);
  if (!s) return state;
  s.status = s.status === 'done' ? 'pending' : 'done';
  return touch(next);
}

const SCENE_FIELDS = ['title', 'camera', 'lighting', 'narration', 'dialogue', 'prompt', 'memo', 'start', 'end'];

export function setSceneField(state, projectId, sceneId, field, value) {
  if (!SCENE_FIELDS.includes(field)) return state;
  const next = clone(state);
  const p = next.projects.find((x) => x.id === projectId);
  const s = p?.scenes.find((x) => x.id === sceneId);
  if (!s) return state;
  s[field] = field === 'start' || field === 'end' ? Math.max(0, num(value, s[field])) : str(value);
  return touch(next);
}

const CHARACTER_FIELDS = ['name', 'role', 'look', 'prompt'];

/** 캐릭터셋(레퍼런스 시트) 프롬프트의 한 필드를 바꾼다. */
export function setCharacterField(state, projectId, index, field, value) {
  if (!CHARACTER_FIELDS.includes(field)) return state;
  const next = clone(state);
  const p = next.projects.find((x) => x.id === projectId);
  const c = p?.characters?.[Number(index)];
  if (!c) return state;
  c[field] = str(value);
  return touch(next);
}

/** 캐릭터셋 전체를 Flow에 붙여넣기 좋은 한 덩어리 텍스트로 묶는다. */
export function characterSheetText(project) {
  const list = Array.isArray(project?.characters) ? project.characters : [];
  return list
    .map((c, i) => `${i + 1}. ${c.name}${c.role ? ` — ${c.role}` : ''}\n${c.prompt}`)
    .join('\n\n');
}

export function addScene(state, projectId, partial = {}) {
  const next = clone(state);
  const p = next.projects.find((x) => x.id === projectId);
  if (!p) return state;
  const lastEnd = p.scenes.reduce((max, s) => Math.max(max, num(s.end)), 0);
  const duration = Math.max(1, num(partial.duration, 8));
  const scene = {
    id: uid(`${projectId}-scene`),
    title: str(partial.title) || `장면 ${p.scenes.length + 1}`,
    start: lastEnd,
    end: lastEnd + duration,
    camera: str(partial.camera),
    lighting: str(partial.lighting),
    narration: str(partial.narration),
    dialogue: str(partial.dialogue),
    prompt: str(partial.prompt),
    status: 'pending',
    memo: str(partial.memo),
  };
  p.scenes.push(scene);
  return touch(next);
}

export function removeScene(state, projectId, sceneId) {
  const next = clone(state);
  const p = next.projects.find((x) => x.id === projectId);
  if (!p) return state;
  const before = p.scenes.length;
  p.scenes = p.scenes.filter((s) => s.id !== sceneId);
  return p.scenes.length === before ? state : touch(next);
}

export function addProject(state, partial = {}) {
  const next = clone(state);
  const project = {
    id: uid('project'),
    title: str(partial.title) || '새 프로젝트',
    titleEn: str(partial.titleEn),
    date: normalizeDate(partial.date) || todayStamp(),
    topic: str(partial.topic),
    status: PROJECT_STATUS[partial.status] ? partial.status : 'waiting',
    kind: partial.kind === 'shorts' ? 'shorts' : 'film',
    deviceId: str(partial.deviceId),
    format: str(partial.format),
    character: str(partial.character),
    due: str(partial.due),
    notes: str(partial.notes) ? [str(partial.notes)] : [],
    characters: [],
    storyboards: [],
    scenes: [],
  };
  next.projects.unshift(project);
  return touch(next);
}

export function updateDevice(state, deviceId, patch) {
  const next = clone(state);
  const d = next.devices.find((x) => x.id === deviceId);
  if (!d) return state;
  const allowed = ['alias', 'projectId', 'status', 'credits', 'resetAt', 'memo'];
  for (const key of allowed) {
    if (key in patch) {
      if (key === 'credits') d.credits = Math.max(0, num(patch.credits, d.credits));
      else if (key === 'status') d.status = PROJECT_STATUS[patch.status] ? patch.status : d.status;
      else d[key] = str(patch[key]);
    }
  }
  return touch(next);
}

/* ------------------------------------------------------------------ */
/* 날짜 · 주제 분류 (2026-12-08 추가)                                 */
/* ------------------------------------------------------------------ */

/** 분류 보기 전환: 날짜별 / 주제별 / 전체 */
export const CLASSIFY_VIEWS = [
  { id: 'date', label: '날짜별' },
  { id: 'topic', label: '주제별' },
  { id: 'all', label: '전체' },
];

/** 필터에서 "가리지 않음"을 뜻하는 값. */
export const ALL = 'all';

/** 새 프로젝트 다이얼로그·주제 입력에서 제안하는 기본 주제/장르. */
export const TOPIC_PRESETS = [
  'SF 미스터리',
  '범죄 스릴러',
  '크리스마스 드라마',
  '사이버펑크 SF',
  'SF 어드벤처',
  '숏폼',
];

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** '2026.12.3' · '2026/12/03' · '2026-12-03' · '2026-12-03T10:00' → '2026-12-03'. 형식이 아니면 ''. */
export function normalizeDate(value) {
  const raw = str(value).trim();
  if (!raw) return '';
  const m = raw.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  if (!m) return '';
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return '';
  return `${m[1]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** 오늘 날짜를 'YYYY-MM-DD'로 (기기 시간대 기준). */
export function todayStamp(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** '2026-12-03' → '2026-12-03 (목)' */
export function dateLabel(value) {
  const d = normalizeDate(value);
  if (!d) return '날짜 미지정';
  const [y, m, day] = d.split('-').map(Number);
  const at = new Date(Date.UTC(y, m - 1, day));
  return `${d} (${WEEKDAYS[at.getUTCDay()]})`;
}

const primaryStoryboardId = (projectId) => `${projectId}-sb1`;

/**
 * 한 작품의 회차 스토리보드 목록.
 * - 1회차는 지금까지처럼 `project.scenes`(편집 중인 현재 스토리보드)
 * - 2회차 이후는 `project.storyboards[]`(매일 10시 자동 제작분)
 * 두 곳을 같은 모양으로 돌려주므로 날짜별·주제별 분류에서 한 줄로 다룰 수 있다.
 */
export function storyboardsOf(project) {
  if (!project || typeof project !== 'object') return [];
  const list = [];
  const scenes = Array.isArray(project.scenes) ? project.scenes : [];
  if (scenes.length) {
    const ep1 = (Array.isArray(project.episodes) ? project.episodes : []).find((e) => num(e.no, 1) === 1);
    const synopsis = str(ep1?.title);
    list.push({
      id: primaryStoryboardId(str(project.id)),
      projectId: str(project.id),
      projectTitle: str(project.title),
      no: 1,
      title: synopsis ? `1회차 · ${synopsis}` : '1회차 스토리보드',
      date: normalizeDate(project.date),
      topic: str(project.topic),
      summary: '',
      scenes,
      primary: true,
    });
  }
  const extra = Array.isArray(project.storyboards) ? project.storyboards : [];
  extra.forEach((sb, i) => {
    const no = Math.max(2, num(sb?.no, i + 2));
    list.push({
      id: str(sb?.id) || `${str(project.id)}-sb${no}`,
      projectId: str(project.id),
      projectTitle: str(project.title),
      no,
      title: str(sb?.title) || `${no}회차 스토리보드`,
      date: normalizeDate(sb?.date) || normalizeDate(project.date),
      topic: str(sb?.topic) || str(project.topic),
      summary: str(sb?.summary),
      scenes: Array.isArray(sb?.scenes) ? sb.scenes : [],
      primary: false,
    });
  });
  return list;
}

/** 스토리보드 한 편의 장면 수·길이·완료 수. */
export function storyboardStats(storyboard) {
  const scenes = Array.isArray(storyboard?.scenes) ? storyboard.scenes : [];
  const done = scenes.filter((s) => s.status === 'done').length;
  const seconds = scenes.reduce((max, s) => Math.max(max, num(s.end)), 0);
  return {
    scenes: scenes.length,
    done,
    seconds,
    percent: scenes.length ? Math.round((done / scenes.length) * 100) : 0,
  };
}

/** 최신 제작 날짜 → 작품명 → 회차 순. */
export function sortStoryboards(list) {
  return [...(Array.isArray(list) ? list : [])].sort((a, b) => {
    const da = normalizeDate(a?.date) || '0000-00-00';
    const db = normalizeDate(b?.date) || '0000-00-00';
    if (da !== db) return da < db ? 1 : -1;
    const pa = str(a?.projectTitle);
    const pb = str(b?.projectTitle);
    if (pa !== pb) return pa.localeCompare(pb, 'ko');
    return num(a?.no, 1) - num(b?.no, 1);
  });
}

/** 전체 작품의 스토리보드를 한 목록으로 (최신 날짜 먼저). */
export function allStoryboards(state) {
  const list = [];
  for (const project of Array.isArray(state?.projects) ? state.projects : []) {
    list.push(...storyboardsOf(project));
  }
  return sortStoryboards(list);
}

/** 날짜·주제 필터 한 건 판정. opts의 값이 'all'이면 그 축은 가리지 않는다. */
export function matchesClassification(item, opts = {}) {
  const date = opts?.date ?? ALL;
  const topic = opts?.topic ?? ALL;
  if (date !== ALL && normalizeDate(item?.date) !== normalizeDate(date)) return false;
  if (topic !== ALL && str(item?.topic).trim() !== str(topic).trim()) return false;
  return true;
}

/** 작품 카드 판정 — 작품 자체의 날짜·주제 또는 그 안의 스토리보드 중 하나라도 맞으면 보여 준다. */
export function matchesProjectClassification(project, opts = {}) {
  if (matchesClassification(project, opts)) return true;
  return storyboardsOf(project).some((sb) => matchesClassification(sb, opts));
}

/** 스토리보드 목록을 날짜·주제로 거른다. */
export function filterStoryboards(list, opts = {}) {
  return sortStoryboards((Array.isArray(list) ? list : []).filter((sb) => matchesClassification(sb, opts)));
}

/** 날짜 칩: 최신 날짜 먼저, 날짜 없는 항목은 맨 뒤. [{ value, count }] */
export function facetDates(list) {
  const counts = new Map();
  for (const sb of Array.isArray(list) ? list : []) {
    const key = normalizeDate(sb?.date);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => {
      if (!a.value) return 1;
      if (!b.value) return -1;
      return a.value < b.value ? 1 : a.value > b.value ? -1 : 0;
    });
}

/** 주제 칩: 편수가 많은 주제 먼저, 같으면 가나다순. [{ value, count }] */
export function facetTopics(list) {
  const counts = new Map();
  for (const sb of Array.isArray(list) ? list : []) {
    const key = str(sb?.topic).trim();
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, 'ko'));
}

/** 보기 모드(date/topic/all)대로 묶는다. [{ key, label, count, items }] */
export function groupStoryboards(list, mode = 'date') {
  const sorted = sortStoryboards(list);
  if (mode !== 'date' && mode !== 'topic') {
    return [{ key: ALL, label: '전체 스토리보드', count: sorted.length, items: sorted }];
  }
  const map = new Map();
  for (const sb of sorted) {
    const key = mode === 'date' ? normalizeDate(sb?.date) : str(sb?.topic).trim();
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(sb);
  }
  const groups = [...map.entries()].map(([key, items]) => ({
    key,
    label: mode === 'date' ? dateLabel(key) : key || '주제 미지정',
    count: items.length,
    items,
  }));
  if (mode === 'topic') groups.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'ko'));
  return groups;
}

/** 스토리보드의 장면 프롬프트를 Flow에 차례로 붙여넣기 좋은 한 덩어리로. */
export function storyboardPromptText(storyboard) {
  const scenes = Array.isArray(storyboard?.scenes) ? storyboard.scenes : [];
  return scenes
    .map((s, i) => `[SC ${String(i + 1).padStart(2, '0')} · ${str(s.title)}]\n${str(s.prompt)}`)
    .join('\n\n');
}

/** id로 스토리보드 한 건 찾기 (1회차 = project.scenes 기준). */
export function findStoryboard(state, projectId, storyboardId) {
  const project = (Array.isArray(state?.projects) ? state.projects : []).find((p) => p.id === projectId);
  return storyboardsOf(project).find((sb) => sb.id === storyboardId) || null;
}

/** 새 회차 스토리보드를 저장한다. 날짜·주제를 비우면 작품의 분류를 물려받는다. */
export function addStoryboard(state, projectId, partial = {}) {
  const next = clone(state);
  const project = next.projects.find((x) => x.id === projectId);
  if (!project) return state;
  if (!Array.isArray(project.storyboards)) project.storyboards = [];
  const used = new Set(project.storyboards.map((sb, i) => num(sb.no, i + 2)));
  let no = num(partial.no, 0);
  if (no < 2) {
    no = 2;
    while (used.has(no)) no += 1;
  }
  const scenes = (Array.isArray(partial.scenes) ? partial.scenes : [])
    .filter((s) => s && typeof s === 'object')
    .map((s, i) => normalizeScene(s, i));
  project.storyboards.push({
    id: str(partial.id) || uid(`${projectId}-sb`),
    no,
    title: str(partial.title) || `${no}회차 스토리보드`,
    date: normalizeDate(partial.date) || normalizeDate(project.date),
    topic: str(partial.topic) || str(project.topic),
    summary: str(partial.summary),
    scenes,
  });
  project.storyboards.sort((a, b) => num(a.no) - num(b.no));
  return touch(next);
}

const STORYBOARD_FIELDS = ['date', 'topic', 'title', 'summary'];

/** 스토리보드 카드에서 날짜·주제를 고친다. 1회차는 작품 자체의 분류를 고친다. */
export function setStoryboardField(state, projectId, storyboardId, field, value) {
  if (!STORYBOARD_FIELDS.includes(field)) return state;
  const next = clone(state);
  const project = next.projects.find((x) => x.id === projectId);
  if (!project) return state;
  if (storyboardId === primaryStoryboardId(str(project.id))) {
    if (field === 'date') project.date = normalizeDate(value);
    else if (field === 'topic') project.topic = str(value);
    else return state;
    return touch(next);
  }
  const sb = (Array.isArray(project.storyboards) ? project.storyboards : []).find((x) => x.id === storyboardId);
  if (!sb) return state;
  if (field === 'date') sb.date = normalizeDate(value);
  else sb[field] = str(value);
  return touch(next);
}

/* ------------------------------------------------------------------ */
/* 필터 · 다음 작업                                                   */
/* ------------------------------------------------------------------ */

export function filterProjects(state, filter = 'all', opts = null) {
  const order = { active: 0, waiting: 1, hold: 2, done: 3 };
  const list = [...state.projects].sort(
    (a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9),
  );
  const matched = opts && (opts.date !== ALL || opts.topic !== ALL)
    ? list.filter((p) => matchesProjectClassification(p, opts))
    : list;
  if (filter === 'all') return matched;
  if (filter === 'waiting') return matched.filter((p) => p.status === 'waiting' || p.status === 'hold');
  return matched.filter((p) => p.status === filter);
}

export function countByFilter(state, filter, opts = null) {
  return filterProjects(state, filter, opts).length;
}

/** 진행 중 프로젝트의 첫 미완료 장면 = 지금 만들 차례. */
export function nextTask(state) {
  const actives = state.projects.filter((p) => p.status === 'active');
  for (const project of actives) {
    const scene = project.scenes.find((s) => s.status !== 'done');
    if (scene) return { project, scene, stage: 'scene' };
    if (project.scenes.length > 0) return { project, scene: null, stage: 'assemble' };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* 저장 · 불러오기                                                    */
/* ------------------------------------------------------------------ */

export function loadState(storage) {
  const seed = seedState();
  let raw = null;
  try {
    raw = storage?.getItem(STORAGE_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (!raw) return seed;
  try {
    return mergeSeed(normalize(JSON.parse(raw)), seed);
  } catch {
    return seed;
  }
}

/** 저장본에 없는 시드 프로젝트·기기·기획안을 채워 넣는다 (사용자가 지운 것은 되살리지 않는다). */
export function mergeSeed(saved, seed = seedState()) {
  const next = normalize(saved);
  const seedProjects = new Map((seed?.projects || []).map((p) => [p.id, p]));
  // 새 분류 메타(date · topic · storyboards)는 비어 있을 때만 시드에서 채운다.
  for (const project of next.projects) {
    const from = seedProjects.get(project.id);
    if (!from) continue;
    if (!project.date) project.date = normalizeDate(from.date);
    if (!project.topic) project.topic = str(from.topic);
    const haveIds = new Set(project.storyboards.map((sb) => sb.id));
    const haveNos = new Set(project.storyboards.map((sb) => num(sb.no)));
    (Array.isArray(from.storyboards) ? from.storyboards : []).forEach((raw, i) => {
      const sb = normalizeStoryboard(raw, i);
      if (!sb) return;
      if (haveIds.has(sb.id) || haveNos.has(sb.no)) return;
      project.storyboards.push(sb);
    });
    project.storyboards.sort((a, b) => num(a.no) - num(b.no));
  }
  const projectIds = new Set(next.projects.map((p) => p.id));
  for (const p of seed.projects) if (!projectIds.has(p.id)) next.projects.push(p);
  const deviceIds = new Set(next.devices.map((d) => d.id));
  for (const d of seed.devices) if (!deviceIds.has(d.id)) next.devices.push(d);
  const planIds = new Set(next.plans.map((p) => p.id || p.title));
  for (const p of seed.plans) if (!planIds.has(p.id || p.title)) next.plans.push(p);
  return next;
}

export function saveState(state, storage) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearState(storage) {
  try {
    storage?.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function exportJSON(state) {
  return JSON.stringify(state, null, 2);
}

export function normalize(data) {
  const base = seedState();
  const state = {
    version: STATE_VERSION,
    baseTime: str(data?.baseTime, base.baseTime),
    updatedAt: str(data?.updatedAt, new Date().toISOString()),
    projects: [],
    devices: [],
    plans: [],
  };
  const projects = Array.isArray(data?.projects) ? data.projects : [];
  for (const p of projects) {
    if (!p || typeof p !== 'object' || !str(p.title)) continue;
    const scenes = Array.isArray(p.scenes) ? p.scenes : [];
    state.projects.push({
      id: str(p.id) || uid('project'),
      title: str(p.title),
      titleEn: str(p.titleEn),
      date: normalizeDate(p.date),
      topic: str(p.topic),
      status: PROJECT_STATUS[p.status] ? p.status : 'waiting',
      kind: p.kind === 'shorts' ? 'shorts' : 'film',
      deviceId: str(p.deviceId),
      format: str(p.format),
      character: str(p.character),
      due: str(p.due),
      characters: Array.isArray(p.characters)
        ? p.characters
            .filter((c) => c && typeof c === 'object' && str(c.name))
            .map((c) => ({
              name: str(c.name),
              role: str(c.role),
              look: str(c.look),
              prompt: str(c.prompt),
            }))
        : [],
      spec: normalizeSpec(p.spec),
      episodes: Array.isArray(p.episodes)
        ? p.episodes
            .filter((e) => e && typeof e === 'object')
            .map((e, i) => ({ no: num(e.no, i + 1), stage: str(e.stage), title: str(e.title) }))
        : [],
      storyboards: Array.isArray(p.storyboards)
        ? p.storyboards.map((sb, i) => normalizeStoryboard(sb, i)).filter(Boolean)
        : [],
      notes: Array.isArray(p.notes) ? p.notes.map((n) => str(n)).filter(Boolean) : [],
      scenes: scenes
        .filter((s) => s && typeof s === 'object')
        .map((s, i) => normalizeScene(s, i)),
    });
  }
  const devices = Array.isArray(data?.devices) ? data.devices : [];
  for (const d of devices) {
    if (!d || typeof d !== 'object' || !str(d.name)) continue;
    state.devices.push({
      id: str(d.id) || uid('device'),
      emoji: str(d.emoji) || '🎬',
      name: str(d.name),
      alias: str(d.alias),
      projectId: str(d.projectId),
      status: PROJECT_STATUS[d.status] ? d.status : 'waiting',
      credits: Math.max(0, num(d.credits, 50)),
      resetAt: str(d.resetAt),
      memo: str(d.memo),
    });
  }

  const planSource = Array.isArray(data?.plans) ? data.plans : Array.isArray(data?.plan) ? data.plan : [];
  for (const plan of planSource) {
    const normalized = normalizePlan(plan);
    if (normalized) state.plans.push(normalized);
  }

  if (state.projects.length === 0) state.projects = base.projects;
  if (state.devices.length === 0) state.devices = base.devices;
  if (state.plans.length === 0) state.plans = base.plans;
  return state;
}

function normalizeScene(s, i = 0) {
  return {
    id: str(s?.id) || uid('scene'),
    title: str(s?.title) || `장면 ${i + 1}`,
    start: Math.max(0, num(s?.start, i * 8)),
    end: Math.max(0, num(s?.end, (i + 1) * 8)),
    camera: str(s?.camera),
    lighting: str(s?.lighting),
    narration: str(s?.narration),
    dialogue: str(s?.dialogue),
    prompt: str(s?.prompt),
    status: s?.status === 'done' ? 'done' : 'pending',
    memo: str(s?.memo),
  };
}

/** 2회차 이후 스토리보드 한 건 — 장면이 하나도 없으면 버린다. */
function normalizeStoryboard(sb, index = 0) {
  if (!sb || typeof sb !== 'object') return null;
  const no = Math.max(2, num(sb.no, index + 2));
  const scenes = Array.isArray(sb.scenes)
    ? sb.scenes.filter((s) => s && typeof s === 'object').map((s, i) => normalizeScene(s, i))
    : [];
  if (!scenes.length) return null;
  return {
    id: str(sb.id) || uid('storyboard'),
    no,
    title: str(sb.title) || `${no}회차 스토리보드`,
    date: normalizeDate(sb.date),
    topic: str(sb.topic),
    summary: str(sb.summary),
    scenes,
  };
}

function normalizeSpec(spec) {
  return {
    episodes: Math.max(1, num(spec?.episodes, SERIES_SPEC.episodes)),
    runtimeSeconds: Math.max(1, num(spec?.runtimeSeconds, SERIES_SPEC.runtimeSeconds)),
    scenesPerEpisode: Math.max(1, num(spec?.scenesPerEpisode, SERIES_SPEC.scenesPerEpisode)),
    clipSeconds: Math.max(1, num(spec?.clipSeconds, SERIES_SPEC.clipSeconds)),
    creditsPerDay: Math.max(0, num(spec?.creditsPerDay, SERIES_SPEC.creditsPerDay)),
    label: str(spec?.label, SERIES_SPEC.label),
  };
}

function normalizePlan(plan) {
  if (!plan || typeof plan !== 'object' || !Array.isArray(plan.acts)) return null;
  return {
    id: str(plan.id) || uid('plan'),
    projectId: str(plan.projectId),
    title: str(plan.title),
    date: str(plan.date),
    overview: str(plan.overview),
    logline: str(plan.logline),
    spec: str(plan.spec, SERIES_SPEC.label),
    strategy: str(plan.strategy),
    acts: plan.acts
      .filter((a) => a && typeof a === 'object')
      .map((a) => ({
        no: str(a.no),
        title: str(a.title),
        status: str(a.status),
        deviceId: str(a.deviceId),
        sceneCount: str(a.sceneCount),
        beats: Array.isArray(a.beats) ? a.beats.map((b) => str(b)).filter(Boolean) : [],
      })),
  };
}

export function parseImport(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('JSON을 읽을 수 없습니다. 형식을 확인해 주세요.');
  }
  if (!data || typeof data !== 'object' || !Array.isArray(data.projects) || data.projects.length === 0) {
    throw new Error('projects 배열이 있는 대시보드 JSON만 가져올 수 있습니다.');
  }
  return normalize(data);
}

/** 민감정보(비밀번호·전체 이메일)가 초기 데이터에 들어가지 않았는지 확인하는 가드. */
export function findSensitiveLeaks(state) {
  const text = JSON.stringify(state);
  const hits = [];
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) hits.push('이메일 주소로 보이는 문자열');
  if (/password\s*[:=]/i.test(text)) hits.push('password 필드');
  return hits;
}

export function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    get _map() {
      return map;
    },
  };
}
