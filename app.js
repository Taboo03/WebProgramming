// ============================================================================
// DriveWave LOOP - 3단 구조 프론트엔드 로직
// 1단: 오늘의 추천 코스 TOP 4 (날씨·시간대·인기 기반 항상 최대 4개 고정)
// 2단: 경로 커스텀 플래너 & 실제 도로 지도 (명소 16곳 추가·삭제·순서 변경)
// 3단: 주변 유저 공유 경로 & 리얼 후기 피드 (내 위치 반경 필터 + 추천순/최신순/가까운순 + 댓글)
// ============================================================================

const STORAGE_KEY = 'drivewave_loop_store_v4';
const FEED_PAGE_SIZE = 4;

// 1. 목포·무안·신안·영암 주변 추천 명소 & 드라이브 스팟 (경로 커스텀용)
const NEARBY_SPOTS = [
  { id: 'spot-cheonggye', name: '청계오거리', cat: 'rest', lat: 34.9130, lng: 126.4170, desc: '목포대 정문 앞 1번 국도·해안도로 진입점' },
  { id: 'spot-topmeori', name: '무안 톱머리해수욕장', cat: 'sea', lat: 34.9785, lng: 126.3762, desc: '바다 바로 옆 해안선 드라이브 & 노을 맛집' },
  { id: 'spot-jogeumnaru', name: '무안 조금나루해변', cat: 'sea', lat: 34.9982, lng: 126.3480, desc: '조용한 서해 갯벌·송림 해변 회차 포인트' },
  { id: 'spot-baekryeon', name: '무안 회산백련지', cat: 'sight', lat: 34.9389, lng: 126.5295, desc: '한적한 호수 외곽도로와 야간 산책 감성' },
  { id: 'spot-mudflat', name: '무안 황토갯벌랜드', cat: 'sight', lat: 35.0398, lng: 126.3645, desc: '해제 반도 방면 탁 트인 서해안 드라이브길' },
  { id: 'spot-peace', name: '목포 평화광장 바닷길', cat: 'night', lat: 34.7955, lng: 126.4312, desc: '바다 분수 야경과 시원한 해안도로 구간' },
  { id: 'spot-gatbawi', name: '목포 갓바위 해상보행교', cat: 'sight', lat: 34.7928, lng: 126.4192, desc: '평화광장 인근 바닷가 야간 조명 명소' },
  { id: 'spot-yudal', name: '목포 유달산 일주도로', cat: 'night', lat: 34.7895, lng: 126.3780, desc: '목포 도심·바다가 내려다보이는 야경 와인딩' },
  { id: 'spot-skywalk', name: '목포 스카이워크', cat: 'sea', lat: 34.7824, lng: 126.3672, desc: '유달유원지 앞바다와 목포대교 뷰포인트' },
  { id: 'spot-mokpobridge', name: '목포대교', cat: 'night', lat: 34.7820, lng: 126.3550, desc: '주탑 조명이 빛나는 목포 대표 해상교량' },
  { id: 'spot-aphae', name: '신안 압해대교', cat: 'night', lat: 34.8465, lng: 126.3780, desc: '신안 방면 뻥 뚫린 4차선 교량 진입로' },
  { id: 'spot-1004', name: '신안 천사대교', cat: 'sea', lat: 34.8640, lng: 126.1750, desc: '양옆이 탁 트인 7.2km 바다 위 해상교량' },
  { id: 'spot-amtae', name: '암태도 오도선착장', cat: 'rest', lat: 34.8490, lng: 126.1520, desc: '천사대교 건너 로터리 회차 & 잠깐 바다 감상' },
  { id: 'spot-f1', name: '영암 F1 국제자동차경주장', cat: 'sight', lat: 34.7380, lng: 126.4150, desc: '넓고 한산한 직선 주로와 영암방조제 연결' },
  { id: 'spot-yeongamdam', name: '영암방조제 둑길', cat: 'sea', lat: 34.7490, lng: 126.3620, desc: '바다와 호수 사이를 가로지르는 무신호 직선로' },
  { id: 'spot-namakdt', name: '남악신도시 카페·DT 거리', cat: 'rest', lat: 34.8152, lng: 126.4632, desc: '드라이브스루 커피 픽업하고 출발·복귀하기 좋은 구간' }
];

// 2. 공식 기본 코스 4개 (TOP 4 추천 풀에 포함)
const DEFAULT_OFFICIAL_COURSES = [
  {
    id: 'topmeori-loop',
    title: '무안 톱머리해변-청계만 해안선 순환 루프',
    theme: 'sea',
    themeLabel: '#바다·노을 🌊',
    durationMin: 42,
    distanceKm: 34,
    beginnerFriendly: true,
    lowSignals: true,
    likes: 38,
    createdAt: 1700000100000,
    gradient: 'linear-gradient(135deg, #0369a1 0%, #0284c7 55%, #0ea5e9 100%)',
    summary: '목포대에서 청계오거리를 지나 톱머리 해안도로를 따라 바다 옆을 시원하게 달린 뒤 학교로 복귀하는 최단 해안 루프',
    specs: ['⏱️ 45분 이하', '🔰 초보 추천', '🌅 노을 명소', '🚦 신호 적음'],
    waypoints: [
      { name: '청계오거리', lat: 34.9130, lng: 126.4170, desc: '학교 정문 나와 1번 국도·해안 방면 진입' },
      { name: '무안 톱머리해수욕장', lat: 34.9785, lng: 126.3762, desc: '바다 바로 옆으로 뻗은 시원한 해안선 주행' },
      { name: '무안 조금나루해변', lat: 34.9982, lng: 126.3480, desc: '노을 뷰포인트 통과 후 청계 방면 복귀' }
    ]
  },
  {
    id: 'mokpo-bridge-loop',
    title: '목포 평화광장-유달산-목포대교 심야 야경 루프',
    theme: 'night',
    themeLabel: '#야경·밤바리 🌉',
    durationMin: 52,
    distanceKm: 46,
    beginnerFriendly: false,
    lowSignals: false,
    likes: 51,
    createdAt: 1700000200000,
    gradient: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #1d4ed8 100%)',
    summary: '목포대생 부동의 1위 밤바리 코스! 평화광장 바닷길과 유달산 일주도로를 지나 조명 켜진 목포대교를 건너 복귀하는 야경 루프',
    specs: ['🌙 야경 최상', '💡 가로등 밝음', '⛰️ 와인딩 포함'],
    waypoints: [
      { name: '목포 평화광장 바닷길', lat: 34.7955, lng: 126.4312, desc: '바다 분수 야경 보며 해안도로 통과' },
      { name: '목포 유달산 일주도로', lat: 34.7895, lng: 126.3780, desc: '목포 도심과 바다가 내려다보이는 야경 산복도로' },
      { name: '목포대교', lat: 34.7820, lng: 126.3550, desc: '주탑 조명 켜진 해상교량 횡단 후 국도1호선 복귀' }
    ]
  },
  {
    id: '1004-bridge-loop',
    title: '신안 천사대교 해상 질주 & 압해도 순환 루프',
    theme: 'sea',
    themeLabel: '#바다·대교 🛣️',
    durationMin: 75,
    distanceKm: 65,
    beginnerFriendly: true,
    lowSignals: true,
    likes: 29,
    createdAt: 1700000300000,
    gradient: 'linear-gradient(135deg, #064e3b 0%, #047857 55%, #0284c7 100%)',
    summary: '압해도를 거쳐 국내 4위 길이(7.2km) 천사대교 위를 시원하게 달리고 암태도에서 회차해 복귀하는 압도적 개방감의 루프',
    specs: ['🌊 바다 한가운데', '🔰 초보 추천', '🚦 신호 적음'],
    waypoints: [
      { name: '신안 압해대교', lat: 34.8465, lng: 126.3780, desc: '신안 방면 시원하게 뚫린 4차선 도로 진입' },
      { name: '신안 천사대교', lat: 34.8640, lng: 126.1750, desc: '양옆이 바다인 7.2km 해상교량 하이라이트' },
      { name: '암태도 오도선착장', lat: 34.8490, lng: 126.1520, desc: '선착장 로터리 회차 후 천사대교 재도하 및 복귀' }
    ]
  },
  {
    id: 'yeongam-f1-loop',
    title: '영암호 방조제 & F1 서킷 둑길 무신호 직선 루프',
    theme: 'straight',
    themeLabel: '#무신호·직선 🏎️',
    durationMin: 44,
    distanceKm: 48,
    beginnerFriendly: true,
    lowSignals: true,
    likes: 24,
    createdAt: 1700000400000,
    gradient: 'linear-gradient(135deg, #78350f 0%, #b45309 55%, #dc2626 100%)',
    summary: '신호등과 과속방지턱에 지쳤을 때 추천! 남악을 지나 영암 F1 서킷 앞길과 영암호 방조제 직선 도로를 달리는 크루징 코스',
    specs: ['⏱️ 45분 이하', '🛣️ 직선 주로', '🚦 신호 거의 없음', '🔰 초보 추천'],
    waypoints: [
      { name: '남악신도시 카페·DT 거리', lat: 34.8152, lng: 126.4632, desc: '남악 통과 후 영암 방면으로 빠르게 진출' },
      { name: '영암 F1 국제자동차경주장', lat: 34.7380, lng: 126.4150, desc: '넓고 한산한 직선 아스팔트 구간' },
      { name: '영암방조제 둑길', lat: 34.7490, lng: 126.3620, desc: '바다와 호수 사이 둑길 횡단 후 청계 복귀' }
    ]
  }
];

// 3. 하단 유저 공유 경로 & 리얼 후기 피드 시드 데이터 (다양한 반경 테스트용)
const DEFAULT_FEED_POSTS = [
  {
    id: 'feed-baekryeon',
    author: '컴공22',
    conditionTag: '🔰 초보 무난',
    createdAtLabel: '2시간 전',
    createdAt: Date.now() - 1000 * 60 * 120,
    title: '목포대-회산백련지 30분 컷 힐링 밤바리',
    theme: 'night',
    themeLabel: '#야경·힐링 🌙',
    durationMin: 28,
    distanceKm: 22,
    beginnerFriendly: true,
    lowSignals: true,
    likes: 27,
    review: '시험 기간에 30분만 딱 바람 쐬고 오기 최고예요. 학교에서 10km도 안 떨어져 있어서 부담 없고 차도 거의 없습니다!',
    waypoints: [
      { name: '무안 회산백련지', lat: 34.9389, lng: 126.5295, desc: '한적한 호수 외곽도로 순환' }
    ],
    comments: [
      { id: 'c1', author: '기계21', text: '진짜 30분 컷이라 야식 먹고 돌기 딱 좋네요!' }
    ]
  },
  {
    id: 'feed-topmeori-sunset',
    author: '경영23',
    conditionTag: '🌅 노을 맛집',
    createdAtLabel: '5시간 전',
    createdAt: Date.now() - 1000 * 60 * 300,
    title: '톱머리 노을 보고 황토갯벌랜드 찍고 오는 서해안 루프',
    theme: 'sea',
    themeLabel: '#바다·노을 🌊',
    durationMin: 55,
    distanceKm: 44,
    beginnerFriendly: true,
    lowSignals: true,
    likes: 34,
    review: '기본 톱머리 코스에서 황토갯벌랜드까지 살짝 더 올라갔다 왔는데 해질녘 바다 색감이 미쳤어요. 노면도 깔끔합니다.',
    waypoints: [
      { name: '무안 톱머리해수욕장', lat: 34.9785, lng: 126.3762, desc: '서해 노을 감상 구간' },
      { name: '무안 황토갯벌랜드', lat: 35.0398, lng: 126.3645, desc: '해제 반도 탁 트인 해안도로' }
    ],
    comments: [
      { id: 'c2', author: '간호22', text: '이번 주말에 이 코스로 가봐야겠어요 🙌' }
    ]
  },
  {
    id: 'feed-namak-peace',
    author: '전자21',
    conditionTag: '🌙 야경 최고',
    createdAtLabel: '어제',
    createdAt: Date.now() - 1000 * 60 * 60 * 24,
    title: '남악 DT 커피 픽업 ➔ 평화광장 ➔ 갓바위 야경 루프',
    theme: 'night',
    themeLabel: '#야경·카페 ☕',
    durationMin: 45,
    distanceKm: 36,
    beginnerFriendly: true,
    lowSignals: false,
    likes: 41,
    review: '남악에서 드라이브스루로 아아 하나 픽업해서 평화광장-갓바위 돌고 오면 진짜 완벽한 저녁 루틴입니다.',
    waypoints: [
      { name: '남악신도시 카페·DT 거리', lat: 34.8152, lng: 126.4632, desc: '드라이브스루 커피 픽업' },
      { name: '목포 평화광장 바닷길', lat: 34.7955, lng: 126.4312, desc: '바다 분수 야경' },
      { name: '목포 갓바위 해상보행교', lat: 34.7928, lng: 126.4192, desc: '갓바위 조명 감상 후 복귀' }
    ],
    comments: []
  },
  {
    id: 'feed-f1-cruising',
    author: '자동차20',
    conditionTag: '🚧 공사·단속 주의',
    createdAtLabel: '2일 전',
    createdAt: Date.now() - 1000 * 60 * 60 * 48,
    title: '영암 F1 서킷 앞길 + 영암방조제 무신호 크루징',
    theme: 'straight',
    themeLabel: '#무신호·직선 🏎️',
    durationMin: 48,
    distanceKm: 49,
    beginnerFriendly: true,
    lowSignals: true,
    likes: 19,
    review: '신호등 스트레스 없이 쭉 달리기 좋은데 방조제 직선 구간 단속 카메라만 조심하세요!',
    waypoints: [
      { name: '영암 F1 국제자동차경주장', lat: 34.7380, lng: 126.4150, desc: '넓은 직선 주로' },
      { name: '영암방조제 둑길', lat: 34.7490, lng: 126.3620, desc: '바다·호수 직선 횡단' }
    ],
    comments: []
  },
  {
    id: 'feed-1004-ocean',
    author: '해양20',
    conditionTag: '🌫️ 안개 주의',
    createdAtLabel: '3일 전',
    createdAt: Date.now() - 1000 * 60 * 60 * 72,
    title: '압해대교-천사대교 바다 한가운데 왕복 드라이브',
    theme: 'sea',
    themeLabel: '#바다·대교 🌊',
    durationMin: 78,
    distanceKm: 68,
    beginnerFriendly: true,
    lowSignals: true,
    likes: 31,
    review: '거리는 좀 있지만 날씨 맑은 날 천사대교 건너면 스트레스 다 풀립니다. 해무 낀 날엔 속도 줄이세요!',
    waypoints: [
      { name: '신안 압해대교', lat: 34.8465, lng: 126.3780, desc: '신안 방면 진입' },
      { name: '신안 천사대교', lat: 34.8640, lng: 126.1750, desc: '7.2km 해상교량 질주' },
      { name: '암태도 오도선착장', lat: 34.8490, lng: 126.1520, desc: '로터리 회차 후 복귀' }
    ],
    comments: []
  }
];

// 4. 상태 관리
let store = loadStore();
let useServerApi = false;
let topFilter = 'all';
let currentSpotCategory = 'all';
let feedRadiusKm = 0; // 0 = 전체 반경
let feedVisibleCount = FEED_PAGE_SIZE;
let expandedCommentPostId = null;

let weatherContext = { isNight: false, isSunset: false, isBadWeather: false };
let smartRecommendedCourseId = 'mokpo-bridge-loop';

let currentCourse = store.officialCourses[0];
let activeWaypoints = structuredClone(currentCourse.waypoints);
let isRouteModified = false;
let isBlankCustomMode = false;

let originPoint = {
  lat: 34.9126,
  lng: 126.4385,
  name: '목포대학교 도림캠퍼스 정문'
};

let leafletMap = null;
let routeLayerGroup = null;
let spotLayerGroup = null;

// ============================================================================
// 5. 스토어 로드/저장 (추후 Flask + SQLite API로 교체할 레이어)
// ============================================================================
function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.officialCourses) && Array.isArray(parsed.feedPosts)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('localStorage load failed:', e);
  }
  return {
    officialCourses: structuredClone(DEFAULT_OFFICIAL_COURSES),
    feedPosts: structuredClone(DEFAULT_FEED_POSTS),
    likedIds: []
  };
}

function saveStore() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    console.warn('localStorage save failed:', e);
  }
}

// ============================================================================
// 6. 초기화 (Flask + SQLite 서버 연동 우선, 실패 시 localStorage 폴백)
// ============================================================================
window.addEventListener('DOMContentLoaded', async () => {
  initLeafletMap();
  fetchCheonggyeWeather();
  await syncFromServerApi();
  if (!applyRouteFromQueryString(window.location.search, true)) {
    selectCourseById(currentCourse.id, false);
  }
});

async function syncFromServerApi() {
  const statusEl = document.getElementById('backendStatusLabel');
  if (window.location.protocol === 'file:') {
    useServerApi = false;
    if (statusEl) statusEl.textContent = '로컬 브라우저 저장 모드 (python3 app.py 실행 시 DB 연동)';
    return;
  }

  try {
    const res = await fetch('/api/bootstrap');
    if (!res.ok) throw new Error('API unavailable');
    const data = await res.json();
    if (Array.isArray(data.officialCourses) && data.officialCourses.length > 0) {
      store.officialCourses = data.officialCourses;
      store.feedPosts = Array.isArray(data.feedPosts) ? data.feedPosts : [];
      currentCourse = store.officialCourses[0];
      activeWaypoints = structuredClone(currentCourse.waypoints);
      useServerApi = true;
      if (statusEl) statusEl.textContent = 'Flask + SQLite3 DB 실시간 연동 중';
    }
  } catch {
    useServerApi = false;
    if (statusEl) statusEl.textContent = '오프라인 폴백 모드 (브라우저 저장)';
  }
}

// ============================================================================
// 7. 실시간 청계면 날씨 (Open-Meteo 무료 API)
// ============================================================================
async function fetchCheonggyeWeather() {
  const hour = new Date().getHours();
  const isNight = hour >= 19 || hour < 6;
  const isSunset = hour >= 16 && hour < 19;
  weatherContext = { isNight, isSunset, isBadWeather: false };

  if (isSunset) smartRecommendedCourseId = 'topmeori-loop';
  else if (isNight) smartRecommendedCourseId = 'mokpo-bridge-loop';
  else smartRecommendedCourseId = '1004-bridge-loop';

  try {
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=34.9126&longitude=126.4385' +
      '&current=temperature_2m,weather_code,wind_speed_10m&timezone=Asia%2FSeoul';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Weather API error');
    const data = await res.json();

    const temp = Math.round(data.current.temperature_2m);
    const code = data.current.weather_code;
    const windMs = (data.current.wind_speed_10m / 3.6).toFixed(1);

    const parsed = interpretWeatherCode(code, isNight, parseFloat(windMs));
    weatherContext.isBadWeather = parsed.isBadWeather;
    updateWeatherUI(temp, windMs, parsed, isSunset, isNight);
  } catch {
    const fallback = {
      icon: isNight ? '🌙' : '⛅',
      label: isNight ? '맑은 밤' : '구름 조금',
      statusText: '드라이브 양호',
      statusClass: 'status-good',
      isBadWeather: false
    };
    updateWeatherUI(15, '2.4', fallback, isSunset, isNight);
  }

  renderTop4Courses();
}

function interpretWeatherCode(code, isNight, windMs) {
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
    return { icon: '🌧️', label: '비', statusText: '노면 미끄럼 주의', statusClass: 'status-bad', isBadWeather: true };
  }
  if ([71, 73, 75, 85, 86].includes(code)) {
    return { icon: '❄️', label: '눈', statusText: '결빙·안전 주의', statusClass: 'status-bad', isBadWeather: true };
  }
  if ([45, 48].includes(code)) {
    return { icon: '🌫️', label: '안개', statusText: '해안 해무 주의', statusClass: 'status-warn', isBadWeather: true };
  }
  if ([95, 96, 99].includes(code)) {
    return { icon: '⛈️', label: '천둥번개', statusText: '드라이브 비추천', statusClass: 'status-bad', isBadWeather: true };
  }
  if (windMs >= 9.0) {
    return { icon: '💨', label: '강풍', statusText: '해상교량 강풍 주의', statusClass: 'status-warn', isBadWeather: false };
  }
  if (code === 0) {
    return { icon: isNight ? '🌙' : '☀️', label: '맑음', statusText: '드라이브 최상 🌟', statusClass: 'status-good', isBadWeather: false };
  }
  return { icon: isNight ? '☁️' : '⛅', label: '구름 조금', statusText: '드라이브 좋음', statusClass: 'status-good', isBadWeather: false };
}

function updateWeatherUI(temp, windMs, info, isSunset, isNight) {
  document.getElementById('weatherIcon').textContent = info.icon;
  document.getElementById('weatherTemp').textContent = `${temp}°C`;
  document.getElementById('weatherCond').textContent = info.label;
  document.getElementById('weatherWind').textContent = `💨 풍속 ${windMs} m/s`;

  const badge = document.getElementById('driveStatusBadge');
  badge.textContent = info.statusText;
  badge.className = `drive-status-badge ${info.statusClass}`;

  let desc = '';
  let pickBtnText = '✨ 지금 딱 좋은 코스 보기';
  let algoPill = '날씨·시간대·인기 기반';

  if (info.isBadWeather) {
    smartRecommendedCourseId = 'yeongam-f1-loop';
    desc = '시야가 좁거나 노면이 미끄러울 수 있어요. 완만한 직선·초보 추천 코스를 우선 추천합니다.';
    pickBtnText = '🛡️ 무난한 직선 코스 보기';
    algoPill = '기상 주의 • 안전 우선 TOP 4';
  } else if (isSunset) {
    smartRecommendedCourseId = 'topmeori-loop';
    desc = '지금은 노을 시간대! 톱머리 해안도로에서 서해 노을 보며 한 바퀴 돌기 딱 좋습니다.';
    pickBtnText = '🌅 노을 추천 코스 바로가기';
    algoPill = '노을 시간대 • 바다 우선 TOP 4';
  } else if (isNight) {
    smartRecommendedCourseId = 'mokpo-bridge-loop';
    desc = '시야가 깔끔한 밤입니다. 평화광장·목포대교 야경 밤바리 코스를 우선 추천해요.';
    pickBtnText = '🌙 야경 추천 코스 바로가기';
    algoPill = '심야 시간대 • 야경 우선 TOP 4';
  } else {
    smartRecommendedCourseId = '1004-bridge-loop';
    desc = '탁 트인 낮 드라이브 날씨! 천사대교나 톱머리 해안선으로 기분 전환해 보세요.';
    pickBtnText = '🌊 낮 바다 코스 바로가기';
    algoPill = '맑은 낮 • 해안·인기 TOP 4';
  }

  document.getElementById('weatherDesc').textContent = desc;
  document.getElementById('timePickBtn').textContent = pickBtnText;
  document.getElementById('algoReasonPill').textContent = algoPill;
}

function applySmartRecommendation() {
  selectCourseById(smartRecommendedCourseId, true);
  showToast('✨ 현재 청계면 날씨·시간대에 가장 잘 맞는 코스를 선택했습니다!');
}

// ============================================================================
// 8. [1단] 오늘의 추천 코스 TOP 4 (항상 최대 4개 고정!)
// ============================================================================
function setTopFilter(filterKey) {
  topFilter = filterKey;
  document.querySelectorAll('#filterChips .chip-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filterKey);
  });
  renderTop4Courses();
}

function getAllCoursesPool() {
  // 공식 코스 + 인기 유저 공유 피드까지 알고리즘 후보군에 포함 (그래도 노출은 항상 TOP 4만!)
  const feedAsCourses = store.feedPosts.map(p => ({
    id: p.id,
    title: p.title,
    theme: p.theme,
    themeLabel: p.themeLabel || '#유저추천 🙋',
    durationMin: p.durationMin,
    distanceKm: p.distanceKm,
    beginnerFriendly: p.beginnerFriendly,
    lowSignals: p.lowSignals,
    likes: p.likes,
    gradient: getThemeGradient(p.theme),
    summary: p.review,
    specs: [p.conditionTag, '🙋 유저 공유'],
    waypoints: p.waypoints,
    isUserFeed: true
  }));
  return [...store.officialCourses, ...feedAsCourses];
}

function scoreCourseForAlgorithm(c) {
  let score = c.likes * 1.2;
  if (!c.isUserFeed) score += 10; // 검증된 기본 코스에 약간의 기본 가중치
  if (weatherContext.isBadWeather && (c.theme === 'straight' || c.beginnerFriendly)) score += 25;
  if (weatherContext.isSunset && c.theme === 'sea') score += 22;
  if (weatherContext.isNight && c.theme === 'night') score += 22;
  if (!weatherContext.isNight && !weatherContext.isBadWeather && c.theme === 'sea') score += 12;
  return score;
}

function renderTop4Courses() {
  const grid = document.getElementById('topCourseGrid');
  let pool = getAllCoursesPool().filter(c => {
    if (topFilter === 'short' && c.durationMin > 45) return false;
    if (topFilter === 'sea' && c.theme !== 'sea') return false;
    if (topFilter === 'night' && c.theme !== 'night') return false;
    if (topFilter === 'straight' && c.theme !== 'straight' && !c.lowSignals) return false;
    if (topFilter === 'beginner' && !c.beginnerFriendly) return false;
    return true;
  });

  // 알고리즘 점수순 정렬 후 딱 4개만 자르기!
  const top4 = pool.sort((a, b) => scoreCourseForAlgorithm(b) - scoreCourseForAlgorithm(a)).slice(0, 4);

  if (top4.length === 0) {
    grid.innerHTML = `<div class="empty-courses-state">해당 조건의 추천 코스가 없습니다. 다른 필터를 선택해 보세요.</div>`;
    return;
  }

  grid.innerHTML = top4.map((c, idx) => {
    const wpNames = c.waypoints.map(w => w.name.split(' ')[0]).join(' ➔ ');
    const isLiked = store.likedIds.includes(c.id);
    const isSelected = !isBlankCustomMode && currentCourse && currentCourse.id === c.id;

    return `
      <article class="course-card ${isSelected ? 'selected' : ''}" data-id="${c.id}" onclick="selectCourseById('${c.id}', true)">
        <div class="card-banner" style="background: ${c.gradient}">
          <div class="card-top-badges">
            <span class="badge-theme">TOP ${idx + 1} • ${escapeHtml(c.themeLabel)}</span>
            <span class="badge-loop">${c.isUserFeed ? '유저 인기' : '원점 복귀'}</span>
          </div>
          <div class="card-loop-graphic">
            목포대 ➔ ${escapeHtml(wpNames)} ➔ 목포대
          </div>
        </div>
        <div class="card-body">
          <h3>${escapeHtml(c.title)}</h3>
          <p>${escapeHtml(c.summary)}</p>
          <div class="card-tags-mini">
            ${(c.specs || []).slice(0, 3).map(s => `<span class="mini-tag">${escapeHtml(s)}</span>`).join('')}
          </div>
          <div class="card-specs">
            <div class="card-spec-left">
              <span>⏱️ ${c.durationMin}분</span>
              <span>🛣️ ${c.distanceKm}km</span>
            </div>
            <div class="card-spec-right">
              <button
                type="button"
                class="card-like-pill ${isLiked ? 'liked' : ''}"
                onclick="event.stopPropagation(); toggleCourseLike('${c.id}')"
              >❤️ ${c.likes}</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function pickRandomCourse() {
  const all = getAllCoursesPool();
  const pool = all.length > 1 ? all.filter(c => c.id !== currentCourse?.id) : all;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  if (!picked) return;

  selectCourseById(picked.id, true);
  showToast(`🎲 오늘의 랜덤 추천: [${picked.title}]`);
}

// ============================================================================
// 9. [2단] 경로 선택 & 커스터마이저 (추가 / 삭제 / 순서 변경)
// ============================================================================
function selectCourseById(courseId, shouldScroll = false) {
  const found = getAllCoursesPool().find(c => c.id === courseId);
  if (!found) return;
  currentCourse = found;
  isBlankCustomMode = false;
  activeWaypoints = structuredClone(found.waypoints);
  isRouteModified = false;

  refreshAllViews();

  if (shouldScroll) {
    document.getElementById('loop-planner').scrollIntoView({ behavior: 'smooth' });
  }
}

function startBlankCustomRoute() {
  isBlankCustomMode = true;
  activeWaypoints = [];
  isRouteModified = true;

  refreshAllViews();
  document.getElementById('loop-planner').scrollIntoView({ behavior: 'smooth' });
  showToast('우측 명소 목록이나 지도 위 보라색 핀을 눌러 나만의 경유지를 추가해 보세요!');
}

function resetEditedRoute() {
  if (isBlankCustomMode) {
    selectCourseById(store.officialCourses[0].id, false);
    return;
  }
  activeWaypoints = structuredClone(currentCourse.waypoints);
  isRouteModified = false;
  refreshAllViews();
  showToast('원래 경로로 복구했습니다.');
}

function clearWaypointsOnly() {
  activeWaypoints = [];
  isRouteModified = true;
  refreshAllViews();
  showToast('경유지를 비웠습니다. 주변 명소를 클릭해 새로 추가해 보세요!');
}

function addSpotToRoute(spotId) {
  const spot = NEARBY_SPOTS.find(s => s.id === spotId);
  if (!spot) return;

  const existingIdx = activeWaypoints.findIndex(w => w.name === spot.name);
  if (existingIdx >= 0) {
    activeWaypoints.splice(existingIdx, 1);
    markRouteModified();
    showToast(`[${spot.name}]을(를) 경로에서 뺐습니다.`);
    return;
  }

  if (activeWaypoints.length >= 6) {
    showToast('경유지는 최대 6곳까지 넣을 수 있습니다.');
    return;
  }

  activeWaypoints.push({
    name: spot.name,
    lat: spot.lat,
    lng: spot.lng,
    desc: spot.desc
  });
  markRouteModified();
  showToast(`📍 [${spot.name}]이(가) 현재 경로에 추가되었습니다!`);
}

function moveWaypoint(index, delta) {
  const target = index + delta;
  if (target < 0 || target >= activeWaypoints.length) return;
  const temp = activeWaypoints[index];
  activeWaypoints[index] = activeWaypoints[target];
  activeWaypoints[target] = temp;
  markRouteModified();
}

function removeWaypoint(index) {
  const removed = activeWaypoints.splice(index, 1)[0];
  markRouteModified();
  if (removed) showToast(`[${removed.name}] 경유지를 삭제했습니다.`);
}

function markRouteModified() {
  if (isBlankCustomMode) {
    isRouteModified = true;
  } else {
    const origNames = currentCourse.waypoints.map(w => w.name).join('|');
    const currNames = activeWaypoints.map(w => w.name).join('|');
    isRouteModified = origNames !== currNames;
  }
  refreshAllViews();
}

function refreshAllViews() {
  renderTop4Courses();
  renderPlannerDetail();
  renderNearbySpots();
  renderLeafletRoute();
  renderUserFeed();
}

function estimateRouteStats(waypoints) {
  if (!waypoints || waypoints.length === 0) return { distanceKm: 0, durationMin: 0 };
  if (!isRouteModified && !isBlankCustomMode && currentCourse) {
    return { distanceKm: currentCourse.distanceKm, durationMin: currentCourse.durationMin };
  }

  const pts = [originPoint, ...waypoints, originPoint];
  let straightKm = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    straightKm += haversineKm(pts[i].lat, pts[i].lng, pts[i + 1].lat, pts[i + 1].lng);
  }
  const roadKm = Math.max(5, Math.round(straightKm * 1.35));
  const durationMin = Math.max(12, Math.round((roadKm / 46) * 60));
  return { distanceKm: roadKm, durationMin };
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// 현재 위치(originPoint)에서 특정 경로의 가장 가까운 경유지까지 직선거리(km)
function getRouteDistanceFromOrigin(waypoints) {
  if (!waypoints || waypoints.length === 0) return 999;
  let minKm = Infinity;
  waypoints.forEach(w => {
    const d = haversineKm(originPoint.lat, originPoint.lng, w.lat, w.lng);
    if (d < minKm) minKm = d;
  });
  return parseFloat(minKm.toFixed(1));
}

function renderPlannerDetail() {
  const stats = estimateRouteStats(activeWaypoints);
  const titleEl = document.getElementById('currentCourseTitle');
  const metaEl = document.getElementById('currentCourseMeta');
  const summaryEl = document.getElementById('currentCourseSummary');
  const specsEl = document.getElementById('currentCourseSpecs');
  const chipEl = document.getElementById('mapCourseChip');

  if (isBlankCustomMode) {
    titleEl.textContent = '나만의 커스텀 순환 루프 (작성 중)';
    summaryEl.textContent = '우측 주변 명소를 클릭해 원하는 경유지를 자유롭게 조합해 보세요.';
    specsEl.innerHTML = `<span class="spec-chip">🛠️ 직접 경로 설계</span>`;
    chipEl.textContent = '🛠️ 커스텀 루프 설계 중';
  } else {
    titleEl.textContent = isRouteModified ? `${currentCourse.title} (수정됨)` : currentCourse.title;
    summaryEl.textContent = currentCourse.summary;
    specsEl.innerHTML = (currentCourse.specs || []).map(s => `<span class="spec-chip">${escapeHtml(s)}</span>`).join('');
    chipEl.textContent = `📍 ${currentCourse.title}`;
  }

  metaEl.textContent = activeWaypoints.length > 0
    ? `예상 약 ${stats.durationMin}분 • ${stats.distanceKm}km`
    : '경유지 없음';

  document.getElementById('modifiedBadge').style.display = isRouteModified ? 'inline-flex' : 'none';
  document.getElementById('resetRouteBtn').style.display = isRouteModified ? 'inline-block' : 'none';

  const likeBtn = document.getElementById('detailLikeBtn');
  likeBtn.style.display = isBlankCustomMode ? 'none' : 'inline-flex';
  if (!isBlankCustomMode && currentCourse) {
    const liveObj = findCourseRawById(currentCourse.id);
    const isLiked = store.likedIds.includes(currentCourse.id);
    likeBtn.classList.toggle('liked', isLiked);
    document.getElementById('detailLikeCount').textContent = liveObj ? liveObj.likes : currentCourse.likes;
  }

  renderTimeline(activeWaypoints);
  renderSegmentQuickLinks(activeWaypoints);
  updateShareLinkPreview();
}

function renderTimeline(waypoints) {
  const listEl = document.getElementById('loopTimelineList');
  let html = `
    <li class="origin-node">
      <div class="node-badge">출발</div>
      <div class="node-text">
        <strong>${escapeHtml(originPoint.name)}</strong>
        <span>무정차 순환 드라이브 시작</span>
      </div>
    </li>
  `;

  if (waypoints.length === 0) {
    html += `
      <li class="empty-wp-node">
        경유지가 비어 있습니다. 우측 주변 명소 목록에서 원하는 곳을 눌러 추가해 보세요!
      </li>
    `;
  } else {
    waypoints.forEach((wp, i) => {
      html += `
        <li>
          <div class="node-badge">${i + 1}</div>
          <div class="node-text">
            <strong>${escapeHtml(wp.name)}</strong>
            <span>${escapeHtml(wp.desc || '경유 포인트')}</span>
          </div>
          <div class="wp-action-btns">
            <button type="button" class="btn-wp-ctl" title="위로" onclick="moveWaypoint(${i}, -1)" ${i === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="btn-wp-ctl" title="아래로" onclick="moveWaypoint(${i}, 1)" ${i === waypoints.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="btn-wp-ctl btn-wp-del" title="삭제" onclick="removeWaypoint(${i})">✕</button>
          </div>
        </li>
      `;
    });
  }

  html += `
    <li class="return-node">
      <div class="node-badge">복귀</div>
      <div class="node-text">
        <strong>${escapeHtml(originPoint.name)} (원점 복귀)</strong>
        <span>안 내리고 기분 전환 후 안전 복귀</span>
      </div>
    </li>
  `;

  listEl.innerHTML = html;
}

// 주변 명소 패널
function setSpotCategory(cat) {
  currentSpotCategory = cat;
  document.querySelectorAll('#spotCatTabs .spot-tab').forEach(b => {
    b.classList.toggle('active', b.dataset.cat === cat);
  });
  renderNearbySpots();
}

function renderNearbySpots() {
  const grid = document.getElementById('nearbySpotGrid');
  const filtered = currentSpotCategory === 'all'
    ? NEARBY_SPOTS
    : NEARBY_SPOTS.filter(s => s.cat === currentSpotCategory);

  grid.innerHTML = filtered.map(spot => {
    const isAdded = activeWaypoints.some(w => w.name === spot.name);
    return `
      <div class="spot-item-card ${isAdded ? 'added' : ''}">
        <div class="spot-info">
          <strong>${escapeHtml(spot.name)}</strong>
          <span>${escapeHtml(spot.desc)}</span>
        </div>
        <button
          type="button"
          class="btn-spot-toggle ${isAdded ? 'is-added' : ''}"
          onclick="addSpotToRoute('${spot.id}')"
        >${isAdded ? '✓ 추가됨' : '+ 추가'}</button>
      </div>
    `;
  }).join('');
}

// 출발 원점 & 실제 GPS (변경 시 하단 반경 피드 거리도 자동 재계산!)
function updateOriginFromPreset() {
  const val = document.getElementById('startPointSelect').value;
  const [lat, lng, name] = val.split(',');
  originPoint = { lat: parseFloat(lat), lng: parseFloat(lng), name };
  refreshAllViews();
  showToast(`기준 위치가 [${name}]으로 변경되었습니다. 아래 반경 피드도 갱신됩니다.`);
}

function useRealGPSLocation() {
  if (!navigator.geolocation) {
    showToast('이 브라우저에서는 위치 정보(GPS)를 지원하지 않습니다.');
    return;
  }

  const btn = document.getElementById('gpsBtn');
  btn.textContent = '찾는 중...';
  btn.disabled = true;

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      originPoint = {
        lat: parseFloat(pos.coords.latitude.toFixed(5)),
        lng: parseFloat(pos.coords.longitude.toFixed(5)),
        name: '내 현재 위치 (GPS)'
      };
      btn.textContent = '🎯 내 위치';
      btn.disabled = false;
      refreshAllViews();
      showToast('📍 실제 GPS 위치가 출발지 및 반경 필터 기준으로 설정되었습니다!');
    },
    () => {
      btn.textContent = '🎯 내 위치';
      btn.disabled = false;
      showToast('위치 권한이 거부되었거나 가져올 수 없어 기본 출발지를 유지합니다.');
    },
    { enableHighAccuracy: true, timeout: 6000 }
  );
}

// ============================================================================
// 10. 실제 지도 (Leaflet)
// ============================================================================
function initLeafletMap() {
  const container = document.getElementById('leafletMap');
  if (typeof L === 'undefined') {
    container.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;height:100%;padding:24px;text-align:center;color:#94a3b8;font-size:13px;">
        오프라인 환경이거나 지도 라이브러리를 불러오지 못했습니다.
      </div>
    `;
    return;
  }

  leafletMap = L.map('leafletMap', {
    center: [34.86, 126.38],
    zoom: 11,
    zoomControl: true
  });

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(leafletMap);

  spotLayerGroup = L.layerGroup().addTo(leafletMap);
  routeLayerGroup = L.layerGroup().addTo(leafletMap);

  // 그리드 레이아웃 렌더링 이후 타일이 깨지거나 안 보이는 현상 방지
  setTimeout(() => {
    if (leafletMap) leafletMap.invalidateSize();
  }, 250);

  window.addEventListener('resize', () => {
    if (leafletMap) leafletMap.invalidateSize();
  });
}

function renderLeafletRoute() {
  if (!leafletMap || !routeLayerGroup || !spotLayerGroup) return;
  routeLayerGroup.clearLayers();
  spotLayerGroup.clearLayers();

  NEARBY_SPOTS.forEach(spot => {
    if (activeWaypoints.some(w => w.name === spot.name)) return;
    const spotIcon = L.divIcon({
      className: '',
      html: `<div class="custom-map-pin pin-spot" style="width:20px;height:20px;">+</div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });

    L.marker([spot.lat, spot.lng], { icon: spotIcon })
      .bindPopup(
        `<strong>📍 ${escapeHtml(spot.name)}</strong><br/>` +
        `<span style="font-size:11px;color:#94a3b8;">${escapeHtml(spot.desc)}</span><br/>` +
        `<button type="button" class="popup-add-btn" onclick="addSpotToRoute('${spot.id}')">+ 현재 경로에 추가</button>`
      )
      .addTo(spotLayerGroup);
  });

  if (activeWaypoints.length > 0) {
    const latlngs = [
      [originPoint.lat, originPoint.lng],
      ...activeWaypoints.map(w => [w.lat, w.lng]),
      [originPoint.lat, originPoint.lng]
    ];

    L.polyline(latlngs, { color: '#0284c7', weight: 9, opacity: 0.35, lineJoin: 'round' }).addTo(routeLayerGroup);
    L.polyline(latlngs, { color: '#38bdf8', weight: 3.5, opacity: 0.95, dashArray: '8, 8', lineJoin: 'round' }).addTo(routeLayerGroup);
  }

  const originIcon = L.divIcon({
    className: '',
    html: `<div class="custom-map-pin pin-origin" style="width:30px;height:30px;">출발</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });

  L.marker([originPoint.lat, originPoint.lng], { icon: originIcon })
    .bindPopup(`<strong>🎓 ${escapeHtml(originPoint.name)}</strong><br/>출발 및 원점 복귀 지점`)
    .addTo(routeLayerGroup);

  activeWaypoints.forEach((wp, idx) => {
    const wpIcon = L.divIcon({
      className: '',
      html: `<div class="custom-map-pin pin-wp" style="width:26px;height:26px;">${idx + 1}</div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13]
    });

    const kakaoUrl = `https://map.kakao.com/link/to/${encodeURIComponent(wp.name)},${wp.lat},${wp.lng}`;
    L.marker([wp.lat, wp.lng], { icon: wpIcon })
      .bindPopup(
        `<strong>[경유 ${idx + 1}] ${escapeHtml(wp.name)}</strong><br/>` +
        `<span style="font-size:11px;color:#94a3b8;">${escapeHtml(wp.desc || '')}</span><br/>` +
        `<a href="${kakaoUrl}" target="_blank" style="color:#38bdf8;font-weight:700;font-size:11px;">카카오맵 길찾기 ↗</a>`
      )
      .addTo(routeLayerGroup);
  });

  fitMapToCurrentRoute();
}

function fitMapToCurrentRoute() {
  if (!leafletMap) return;
  leafletMap.invalidateSize();
  if (activeWaypoints.length === 0) {
    leafletMap.setView([originPoint.lat, originPoint.lng], 11);
    return;
  }
  const pts = [
    [originPoint.lat, originPoint.lng],
    ...activeWaypoints.map(w => [w.lat, w.lng])
  ];
  leafletMap.fitBounds(pts, { padding: [44, 44] });
}

// ============================================================================
// 11. 내비게이션 연동 (출발지 + 경유지 + 도착지 좌표 정확 반영)
// ============================================================================
function latLngToMercator(lat, lng) {
  const x = (lng * 20037508.34) / 180;
  let y = Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) / (Math.PI / 180);
  y = (y * 20037508.34) / 180;
  return { x: x.toFixed(2), y: y.toFixed(2) };
}

function formatKakaoPoint(pt) {
  const safeName = String(pt.name || '지점').replace(/[/,]/g, ' ').trim();
  return `${encodeURIComponent(safeName)},${pt.lat},${pt.lng}`;
}

function buildKakaoCarUrl(fromPt, toPt) {
  return `https://map.kakao.com/link/by/car/${formatKakaoPoint(fromPt)}/${formatKakaoPoint(toPt)}`;
}

function openKakaoMapRoute() {
  if (!activeWaypoints.length) {
    showToast('경유지를 먼저 1곳 이상 추가해 주세요!');
    return;
  }
  // 카카오맵 공식 경유지 지원 형식 (최대 경유지 5개): /link/by/car/출발/경유1/경유2/.../복귀
  const points = [
    originPoint,
    ...activeWaypoints.slice(0, 5),
    { ...originPoint, name: `${originPoint.name} (복귀)` }
  ];
  const kakaoLoopUrl = `https://map.kakao.com/link/by/car/${points.map(formatKakaoPoint).join('/')}`;
  window.open(kakaoLoopUrl, '_blank');
  showToast(`카카오맵에서 [출발 ➔ 경유 ${Math.min(activeWaypoints.length, 5)}곳 ➔ 복귀] 경로를 열었습니다!`);
}

function openNaverMapRoute() {
  if (!activeWaypoints.length) {
    showToast('경유지를 먼저 1곳 이상 추가해 주세요!');
    return;
  }
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  if (isMobile) {
    let schemeUrl =
      `nmap://route/car?slat=${originPoint.lat}&slng=${originPoint.lng}&sname=${encodeURIComponent(originPoint.name)}` +
      `&dlat=${originPoint.lat}&dlng=${originPoint.lng}&dname=${encodeURIComponent(originPoint.name + ' 복귀')}`;
    activeWaypoints.slice(0, 5).forEach((wp, idx) => {
      const n = idx + 1;
      schemeUrl += `&v${n}lat=${wp.lat}&v${n}lng=${wp.lng}&v${n}name=${encodeURIComponent(wp.name)}`;
    });
    schemeUrl += '&appname=com.drivewave.loop';
    window.location.href = schemeUrl;
    return;
  }

  // PC 네이버 지도: EPSG:3857 좌표로 출발지 + 경유지 전체 + 원점 복귀 도착지 자동 세팅
  const sM = latLngToMercator(originPoint.lat, originPoint.lng);
  const startSeg = `${sM.x},${sM.y},${encodeURIComponent(originPoint.name)},,ADDRESS_POI`;
  const endSeg = `${sM.x},${sM.y},${encodeURIComponent(originPoint.name + ' (복귀)')},,ADDRESS_POI`;
  const viaSeg = activeWaypoints
    .slice(0, 5)
    .map(wp => {
      const m = latLngToMercator(wp.lat, wp.lng);
      return `${m.x},${m.y},${encodeURIComponent(wp.name)},,ADDRESS_POI`;
    })
    .join(':');

  const naverUrl = `https://map.naver.com/p/directions/${startSeg}/${endSeg}/${viaSeg}/car`;
  window.open(naverUrl, '_blank');
  showToast(`네이버 지도에서 [출발 ➔ 경유 ${activeWaypoints.length}곳 ➔ 복귀] 경로를 열었습니다!`);
}

function renderSegmentQuickLinks(waypoints) {
  const box = document.getElementById('segmentLinksBox');
  if (!waypoints.length) {
    box.innerHTML = '';
    return;
  }
  const nodes = [originPoint, ...waypoints, { ...originPoint, name: `${originPoint.name} (복귀)` }];
  let html = `<span style="width:100%; font-size:11px; color:#93c5fd; font-weight:700;">⚡ 카카오맵 구간별 자동차 길찾기 (출발→도착 자동 세팅):</span>`;

  for (let i = 0; i < nodes.length - 1; i++) {
    const fromPt = nodes[i];
    const toPt = nodes[i + 1];
    const url = buildKakaoCarUrl(fromPt, toPt);
    const label = i === nodes.length - 2
      ? `🔄 복귀 (${fromPt.name.split(' ')[0]} ➔ 원점)`
      : `${i + 1}구간 (${fromPt.name.split(' ')[0]} ➔ ${toPt.name.split(' ')[0]})`;
    html += `<a href="${url}" target="_blank" class="seg-chip">${escapeHtml(label)} ↗</a>`;
  }
  box.innerHTML = html;
}

// ============================================================================
// 12. [3단] 주변 유저 공유 경로 & 리얼 후기 피드 (반경 필터 + 정렬 + 댓글 + 더보기)
// ============================================================================
function setFeedRadius(km) {
  feedRadiusKm = km;
  document.querySelectorAll('#radiusChips .radius-btn').forEach(b => {
    b.classList.toggle('active', parseInt(b.dataset.radius, 10) === km);
  });
  resetFeedPaginationAndRender();
}

function resetFeedPaginationAndRender() {
  feedVisibleCount = FEED_PAGE_SIZE;
  renderUserFeed();
}

function loadMoreFeed() {
  feedVisibleCount += FEED_PAGE_SIZE;
  renderUserFeed();
}

function renderUserFeed() {
  document.getElementById('feedOriginLabel').textContent = `📍 기준: ${originPoint.name}`;

  const query = (document.getElementById('feedSearchInput')?.value || '').trim().toLowerCase();
  const sortBy = document.getElementById('feedSortSelect')?.value || 'likes';

  let posts = store.feedPosts.map(p => ({
    ...p,
    distFromOrigin: getRouteDistanceFromOrigin(p.waypoints)
  }));

  // 반경 필터 적용
  if (feedRadiusKm > 0) {
    posts = posts.filter(p => p.distFromOrigin <= feedRadiusKm);
  }

  // 검색어 필터 적용
  if (query) {
    posts = posts.filter(p => {
      const text = [p.title, p.review, p.author, p.conditionTag, ...p.waypoints.map(w => w.name)].join(' ').toLowerCase();
      return text.includes(query);
    });
  }

  // 정렬 적용
  if (sortBy === 'likes') posts.sort((a, b) => b.likes - a.likes);
  else if (sortBy === 'newest') posts.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  else if (sortBy === 'nearest') posts.sort((a, b) => a.distFromOrigin - b.distFromOrigin);

  const listEl = document.getElementById('userFeedList');
  const moreWrap = document.getElementById('feedMoreWrap');

  if (posts.length === 0) {
    listEl.innerHTML = `
      <div class="empty-list-msg">
        ${feedRadiusKm > 0 ? `현재 위치 기준 ${feedRadiusKm}km 이내에 공유된 경로가 없습니다. 반경을 넓히거나 직접 첫 경로를 공유해 보세요!` : '조건에 맞는 공유 경로가 없습니다.'}
      </div>
    `;
    moreWrap.style.display = 'none';
    return;
  }

  const visiblePosts = posts.slice(0, feedVisibleCount);

  listEl.innerHTML = visiblePosts.map(p => {
    const isLiked = store.likedIds.includes(p.id);
    const isActive = !isBlankCustomMode && currentCourse && currentCourse.id === p.id;
    const isCommentsOpen = expandedCommentPostId === p.id;
    const wpChain = p.waypoints.map(w => w.name).join(' ➔ ');
    const comments = p.comments || [];

    return `
      <article class="feed-card ${isActive ? 'active-on-map' : ''}">
        <div class="feed-card-top">
          <div class="feed-author-meta">
            <span class="feed-author">👤 ${escapeHtml(p.author)}</span>
            <span class="review-tag-badge">${escapeHtml(p.conditionTag)}</span>
            <span class="feed-time">${escapeHtml(p.createdAtLabel || '방금 전')}</span>
          </div>
          <span class="feed-dist-badge">📍 내 위치에서 ${p.distFromOrigin}km</span>
        </div>

        <div class="feed-title-row">
          <h3>${escapeHtml(p.title)}</h3>
          <span class="feed-stats-inline">⏱️ 약 ${p.durationMin}분 • 🛣️ ${p.distanceKm}km</span>
        </div>

        <div class="feed-route-strip">
          출발 ➔ ${escapeHtml(wpChain)} ➔ 원점 복귀
        </div>

        <p class="feed-review-body">${escapeHtml(p.review)}</p>

        <div class="feed-card-actions">
          <div class="feed-action-left">
            <button type="button" class="btn-feed-action ${isLiked ? 'liked' : ''}" onclick="toggleCourseLike('${p.id}')">
              ❤️ 추천 ${p.likes}
            </button>
            <button type="button" class="btn-feed-action" onclick="toggleFeedComments('${p.id}')">
              💬 댓글 ${comments.length}
            </button>
            ${useServerApi && p.hasDeletePin !== false ? `
              <button type="button" class="btn-feed-action" onclick="deleteFeedPostWithPin('${p.id}')" title="작성 시 입력한 비밀번호로 삭제">
                🗑️ 삭제
              </button>
            ` : ''}
          </div>
          <button type="button" class="btn-load-route" onclick="selectCourseById('${p.id}', true)">
            🗺️ 지도에 불러오기
          </button>
        </div>

        ${isCommentsOpen ? `
          <div class="feed-comments-drawer">
            <ul class="comment-list">
              ${comments.length === 0
          ? `<li class="comment-item" style="color:#64748b;">아직 댓글이 없습니다. 이 경로에 대한 의견이나 도로 상태를 남겨보세요!</li>`
          : comments.map(c => `
                    <li class="comment-item">
                      <span><strong>${escapeHtml(c.author)}</strong>${escapeHtml(c.text)}</span>
                    </li>
                  `).join('')
        }
            </ul>
            <form class="comment-form" onsubmit="handleFeedCommentSubmit(event, '${p.id}')">
              <input type="text" class="c-author" id="cAuthor_${p.id}" placeholder="닉네임" maxlength="14" required />
              <input type="text" class="c-text" id="cText_${p.id}" placeholder="이 경로에 댓글 남기기..." maxlength="120" required />
              <button type="submit" class="btn-comment-submit">등록</button>
            </form>
          </div>
        ` : ''}
      </article>
    `;
  }).join('');

  if (posts.length > feedVisibleCount) {
    moreWrap.style.display = 'block';
    document.getElementById('feedMoreBtn').textContent = `더 보기 (${visiblePosts.length} / ${posts.length})`;
  } else {
    moreWrap.style.display = 'none';
  }
}

function toggleFeedComments(postId) {
  expandedCommentPostId = expandedCommentPostId === postId ? null : postId;
  renderUserFeed();
}

async function handleFeedCommentSubmit(e, postId) {
  e.preventDefault();
  const post = store.feedPosts.find(p => p.id === postId);
  if (!post) return;

  const author = document.getElementById(`cAuthor_${postId}`).value.trim();
  const text = document.getElementById(`cText_${postId}`).value.trim();
  if (!author || !text) return;

  if (useServerApi) {
    try {
      const res = await fetch(`/api/feed/${encodeURIComponent(postId)}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author, text })
      });
      if (!res.ok) throw new Error('comment failed');
      const created = await res.json();
      post.comments = post.comments || [];
      post.comments.push(created);
      renderUserFeed();
      showToast('💬 댓글이 DB에 저장되었습니다!');
      return;
    } catch {
      showToast('댓글 저장 중 오류가 발생했습니다.');
      return;
    }
  }

  post.comments = post.comments || [];
  post.comments.push({ id: 'c_' + Date.now(), author, text });
  saveStore();
  renderUserFeed();
  showToast('💬 댓글이 등록되었습니다!');
}

async function deleteFeedPostWithPin(postId) {
  const pin = prompt('게시글 작성 시 설정한 삭제 비밀번호를 입력하세요:');
  if (pin === null) return;
  if (!pin.trim()) {
    showToast('비밀번호를 입력해 주세요.');
    return;
  }

  try {
    const res = await fetch(`/api/feed/${encodeURIComponent(postId)}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: pin.trim() })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || '비밀번호가 일치하지 않습니다.');
      return;
    }

    store.feedPosts = store.feedPosts.filter(p => p.id !== postId);
    if (currentCourse && currentCourse.id === postId) {
      selectCourseById(store.officialCourses[0].id, false);
    } else {
      refreshAllViews();
    }
    showToast('🗑️ 게시글이 삭제되었습니다.');
  } catch {
    showToast('삭제 요청 중 오류가 발생했습니다.');
  }
}

// 좋아요 공통 (공식 코스 / 피드 코스 모두 지원)
function findCourseRawById(id) {
  return (
    store.officialCourses.find(c => c.id === id) ||
    store.feedPosts.find(p => p.id === id)
  );
}

async function toggleCourseLike(courseId) {
  const target = findCourseRawById(courseId);
  if (!target) return;

  const idx = store.likedIds.indexOf(courseId);
  const action = idx >= 0 ? 'unlike' : 'like';

  if (idx >= 0) {
    store.likedIds.splice(idx, 1);
    target.likes = Math.max(0, target.likes - 1);
  } else {
    store.likedIds.push(courseId);
    target.likes += 1;
    showToast('❤️ 경로를 추천했습니다!');
  }

  saveStore();
  renderTop4Courses();
  renderPlannerDetail();
  renderUserFeed();

  if (useServerApi) {
    try {
      const res = await fetch(`/api/courses/${encodeURIComponent(courseId)}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      if (res.ok) {
        const data = await res.json();
        target.likes = data.likes;
        renderTop4Courses();
        renderPlannerDetail();
        renderUserFeed();
      }
    } catch {
      // UI already optimistically updated
    }
  }
}

// ============================================================================
// 13. 커스텀 경로 + 후기 피드 공유 모달
// ============================================================================
function openShareModal() {
  if (activeWaypoints.length === 0) {
    showToast('공유할 경유지를 최소 1곳 이상 추가해 주세요!');
    return;
  }

  const stats = estimateRouteStats(activeWaypoints);
  document.getElementById('shareCourseDuration').value = stats.durationMin;
  document.getElementById('shareCourseDistance').value = stats.distanceKm;

  const preview = document.getElementById('sharePreviewSpots');
  preview.innerHTML = activeWaypoints
    .map((w, i) => `<span class="draft-spot-chip">${i + 1}. ${escapeHtml(w.name)}</span>`)
    .join('');

  const defaultName = activeWaypoints.map(w => w.name.split(' ')[0]).slice(0, 3).join('-') + ' 순환 루프';
  document.getElementById('shareCourseTitle').value = defaultName;
  document.getElementById('shareCourseReview').value = '';
  document.getElementById('shareModal').style.display = 'flex';
}

function closeShareModal() {
  document.getElementById('shareModal').style.display = 'none';
}

function handleBackdropClick(e) {
  if (e.target.id === 'shareModal') closeShareModal();
}

async function handleCourseShareSubmit(e) {
  e.preventDefault();
  if (activeWaypoints.length === 0) return;

  const author = document.getElementById('shareAuthor').value.trim();
  const deletePin = (document.getElementById('shareDeletePin')?.value || '').trim();
  const conditionTag = document.getElementById('shareConditionTag').value;
  const title = document.getElementById('shareCourseTitle').value.trim();
  const review = document.getElementById('shareCourseReview').value.trim();
  const theme = document.getElementById('shareCourseTheme').value;
  const durationMin = parseInt(document.getElementById('shareCourseDuration').value, 10) || 40;
  const distanceKm = parseInt(document.getElementById('shareCourseDistance').value, 10) || 30;
  const beginnerFriendly = document.getElementById('shareCourseBeginner').checked;
  const lowSignals = document.getElementById('shareCourseLowSignals').checked;

  const themeLabels = {
    sea: '#바다·노을 🌊',
    night: '#야경·밤바리 🌉',
    straight: '#무신호·직선 🏎️'
  };

  let createdPost = null;

  if (useServerApi) {
    try {
      const res = await fetch('/api/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author,
          deletePin,
          conditionTag,
          title,
          review,
          theme,
          durationMin,
          distanceKm,
          beginnerFriendly,
          lowSignals,
          waypoints: activeWaypoints
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || '피드 등록에 실패했습니다.');
        return;
      }
      createdPost = await res.json();
    } catch {
      showToast('서버 연결에 실패했습니다.');
      return;
    }
  } else {
    createdPost = {
      id: 'feed_' + Date.now(),
      author,
      hasDeletePin: Boolean(deletePin),
      conditionTag,
      createdAtLabel: '방금 전',
      createdAt: Date.now(),
      title,
      theme,
      themeLabel: themeLabels[theme],
      durationMin,
      distanceKm,
      beginnerFriendly,
      lowSignals,
      likes: 1,
      review,
      waypoints: structuredClone(activeWaypoints),
      comments: []
    };
  }

  store.feedPosts.unshift(createdPost);
  saveStore();

  if (document.getElementById('shareDeletePin')) {
    document.getElementById('shareDeletePin').value = '';
  }
  closeShareModal();
  document.getElementById('feedSortSelect').value = 'newest';
  setFeedRadius(0);
  selectCourseById(createdPost.id, false);
  document.getElementById('community').scrollIntoView({ behavior: 'smooth' });
  showToast('🎉 주변 경로 피드에 공유되었습니다!');
}

// ============================================================================
// 14. 로그인 없이 경로 저장: URL 링크 생성, 복사, 붙여넣기 불러오기
// ============================================================================
function buildCurrentRouteShareUrl() {
  const baseUrl = window.location.href.split('?')[0].split('#')[0];
  if (!activeWaypoints || activeWaypoints.length === 0) return baseUrl;

  const params = new URLSearchParams();
  params.set('o', `${originPoint.lat},${originPoint.lng},${originPoint.name}`);

  const encodedSpots = activeWaypoints.map(wp => {
    const matched = NEARBY_SPOTS.find(s => s.name === wp.name);
    if (matched) return matched.id;
    return `${wp.name}|${wp.lat}|${wp.lng}`;
  });
  params.set('s', encodedSpots.join(','));

  return `${baseUrl}?${params.toString()}#loop-planner`;
}

function updateShareLinkPreview() {
  const input = document.getElementById('routeShareLinkInput');
  if (!input) return;
  input.value = activeWaypoints.length > 0
    ? buildCurrentRouteShareUrl()
    : '경유지를 1곳 이상 추가하면 공유 링크가 생성됩니다.';
}

async function copyCurrentRouteLink() {
  if (!activeWaypoints || activeWaypoints.length === 0) {
    showToast('복사할 경유지를 먼저 1곳 이상 추가해 주세요!');
    return;
  }

  const shareUrl = buildCurrentRouteShareUrl();
  const input = document.getElementById('routeShareLinkInput');
  if (input) input.value = shareUrl;

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(shareUrl);
    } else if (input) {
      input.focus();
      input.select();
      document.execCommand('copy');
    }
    showToast('🔗 경로 링크가 복사되었습니다! 카톡 나와의 채팅에 붙여넣어 저장해 두세요.');
  } catch {
    if (input) {
      input.focus();
      input.select();
    }
    showToast('링크가 선택되었습니다. Ctrl+C (또는 Cmd+C)로 복사해 주세요!');
  }
}

function applyRouteFromQueryString(queryStr, shouldScroll = false) {
  if (!queryStr) return false;
  const cleanQuery = queryStr.includes('?') ? queryStr.split('?')[1].split('#')[0] : queryStr.split('#')[0];
  const params = new URLSearchParams(cleanQuery);
  const sParam = params.get('s');
  if (!sParam) return false;

  const oParam = params.get('o');
  if (oParam) {
    const parts = oParam.split(',');
    if (parts.length >= 3) {
      const lat = parseFloat(parts[0]);
      const lng = parseFloat(parts[1]);
      const name = parts.slice(2).join(',');
      if (!Number.isNaN(lat) && !Number.isNaN(lng) && name) {
        originPoint = { lat, lng, name };
      }
    }
  }

  const restoredWaypoints = [];
  sParam.split(',').forEach(token => {
    const t = token.trim();
    if (!t) return;
    const preset = NEARBY_SPOTS.find(sp => sp.id === t);
    if (preset) {
      restoredWaypoints.push({
        name: preset.name,
        lat: preset.lat,
        lng: preset.lng,
        desc: preset.desc
      });
    } else if (t.includes('|')) {
      const [name, latStr, lngStr] = t.split('|');
      const lat = parseFloat(latStr);
      const lng = parseFloat(lngStr);
      if (name && !Number.isNaN(lat) && !Number.isNaN(lng)) {
        restoredWaypoints.push({ name, lat, lng, desc: '공유 링크로 불러온 경유지' });
      }
    }
  });

  if (restoredWaypoints.length === 0) return false;

  isBlankCustomMode = true;
  activeWaypoints = restoredWaypoints;
  isRouteModified = true;
  refreshAllViews();

  if (shouldScroll) {
    setTimeout(() => {
      document.getElementById('loop-planner').scrollIntoView({ behavior: 'smooth' });
    }, 150);
  }
  showToast(`🔗 저장된 링크에서 경유지 ${restoredWaypoints.length}곳의 경로를 불러왔습니다!`);
  return true;
}

function loadRouteFromPastedInput() {
  const input = document.getElementById('pasteRouteLinkInput');
  const raw = (input?.value || '').trim();
  if (!raw) {
    showToast('복사해 둔 경로 링크를 먼저 붙여넣어 주세요!');
    return;
  }

  const loaded = applyRouteFromQueryString(raw, true);
  if (loaded) {
    input.value = '';
  } else {
    showToast('올바른 DriveWave 경로 링크가 아닙니다. 복사한 링크 전체를 붙여넣어 주세요.');
  }
}

// ============================================================================
// 15. 유틸리티
// ============================================================================
function getThemeGradient(theme) {
  if (theme === 'night') return 'linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #1d4ed8 100%)';
  if (theme === 'straight') return 'linear-gradient(135deg, #78350f 0%, #b45309 55%, #dc2626 100%)';
  return 'linear-gradient(135deg, #0369a1 0%, #0284c7 55%, #0ea5e9 100%)';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toastMsg');
  el.textContent = msg;
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, 2800);
}
