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
    likes: 0,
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
    likes: 0,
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
    likes: 0,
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
    likes: 0,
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
    likes: 0,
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
    likes: 0,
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
    likes: 0,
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
    likes: 0,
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
    likes: 0,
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
let activeNearbySpots = structuredClone(NEARBY_SPOTS);
let spotSearchRadiusM = 15000;
let dynamicLocalCourses = [];
let isLoadingLocalCourses = false;
let currentOsrmStats = null;
let osrmRequestSeq = 0;
let overpassRequestSeq = 0;
let kakaoServicesPromise = null;

function ensureKakaoServices() {
  if (typeof window.kakao === 'undefined' || !window.kakao.maps) {
    return Promise.resolve(null);
  }
  if (!kakaoServicesPromise) {
    kakaoServicesPromise = new Promise((resolve) => {
      try {
        window.kakao.maps.load(() => {
          if (window.kakao.maps.services) {
            resolve({
              places: new window.kakao.maps.services.Places(),
              geocoder: new window.kakao.maps.services.Geocoder()
            });
          } else {
            resolve(null);
          }
        });
      } catch {
        resolve(null);
      }
    });
  }
  return kakaoServicesPromise;
}

function kakaoKeywordSearch(places, keyword, options = {}) {
  return new Promise((resolve) => {
    places.keywordSearch(
      keyword,
      (data, status) => {
        if (status === window.kakao.maps.services.Status.OK && Array.isArray(data)) {
          resolve(data);
        } else {
          resolve([]);
        }
      },
      options
    );
  });
}

function kakaoCategorySearch(places, code, options = {}) {
  return new Promise((resolve) => {
    places.categorySearch(
      code,
      (data, status) => {
        if (status === window.kakao.maps.services.Status.OK && Array.isArray(data)) {
          resolve(data);
        } else {
          resolve([]);
        }
      },
      options
    );
  });
}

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
// 6. 초기화 (테마/눈 효과 + Flask/SQLite 서버 연동 + 첫 접속 시 자동 위치 요청)
// ============================================================================
window.addEventListener('DOMContentLoaded', async () => {
  initHolidayThemeAndSnow();
  initLeafletMap();
  fetchWeatherForOrigin();
  fetchNearbySpotsForOrigin();
  await syncFromServerApi();

  const loadedFromLink = applyRouteFromQueryString(window.location.search, true);
  if (!loadedFromLink) {
    selectCourseById(currentCourse.id, false);
    requestGPSLocation({ isAutoOnLoad: true });
  }
});

const THEME_STORAGE_KEY = 'drivewave_holiday_theme_v1';
const SNOW_STORAGE_KEY = 'drivewave_holiday_snow_v1';

function initHolidayThemeAndSnow() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'cream';
  applyHolidayTheme(savedTheme);

  const snowLayer = document.getElementById('snowLayer');
  if (snowLayer && snowLayer.childElementCount === 0) {
    // 시선을 방해하지 않는 은은한 눈송이 18개 생성
    for (let i = 0; i < 18; i++) {
      const dot = document.createElement('span');
      dot.className = 'snowflake';
      const size = (3 + Math.random() * 4).toFixed(1);
      dot.style.width = `${size}px`;
      dot.style.height = `${size}px`;
      dot.style.left = `${(Math.random() * 100).toFixed(1)}%`;
      dot.style.animationDuration = `${(9 + Math.random() * 11).toFixed(1)}s`;
      dot.style.animationDelay = `${(-Math.random() * 15).toFixed(1)}s`;
      snowLayer.appendChild(dot);
    }
  }

  const savedSnow = localStorage.getItem(SNOW_STORAGE_KEY);
  applySnowEffect(savedSnow !== 'off');
}

function applyHolidayTheme(theme) {
  const safe = theme === 'midnight' ? 'midnight' : 'cream';
  document.body.setAttribute('data-theme', safe);
  localStorage.setItem(THEME_STORAGE_KEY, safe);
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    btn.textContent = safe === 'cream' ? '미드나잇' : '스노우 크림';
  }
}

function toggleHolidayTheme() {
  const current = document.body.getAttribute('data-theme') || 'cream';
  const next = current === 'cream' ? 'midnight' : 'cream';
  applyHolidayTheme(next);
  showToast(next === 'cream' ? '스노우 크림 테마로 전환했습니다.' : '윈터 미드나잇(다크) 테마로 전환했습니다.');
}

function applySnowEffect(enabled) {
  const layer = document.getElementById('snowLayer');
  const btn = document.getElementById('snowToggleBtn');
  if (layer) layer.classList.toggle('off', !enabled);
  if (btn) {
    btn.classList.toggle('active', enabled);
    btn.textContent = enabled ? '눈 끄기' : '눈 켜기';
  }
  localStorage.setItem(SNOW_STORAGE_KEY, enabled ? 'on' : 'off');
}

function toggleSnowEffect() {
  const layer = document.getElementById('snowLayer');
  const currentlyOn = layer ? !layer.classList.contains('off') : true;
  applySnowEffect(!currentlyOn);
}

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
// 7. 실시간 위치 기반 날씨 (Open-Meteo 무료 API, 출발지/GPS 연동)
// ============================================================================
async function fetchWeatherForOrigin() {
  const regionPill = document.getElementById('weatherRegionPill');
  if (regionPill) regionPill.textContent = `📍 ${originPoint.name}`;

  const hour = new Date().getHours();
  const isNight = hour >= 19 || hour < 6;
  const isSunset = hour >= 16 && hour < 19;
  weatherContext = { isNight, isSunset, isBadWeather: false };

  if (isSunset) smartRecommendedCourseId = 'topmeori-loop';
  else if (isNight) smartRecommendedCourseId = 'mokpo-bridge-loop';
  else smartRecommendedCourseId = '1004-bridge-loop';

  try {
    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${originPoint.lat}&longitude=${originPoint.lng}` +
      '&current=temperature_2m,weather_code,wind_speed_10m&timezone=Asia%2FSeoul';
    const airUrl =
      `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${originPoint.lat}&longitude=${originPoint.lng}` +
      '&current=pm10,pm2_5&timezone=Asia%2FSeoul';

    const [weatherRes, airRes] = await Promise.all([
      fetch(weatherUrl),
      fetch(airUrl).catch(() => null)
    ]);

    if (!weatherRes.ok) throw new Error('Weather API error');
    const data = await weatherRes.json();

    const temp = Math.round(data.current.temperature_2m);
    const code = data.current.weather_code;
    const windMs = (data.current.wind_speed_10m / 3.6).toFixed(1);

    const parsed = interpretWeatherCode(code, isNight, parseFloat(windMs));
    weatherContext.isBadWeather = parsed.isBadWeather;
    updateWeatherUI(temp, windMs, parsed, isSunset, isNight);

    if (airRes && airRes.ok) {
      const airData = await airRes.json();
      updateAirQualityUI(airData?.current?.pm10, airData?.current?.pm2_5);
    } else {
      updateAirQualityUI(null, null);
    }
  } catch {
    const fallback = {
      icon: isNight ? '🌙' : '⛅',
      label: isNight ? '맑은 밤' : '구름 조금',
      statusText: '드라이브 양호',
      statusClass: 'status-good',
      isBadWeather: false
    };
    updateWeatherUI(15, '2.4', fallback, isSunset, isNight);
    updateAirQualityUI(null, null);
  }

  renderTop4Courses();
}

function getKoreanDustGrade(val, isPm25 = false) {
  if (val == null || Number.isNaN(Number(val))) {
    return { label: '확인불가', cls: '' };
  }
  const n = Math.round(Number(val));
  if (isPm25) {
    if (n <= 15) return { label: `좋음(${n})`, cls: 'dust-good' };
    if (n <= 35) return { label: `보통(${n})`, cls: 'dust-normal' };
    if (n <= 75) return { label: `나쁨(${n})`, cls: 'dust-bad' };
    return { label: `매우나쁨(${n})`, cls: 'dust-verybad' };
  }
  if (n <= 30) return { label: `좋음(${n})`, cls: 'dust-good' };
  if (n <= 80) return { label: `보통(${n})`, cls: 'dust-normal' };
  if (n <= 150) return { label: `나쁨(${n})`, cls: 'dust-bad' };
  return { label: `매우나쁨(${n})`, cls: 'dust-verybad' };
}

function updateAirQualityUI(pm10, pm25) {
  const el10 = document.getElementById('weatherPm10');
  const el25 = document.getElementById('weatherPm25');
  if (el10) {
    const g10 = getKoreanDustGrade(pm10, false);
    el10.textContent = `😷 미세먼지 ${g10.label}`;
    el10.className = `dust-pill ${g10.cls}`;
  }
  if (el25) {
    const g25 = getKoreanDustGrade(pm25, true);
    el25.textContent = `초미세 ${g25.label}`;
    el25.className = `dust-pill ${g25.cls}`;
  }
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
  const pickBtnEl = document.getElementById('timePickBtn');
  if (pickBtnEl) pickBtnEl.textContent = pickBtnText;
  const algoPillEl = document.getElementById('algoReasonPill');
  if (algoPillEl) algoPillEl.textContent = algoPill;
}

function applySmartRecommendation() {
  if (!isOriginNearMokpo() && dynamicLocalCourses.length > 0) {
    selectCourseById(dynamicLocalCourses[0].id, true);
    showToast(`✨ [${originPoint.name}] 현재 날씨·시간대에 맞는 주변 추천 코스를 선택했습니다!`);
    return;
  }
  selectCourseById(smartRecommendedCourseId, true);
  showToast(`✨ [${originPoint.name}] 현재 날씨·시간대에 가장 잘 맞는 코스를 선택했습니다!`);
}

// ============================================================================
// 8. [1단] 오늘의 추천 코스 TOP 4 (항상 최대 4개 고정!)
// ============================================================================
function setTopFilter(filterKey) {
  topFilter = filterKey;
  document.querySelectorAll('#filterChips .chip-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filterKey);
  });

  // 시간 필터와 탐색 반경 충돌 방지: 1시간 이상 코스는 반경 자동 확장
  if (ensureRadiusForFilter(filterKey)) {
    fetchNearbySpotsForOrigin(false);
    return;
  }

  renderTop4Courses();
}

function ensureRadiusForFilter(filterKey) {
  let neededM = 0;
  if (filterKey === 'min60' && spotSearchRadiusM < 15000) neededM = 15000;
  if (filterKey === 'min60plus' && spotSearchRadiusM < 20000) neededM = 20000;
  if (!neededM) return false;

  spotSearchRadiusM = neededM;
  const sel = document.getElementById('spotRadiusSelect');
  if (sel) sel.value = String(neededM);
  showToast(`🛣️ 선택한 주행 시간에 맞춰 스팟 탐색 반경을 ${neededM / 1000}km로 자동 확장했습니다!`);
  return true;
}

function onSpotRadiusChange() {
  const sel = document.getElementById('spotRadiusSelect');
  spotSearchRadiusM = parseInt(sel?.value || '15000', 10);
  fetchNearbySpotsForOrigin(false);
  showToast(`📍 주변 스팟 탐색 반경을 ${spotSearchRadiusM / 1000}km로 변경했습니다.`);
}

function isOriginNearMokpo() {
  return haversineKm(originPoint.lat, originPoint.lng, 34.9126, 126.4385) <= 35;
}

function getAllCoursesPool() {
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

  // 목포권 외 지역(서울·부산·광주 등)을 검색/GPS로 잡았을 때는 해당 지역 자동 생성 6선 + 반경 35km 내 유저 피드 사용!
  if (!isOriginNearMokpo()) {
    const nearbyFeed = feedAsCourses.filter(c => getRouteDistanceFromOrigin(c.waypoints) <= 35);
    return [...dynamicLocalCourses, ...nearbyFeed];
  }

  return [...dynamicLocalCourses, ...store.officialCourses, ...feedAsCourses];
}

function courseHasDT(c) {
  if (c.hasDT) return true;
  return (c.waypoints || []).some(w => /DT|드라이브\s*스루|맥드라이브/i.test(w.name || ''));
}

function scoreCourseForAlgorithm(c) {
  let score = (c.likes || 0) * 1.2;
  if (!c.isUserFeed) score += 10;
  if (weatherContext.isBadWeather && (c.theme === 'straight' || c.beginnerFriendly)) score += 25;
  if (weatherContext.isSunset && c.theme === 'sea') score += 22;
  if (weatherContext.isNight && c.theme === 'night') score += 22;
  if (!weatherContext.isNight && !weatherContext.isBadWeather && c.theme === 'sea') score += 12;
  return score;
}

function renderTop4Courses() {
  const grid = document.getElementById('topCourseGrid');
  const titleEl = document.getElementById('topSectionTitle');
  const nearMokpo = isOriginNearMokpo();
  const originShort = originPoint.name.split(' ')[0].replace(/\(.*\)/, '').trim() || '출발지';

  if (titleEl) {
    titleEl.textContent = nearMokpo
      ? '오늘의 추천 코스 6선'
      : `${originPoint.name} 주변 추천 코스 6선`;
  }

  if (isLoadingLocalCourses && !nearMokpo) {
    grid.innerHTML = `<div class="empty-courses-state">${escapeHtml(originPoint.name)} 주변 명소로 추천 드라이브 코스 6선을 조합하는 중입니다...</div>`;
    return;
  }

  let pool = getAllCoursesPool().filter(c => {
    if (topFilter === 'min30' && c.durationMin > 38) return false;
    if (topFilter === 'min60' && (c.durationMin <= 38 || c.durationMin > 70)) return false;
    if (topFilter === 'min60plus' && c.durationMin <= 70) return false;
    if (topFilter === 'dt' && !courseHasDT(c)) return false;
    if (topFilter === 'view' && c.theme !== 'night' && c.theme !== 'sea') return false;
    return true;
  });

  // 알고리즘 점수순 정렬 후 6개(3열 × 2줄) 노출!
  const top6 = pool.sort((a, b) => scoreCourseForAlgorithm(b) - scoreCourseForAlgorithm(a)).slice(0, 6);

  if (top6.length === 0) {
    grid.innerHTML = `<div class="empty-courses-state">해당 조건의 추천 코스가 없습니다. '전체'를 선택하거나 우측 상단 [🔄 새 조합 뽑기]를 눌러보세요.</div>`;
    return;
  }

  grid.innerHTML = top6.map((c, idx) => {
    const wpNames = c.waypoints.map(w => w.name.split(' ')[0]).join(' ➔ ');
    const isLiked = store.likedIds.includes(c.id);
    const isSelected = !isBlankCustomMode && currentCourse && currentCourse.id === c.id;

    return `
      <article class="course-card ${isSelected ? 'selected' : ''}" data-id="${c.id}" onclick="selectCourseById('${c.id}', true)">
        <div class="card-banner">
          <div class="card-top-badges">
            <span class="badge-theme">0${idx + 1} · ${escapeHtml(c.themeLabel.replace(/[^\uAC00-\uD7A3a-zA-Z0-9#·+\s]/g, '').trim())}</span>
            <span class="badge-loop">약 ${c.durationMin}분</span>
          </div>
          <div class="card-loop-graphic">
            ${escapeHtml(originShort)} → ${escapeHtml(wpNames)} → ${escapeHtml(originShort)}
          </div>
        </div>
        <div class="card-body">
          <h3>${escapeHtml(c.title)}</h3>
          <p>${escapeHtml(c.summary)}</p>
          <div class="card-tags-mini">
            ${(c.specs || []).slice(0, 3).map(s => `<span class="mini-tag">${escapeHtml(s.replace(/[^\uAC00-\uD7A3a-zA-Z0-9#·+\-()\s]/g, '').trim())}</span>`).join('')}
          </div>
          <div class="card-specs">
            <div class="card-spec-left">
              <span>약 ${c.durationMin}분</span>
              <span>·</span>
              <span>${c.distanceKm}km</span>
            </div>
            <div class="card-spec-right">
              ${c.isDynamic
        ? `<span style="font-size:11px;color:var(--h-accent);font-weight:700;">지도에서 보기 →</span>`
        : `<button type="button" class="card-like-pill ${isLiked ? 'liked' : ''}" onclick="event.stopPropagation(); toggleCourseLike('${c.id}')">♥ ${c.likes}</button>`
      }
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function rerollRecommendedCourses() {
  if (!activeNearbySpots || activeNearbySpots.length === 0) {
    showToast('주변 스팟을 불러오는 중입니다. 잠시 후 다시 눌러주세요!');
    return;
  }

  if (ensureRadiusForFilter(topFilter)) {
    fetchNearbySpotsForOrigin(true);
    return;
  }

  dynamicLocalCourses = buildDynamicCoursesForLocation(originPoint, activeNearbySpots, true, topFilter);
  if (isOriginNearMokpo()) {
    dynamicLocalCourses.forEach((c, i) => { c.likes = 85 - i * 2; });
  }
  renderTop4Courses();
  if (dynamicLocalCourses.length > 0) {
    selectCourseById(dynamicLocalCourses[0].id, false);
  }

  const filterNames = {
    all: '전체',
    min30: '30분 컷',
    min60: '1시간 내외',
    min60plus: '1시간+ 여유',
    dt: 'DT 포함',
    view: '전망·야경'
  };
  showToast(`🔄 [${filterNames[topFilter] || '전체'}] 조건으로 새로운 추천 코스 6선을 조합했습니다!`);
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
  currentOsrmStats = null;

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
  const spot = activeNearbySpots.find(s => s.id === spotId) || NEARBY_SPOTS.find(s => s.id === spotId);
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
  currentOsrmStats = null;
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
  if (!waypoints || waypoints.length === 0) return { distanceKm: 0, durationMin: 0, isRealRoad: false };
  if (currentOsrmStats) {
    return { ...currentOsrmStats, isRealRoad: true };
  }
  if (!isRouteModified && !isBlankCustomMode && currentCourse) {
    return { distanceKm: currentCourse.distanceKm, durationMin: currentCourse.durationMin, isRealRoad: false };
  }

  const pts = [originPoint, ...waypoints, originPoint];
  let straightKm = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    straightKm += haversineKm(pts[i].lat, pts[i].lng, pts[i + 1].lat, pts[i + 1].lng);
  }
  const roadKm = Math.max(5, Math.round(straightKm * 1.35));
  const durationMin = Math.max(12, Math.round((roadKm / 46) * 60));
  return { distanceKm: roadKm, durationMin, isRealRoad: false };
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

  const originDisplay = document.getElementById('currentOriginDisplay');
  if (originDisplay) originDisplay.textContent = originPoint.name;
  renderRecentOrigins();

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

// ============================================================================
// 주변 명소 실시간 탐색 + 해당 지역 추천 코스 TOP 4 자동 생성 (Overpass API)
// ============================================================================
function buildDynamicCoursesForLocation(origin, spots, shuffle = false, targetFilter = 'all') {
  if (!spots || spots.length === 0) return [];
  const shortOrigin = origin.name.split(' ')[0].replace(/\(.*\)/, '').trim() || '내 위치';
  // 자동 추천에는 산·계곡 등을 제외하고 큰 도로/공원/수변/대교/DT 스팟만 우선 사용!
  const roadOnly = spots.filter(s => s.roadFriendly !== false);
  const baseSpots = roadOnly.length >= 2 ? roadOnly : spots;
  const workingSpots = shuffle ? [...baseSpots].sort(() => Math.random() - 0.5) : baseSpots;

  function pickLoopWaypoints(preferredList, fallbackList, count, minDistKm = 0.8, maxDistKm = 20) {
    const picked = [];
    const pref = shuffle ? [...preferredList].sort(() => Math.random() - 0.5) : preferredList;
    const fb = shuffle ? [...fallbackList].sort(() => Math.random() - 0.5) : fallbackList;
    const candidates = [...pref, ...fb].filter(s => s.distKm >= minDistKm && s.distKm <= maxDistKm);
    const pool = candidates.length > 0 ? candidates : workingSpots;

    for (const sp of pool) {
      if (picked.length >= count) break;
      if (picked.some(p => p.name === sp.name)) continue;
      if (picked.some(p => haversineKm(p.lat, p.lng, sp.lat, sp.lng) < 0.8)) continue;
      picked.push(sp);
    }
    if (picked.length === 0 && workingSpots.length > 0) picked.push(workingSpots[0]);

    picked.sort((a, b) => {
      const angA = Math.atan2(a.lat - origin.lat, a.lng - origin.lng);
      const angB = Math.atan2(b.lat - origin.lat, b.lng - origin.lng);
      return angA - angB;
    });
    return picked;
  }

  function makeCourseObj({ id, title, theme, themeLabel, summary, specs, wps, hasDT, likes }) {
    const pts = [origin, ...wps, origin];
    let straightKm = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      straightKm += haversineKm(pts[i].lat, pts[i].lng, pts[i + 1].lat, pts[i + 1].lng);
    }
    const distanceKm = Math.max(6, Math.round(straightKm * 1.35));
    const durationMin = Math.max(18, Math.round((distanceKm / 38) * 60));

    return {
      id,
      title,
      theme,
      themeLabel,
      durationMin,
      distanceKm,
      beginnerFriendly: true,
      lowSignals: true,
      hasDT: Boolean(hasDT),
      likes,
      gradient: getThemeGradient(theme),
      summary,
      specs,
      isDynamic: true,
      waypoints: wps.map(s => ({
        name: s.name,
        lat: s.lat,
        lng: s.lng,
        desc: `${s.desc} (원점에서 ${s.distKm}km)`
      }))
    };
  }

  const nearPool = workingSpots.filter(s => s.distKm >= 1.0 && s.distKm <= 7.5);
  const midPool = workingSpots.filter(s => s.distKm >= 4.0 && s.distKm <= 14.0);
  const farPool = workingSpots.filter(s => s.distKm >= 8.0 && s.distKm <= 22.0);
  const dtPool = workingSpots.filter(s => s.cat === 'rest');
  const seaSightPool = workingSpots.filter(s => s.cat === 'sea' || s.cat === 'sight');
  const nightPool = workingSpots.filter(s => s.cat === 'night' || s.cat === 'sight');

  // 특정 시간/조건 필터가 선택된 상태에서 [새 조합 뽑기]를 누른 경우 → 해당 조건에 맞춘 6개 코스 집중 생성!
  if (targetFilter && targetFilter !== 'all') {
    const tailored = [];
    for (let i = 0; i < 6; i++) {
      const rotatedSpots = [...workingSpots.slice(i * 2), ...workingSpots.slice(0, i * 2)];
      let wps = [];
      let theme = i % 2 === 0 ? 'sea' : 'night';
      let themeLabel = '#맞춤코스 ✨';
      let hasDT = false;
      let specs = ['📍 조건 맞춤 조합'];

      if (targetFilter === 'min30') {
        wps = pickLoopWaypoints(rotatedSpots.filter(s => s.distKm <= 7.0), nearPool, 2, 0.8, 7.5);
        themeLabel = '#30분컷 ⏱️';
        specs = ['⏱️ 30분 컷', '🔰 근거리 순환'];
      } else if (targetFilter === 'min60') {
        wps = pickLoopWaypoints(rotatedSpots.filter(s => s.distKm >= 4.0 && s.distKm <= 14.0), midPool, 3, 3.0, 15.0);
        themeLabel = '#1시간내외 🕒';
        specs = ['🕒 1시간 내외', '⛰️ 알찬 순환'];
      } else if (targetFilter === 'min60plus') {
        wps = pickLoopWaypoints(rotatedSpots.filter(s => s.distKm >= 7.5), farPool, 4, 5.0, 22.0);
        themeLabel = '#1시간+여유 🛣️';
        specs = ['🛣️ 1시간+ 여유', '🌄 광역 루프'];
      } else if (targetFilter === 'dt') {
        const dtPick = dtPool.length > 0 ? [dtPool[i % dtPool.length]] : [];
        wps = pickLoopWaypoints([...dtPick, ...rotatedSpots], workingSpots, 3, 0.5, 16.0);
        themeLabel = '#드라이브스루 🚗';
        hasDT = true;
        specs = ['🚗 DT 포함', '☕ 무정차 픽업'];
      } else if (targetFilter === 'view') {
        const vPool = rotatedSpots.filter(s => s.cat === 'sight' || s.cat === 'night' || s.cat === 'sea');
        wps = pickLoopWaypoints(vPool, seaSightPool, 3, 2.0, 18.0);
        theme = i % 2 === 0 ? 'night' : 'sea';
        themeLabel = '#전망·야경 ⛰️';
        specs = ['⛰️ 전망·야경', '🌙 뷰포인트'];
      }

      if (wps.length > 0) {
        const firstWpShort = wps[0].name.split(' ')[0];
        tailored.push(
          makeCourseObj({
            id: `dyn_${targetFilter}_${i}_${Date.now()}`,
            title: `${shortOrigin} ➔ ${firstWpShort} 순환 루프 ${i + 1}`,
            theme,
            themeLabel,
            summary: `${origin.name} 출발, ${wps.map(w => w.name).join(' · ')} 구간을 도는 맞춤 무정차 루프`,
            specs,
            wps,
            hasDT,
            likes: 50 - i
          })
        );
      }
    }
    return tailored;
  }

  const blueprints = [
    {
      id: 'dyn-30-quick',
      title: `${shortOrigin} 30분 컷 가벼운 한 바퀴`,
      theme: 'straight',
      themeLabel: '#30분컷 ⏱️',
      summary: `${origin.name} 인근 가까운 명소 2곳만 가볍게 돌고 복귀하는 부담 없는 순환 코스`,
      specs: ['⏱️ 30분 컷', '🔰 초보 추천', '📍 자동 조합'],
      wps: pickLoopWaypoints(nearPool, workingSpots, 2, 0.8, 8),
      hasDT: false,
      likes: 46
    },
    {
      id: 'dyn-dt-quick',
      title: `${shortOrigin} 드라이브스루(DT) 커피 + 뷰 루프`,
      theme: 'sea',
      themeLabel: '#드라이브스루 🚗',
      summary: `차에서 안 내리고 DT 픽업 후 근처 뷰포인트까지 깔끔하게 도는 무정차 코스`,
      specs: ['🚗 DT 포함', '⏱️ 30~50분', '📍 자동 조합'],
      wps: pickLoopWaypoints([...dtPool.slice(0, 1), ...nearPool], workingSpots, 2, 0.5, 11),
      hasDT: dtPool.length > 0,
      likes: 44
    },
    {
      id: 'dyn-60-scenic',
      title: `${shortOrigin} 1시간 내외 전망·명소 순환 루프`,
      theme: 'sea',
      themeLabel: '#전망·명소 ⛰️',
      summary: `${origin.name} 반경 내 탁 트인 전망·관광 스팟 3곳을 원형으로 이어 달리는 코스`,
      specs: ['🕒 1시간 내외', '⛰️ 전망·명소', '📍 자동 조합'],
      wps: pickLoopWaypoints(seaSightPool, midPool, 3, 2.5, 15),
      hasDT: false,
      likes: 42
    },
    {
      id: 'dyn-60-night',
      title: `${shortOrigin} 야경·수변 힐링 밤바리 루프`,
      theme: 'night',
      themeLabel: '#야경·밤바리 🌙',
      summary: `저녁·심야 시간대에 ${origin.name} 주변 교량·수변·야경 포인트를 여유롭게 순환하는 코스`,
      specs: ['🌙 야경·전망', '🕒 1시간 내외', '📍 자동 조합'],
      wps: pickLoopWaypoints(nightPool, midPool.slice().reverse(), 3, 2.0, 16),
      hasDT: false,
      likes: 40
    },
    {
      id: 'dyn-dt-mid',
      title: `${shortOrigin} DT 픽업 + 명소 2곳 여유 드라이브`,
      theme: 'straight',
      themeLabel: '#DT·여유 🚗',
      summary: `드라이브스루로 음료·간식을 챙겨 근처 명소 2곳을 천천히 둘러보는 무정차 루프`,
      specs: ['🚗 DT 포함', '🕒 1시간 내외', '📍 자동 조합'],
      wps: pickLoopWaypoints([...dtPool.slice(1, 2), ...dtPool.slice(0, 1), ...seaSightPool], midPool, 3, 1.5, 16),
      hasDT: dtPool.length > 0,
      likes: 38
    },
    {
      id: 'dyn-long-grand',
      title: `${shortOrigin} 1시간+ 광역 순환 풀코스`,
      theme: 'sea',
      themeLabel: '#광역·여유 🛣️',
      summary: `시간 여유 있을 때 ${origin.name} 외곽까지 크게 한 바퀴 돌며 기분 전환하는 장거리 루프`,
      specs: ['🛣️ 1시간+ 여유', '⛰️ 광역 명소', '📍 자동 조합'],
      wps: pickLoopWaypoints(farPool, seaSightPool.slice().reverse(), 4, 4.0, 25),
      hasDT: false,
      likes: 36
    }
  ];

  const courses = [];
  const usedSignatures = new Set();
  blueprints.forEach(bp => {
    if (!bp.wps.length) return;
    const sig = bp.wps.map(w => w.name).join('|');
    if (usedSignatures.has(sig) && courses.length >= 4) return;
    usedSignatures.add(sig);
    courses.push(makeCourseObj(bp));
  });

  return courses;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchBackupSpotsFromNominatim(origin) {
  // Overpass 지연 시 Nominatim viewbox(반경 ~12km)로 무정차 드라이브 스팟 즉시 백업 탐색
  const d = 0.12;
  const viewbox = `${(origin.lng - d).toFixed(4)},${(origin.lat + d).toFixed(4)},${(origin.lng + d).toFixed(4)},${(origin.lat - d).toFixed(4)}`;
  const queries = [
    { q: '드라이브스루', cat: 'rest', desc: '차에서 안 내리고 픽업 가능한 드라이브스루(DT)' },
    { q: '전망대', cat: 'sight', desc: '차로 지나며 풍경 감상하는 전망 포인트' },
    { q: '호수공원', cat: 'night', desc: '야경·수변 도로 드라이브 포인트' },
    { q: '대교', cat: 'night', desc: '탁 트인 교량 야경 드라이브 구간' }
  ];

  const results = await Promise.all(
    queries.map(async (item) => {
      try {
        const url =
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(item.q)}` +
          `&bounded=1&viewbox=${viewbox}&limit=4&accept-language=ko`;
        const res = await fetchWithTimeout(url, {}, 5000);
        if (!res.ok) return [];
        const data = await res.json();
        return (Array.isArray(data) ? data : []).map((el, i) => ({
          id: `nom_${item.cat}_${el.place_id || i}`,
          name: (el.name || el.display_name.split(',')[0] || item.q).trim(),
          cat: item.cat,
          lat: parseFloat(Number(el.lat).toFixed(5)),
          lng: parseFloat(Number(el.lon).toFixed(5)),
          desc: item.desc
        }));
      } catch {
        return [];
      }
    })
  );

  const seen = new Set();
  return results.flat().filter(s => {
    if (!s.name || seen.has(s.name)) return false;
    seen.add(s.name);
    return true;
  });
}

async function fetchNearbySpotsFromKakao(origin) {
  const kakaoSvc = await ensureKakaoServices();
  if (!kakaoSvc) return null;

  const center = new window.kakao.maps.LatLng(origin.lat, origin.lng);
  // 인기·정확도순(ACCURACY)으로 조회해 외진 시골길 대신 검증된 큰 명소 우선 확보
  const accOpts = {
    location: center,
    radius: spotSearchRadiusM,
    sort: window.kakao.maps.services.SortBy.ACCURACY
  };
  const distOpts = {
    location: center,
    radius: spotSearchRadiusM,
    sort: window.kakao.maps.services.SortBy.DISTANCE
  };

  // 병렬 조회: 공식 관광명소(AT4) + 드라이브 특화(호수공원·대교·드라이브) + 드라이브스루(DT)
  const [attractions, lakes, bridges, driveSpots, dtKeyword1, dtKeyword2] = await Promise.all([
    kakaoCategorySearch(kakaoSvc.places, 'AT4', { ...accOpts, size: 15 }),
    kakaoKeywordSearch(kakaoSvc.places, '호수공원', { ...accOpts, size: 8 }),
    kakaoKeywordSearch(kakaoSvc.places, '대교', { ...accOpts, size: 8 }),
    kakaoKeywordSearch(kakaoSvc.places, '드라이브', { ...accOpts, size: 8 }),
    kakaoKeywordSearch(kakaoSvc.places, '드라이브스루', { ...distOpts, size: 10 }),
    kakaoKeywordSearch(kakaoSvc.places, 'DT점', { ...distOpts, size: 10 })
  ]);

  // 시골길·등산로·좁은 골목·유적 비석 등 차로 들어가기 애매한 장소 자동 제외
  const RURAL_EXCLUDE_RE =
    /등산로|산책로|둘레길|탐방로|고인돌|비석|비각|서원|향교|고택|사찰|암자|유허비|선정비|공덕비|기념비|효자|열녀|왕릉|분묘|묘역|약수터|동굴|봉수대|마을회관|경로당|체험마을|어린이공원|놀이터|배수지/;

  const seen = new Set();
  const list = [];

  // 산·계곡·폭포·휴양림 등은 아래 스팟 목록에는 표시하되, 상단 자동 추천에서는 제외 (roadFriendly: false)
  const MOUNTAIN_VALLEY_RE = /계곡|폭포|봉$|고개|캠핑장|야영장|휴양림|수목원|산$|산\s/;
  const DRIVE_ALLOW_RE = /공원|호수|대교|광장|해변|해수욕장|해안|타워|전망|DT|드라이브/;

  function pushItem(item, forcedCat, forcedDesc) {
    const name = (item.place_name || '').trim();
    const lat = parseFloat(item.y);
    const lng = parseFloat(item.x);
    if (!name || Number.isNaN(lat) || Number.isNaN(lng) || seen.has(name)) return;
    if (forcedCat !== 'rest' && RURAL_EXCLUDE_RE.test(name + ' ' + (item.category_name || ''))) return;

    let cat = forcedCat;
    let desc = forcedDesc;
    const catDetail = item.category_name || '';

    if (!cat) {
      if (/해수욕장|해변|바다|항구|해안|섬|강변/.test(name + ' ' + catDetail)) {
        cat = 'sea';
        desc = '바다·수변 드라이브 뷰포인트';
      } else if (/대교|교량|호수|공원|광장|야경|타워/.test(name + ' ' + catDetail)) {
        cat = 'night';
        desc = '야경·수변·교량 드라이브 명소';
      } else {
        cat = 'sight';
        desc = (catDetail.split('>').pop() || '추천 관광명소').trim();
      }
    }

    const isMountainOrValley =
      forcedCat !== 'rest' &&
      !DRIVE_ALLOW_RE.test(name) &&
      MOUNTAIN_VALLEY_RE.test(name + ' ' + catDetail);

    seen.add(name);
    list.push({
      id: `kakao_${item.id || list.length}`,
      name,
      cat,
      roadFriendly: !isMountainOrValley,
      lat: parseFloat(lat.toFixed(5)),
      lng: parseFloat(lng.toFixed(5)),
      desc: item.road_address_name ? `${desc} • ${item.road_address_name}` : desc
    });
  }

  // 1) 엄격한 DT 필터: 카페(CE7)/음식점(FD6) + 실제 DT/DT점/드라이브스루/맥드라이브
  [...dtKeyword1, ...dtKeyword2].forEach(item => {
    const nm = item.place_name || '';
    const isFoodOrCafe = item.category_group_code === 'CE7' || item.category_group_code === 'FD6';
    const hasDtName = /DT점|(?<![A-Za-z])DT(?![A-Za-z])|드라이브\s*스루|맥드라이브/i.test(nm);
    if (isFoodOrCafe && hasDtName) {
      pushItem(item, 'rest', '🚗 차에서 안 내리고 픽업 (드라이브스루)');
    }
  });

  // 2) 대교 (실제 교통 교량/대교만 허용 — '대교 눈높이', '대교 부동산' 등 차단)
  bridges.forEach(item => {
    const nm = item.place_name || '';
    const catName = item.category_name || '';
    if (/대교$/.test(nm) && /교통|도로|교량|다리|관광/.test(catName)) {
      pushItem(item, 'night', '🌉 탁 트인 교량·야경 드라이브 구간');
    }
  });

  // 3) 호수공원 / 한강·수변 공원 (실제 공원/관광 카테고리만)
  lakes.forEach(item => {
    const catName = item.category_name || '';
    if (item.category_group_code === 'AT4' || /공원|호수|수변|관광|명소/.test(catName)) {
      pushItem(item, 'night', '🌊 수변·호수 도로 드라이브 명소');
    }
  });

  // 4) 드라이브 명소 (모텔·세차장·학원 제외, 실제 도로/관광/전망 계열만)
  driveSpots.forEach(item => {
    const catName = item.category_name || '';
    if (item.category_group_code === 'AT4' || /관광|명소|전망|해안|도로|공원/.test(catName)) {
      pushItem(item, 'sea', '🛣️ 검증된 드라이브 코스 명소');
    }
  });

  // 5) 공식 관광명소 AT4 (시골길·등산로 제외 필터 통과한 인기 명소만)
  attractions.forEach(item => pushItem(item, null, '추천 드라이브 명소'));

  return list;
}

async function fetchNearbySpotsForOrigin(autoSelectFirstCourse = false) {
  const reqId = ++overpassRequestSeq;
  const pill = document.getElementById('spotSourcePill');
  const sub = document.getElementById('spotSubText');
  if (pill) pill.textContent = '실시간 탐색 중...';

  const isNearMokpo = isOriginNearMokpo();

  if (isNearMokpo) {
    dynamicLocalCourses = [];
    isLoadingLocalCourses = false;
    activeNearbySpots = enrichSpotsWithDistance(NEARBY_SPOTS);
    renderNearbySpots();
    renderTop4Courses();
    if (autoSelectFirstCourse && currentCourse?.isDynamic) {
      selectCourseById(store.officialCourses[0].id, false);
    }
  } else {
    isLoadingLocalCourses = true;
    renderTop4Courses();
  }

  const seenNames = new Set();
  const dynamicList = [];
  let sourceLabel = '';

  if (isNearMokpo) {
    NEARBY_SPOTS.forEach(s => {
      seenNames.add(s.name);
      dynamicList.push({ ...s });
    });
  }

  // 1순위: 카카오 Places API (국내 DT + 관광명소 + 전망대 정확도 1위, 0.3초 응답!)
  const kakaoSpots = await fetchNearbySpotsFromKakao(originPoint);
  if (reqId !== overpassRequestSeq) return;

  if (kakaoSpots && kakaoSpots.length > 0) {
    kakaoSpots.forEach(s => {
      if (!seenNames.has(s.name)) {
        seenNames.add(s.name);
        dynamicList.push(s);
      }
    });
    const dtCount = dynamicList.filter(s => s.cat === 'rest').length;
    sourceLabel = `카카오 실시간 ${Math.min(dynamicList.length, 32)}곳 (DT ${dtCount}곳)`;
  } else {
    // 2순위 폴백: 카카오 SDK 미로드 시 Overpass + Nominatim 백업
    const query = `
      [out:json][timeout:6];
      (
        node(around:10000,${originPoint.lat},${originPoint.lng})["drive_through"="yes"]["name"];
        node(around:10000,${originPoint.lat},${originPoint.lng})["name"~"DT|드라이브스루|드라이브 스루",i];
        node(around:10000,${originPoint.lat},${originPoint.lng})["tourism"~"viewpoint|attraction"]["name"];
        node(around:14000,${originPoint.lat},${originPoint.lng})["natural"~"beach|peak"]["name"];
        node(around:10000,${originPoint.lat},${originPoint.lng})["man_made"="bridge"]["name"];
      );
      out 45;
    `;
    const endpoints = [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter'
    ];
    let elements = null;
    for (const endpoint of endpoints) {
      try {
        const res = await fetchWithTimeout(
          endpoint,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
            body: 'data=' + encodeURIComponent(query)
          },
          6000
        );
        if (!res.ok) continue;
        const data = await res.json();
        if (data && Array.isArray(data.elements)) {
          elements = data.elements;
          break;
        }
      } catch { /* next mirror */ }
    }
    if (reqId !== overpassRequestSeq) return;

    if (elements && elements.length > 0) {
      elements.forEach((el, idx) => {
        const tags = el.tags || {};
        const name = (tags['name:ko'] || tags.name || '').trim();
        const lat = el.lat ?? el.center?.lat;
        const lng = el.lon ?? el.center?.lon;
        if (!name || lat == null || lng == null || seenNames.has(name)) return;
        const isDT = tags.drive_through === 'yes' || /DT|드라이브\s*스루/i.test(name);
        let cat = 'sight';
        let desc = '차창 밖 풍경·주요 드라이브 명소';
        if (isDT) { cat = 'rest'; desc = '🚗 드라이브스루(DT)'; }
        else if (tags.natural === 'beach' || tags.natural === 'peak') { cat = 'sea'; desc = '바다·자연 뷰포인트'; }
        else if (tags.man_made === 'bridge') { cat = 'night'; desc = '교량·야경 드라이브 구간'; }
        seenNames.add(name);
        dynamicList.push({ id: `osm_${el.id || idx}`, name, cat, lat: parseFloat(Number(lat).toFixed(5)), lng: parseFloat(Number(lng).toFixed(5)), desc });
      });
    }

    if (!isNearMokpo && dynamicList.length < 3) {
      const backupSpots = await fetchBackupSpotsFromNominatim(originPoint);
      if (reqId !== overpassRequestSeq) return;
      backupSpots.forEach(s => {
        if (!seenNames.has(s.name)) {
          seenNames.add(s.name);
          dynamicList.push(s);
        }
      });
    }
    sourceLabel = `OSM 실시간 ${Math.min(dynamicList.length, 32)}곳`;
  }

  isLoadingLocalCourses = false;

  if (dynamicList.length === 0) {
    activeNearbySpots = [];
    dynamicLocalCourses = [];
    if (pill) pill.textContent = '주변 스팟 없음';
    if (sub) sub.textContent = '이 지역 반경 내 드라이브스루·전망대 데이터를 찾지 못했습니다.';
    renderTop4Courses();
    renderNearbySpots();
    renderLeafletRoute();
    return;
  }

  activeNearbySpots = enrichSpotsWithDistance(dynamicList).slice(0, 32);
  if (pill) pill.textContent = sourceLabel;
  if (sub) sub.textContent = `[${originPoint.name}] 반경 ${spotSearchRadiusM / 1000}km 내 드라이브스루(DT)·관광명소·전망대를 거리순으로 불러왔습니다.`;

  if (!isNearMokpo) {
    dynamicLocalCourses = buildDynamicCoursesForLocation(originPoint, activeNearbySpots, false, topFilter);
    if (autoSelectFirstCourse && dynamicLocalCourses.length > 0) {
      selectCourseById(dynamicLocalCourses[0].id, false);
      showToast(`✨ [${originPoint.name}] 주변 무정차 드라이브 코스 TOP ${dynamicLocalCourses.length}을 생성했습니다!`);
      return;
    }
  } else {
    dynamicLocalCourses = [];
  }

  renderTop4Courses();
  renderNearbySpots();
  renderLeafletRoute();
}

function enrichSpotsWithDistance(spots) {
  return spots
    .map(s => ({
      ...s,
      distKm: parseFloat(haversineKm(originPoint.lat, originPoint.lng, s.lat, s.lng).toFixed(1))
    }))
    .sort((a, b) => a.distKm - b.distKm);
}

// 현재 위치 주변 명소를 선택한 목표 주행 시간에 맞춰 원형(방위각 순) 자동 순환 루프 생성!
async function generateAutoLoopAroundOrigin() {
  const durationVal = document.getElementById('autoLoopDurationSelect')?.value || 'any';

  // 목표 주행 시간에 비해 현재 탐색 반경이 너무 좁으면 자동으로 반경 확장 후 재조회
  let minRequiredRadius = 0;
  if (durationVal === '60' && spotSearchRadiusM < 15000) minRequiredRadius = 15000;
  if ((durationVal === '90' || durationVal === '120') && spotSearchRadiusM < 20000) minRequiredRadius = 20000;

  if (minRequiredRadius > 0) {
    spotSearchRadiusM = minRequiredRadius;
    const radSel = document.getElementById('spotRadiusSelect');
    if (radSel) radSel.value = String(minRequiredRadius);
    showToast(`🛣️ 목표 시간(${durationVal}분)에 맞춰 탐색 반경을 ${minRequiredRadius / 1000}km로 자동 확장합니다!`);
    await fetchNearbySpotsForOrigin(false);
  }

  if (!activeNearbySpots || activeNearbySpots.length === 0) {
    showToast('주변 명소를 아직 불러오는 중입니다. 잠시 후 다시 눌러주세요!');
    return;
  }

  const presets = {
    any: { count: 3, minKm: 1.5, maxKm: spotSearchRadiusM / 1000, minGap: 1.2, label: '자유 시간' },
    '30': { count: 2, minKm: 1.0, maxKm: 7.0, minGap: 1.0, label: '약 30분' },
    '60': { count: 3, minKm: 3.0, maxKm: 13.5, minGap: 1.8, label: '약 1시간' },
    '90': { count: 4, minKm: 5.0, maxKm: 18.0, minGap: 2.2, label: '약 1시간 30분' },
    '120': { count: 5, minKm: 6.0, maxKm: 20.5, minGap: 2.5, label: '약 2시간' }
  };
  const cfg = presets[durationVal] || presets.any;

  const roadCandidates = activeNearbySpots.filter(s => s.roadFriendly !== false);
  const autoBase = roadCandidates.length >= 2 ? roadCandidates : activeNearbySpots;
  const bandSpots = autoBase.filter(s => s.distKm >= cfg.minKm && s.distKm <= cfg.maxKm);
  const pool = bandSpots.length >= cfg.count ? bandSpots : autoBase;

  const picked = [];
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  for (const spot of shuffled) {
    if (picked.length >= cfg.count) break;
    const tooClose = picked.some(p => haversineKm(p.lat, p.lng, spot.lat, spot.lng) < cfg.minGap);
    if (!tooClose) picked.push(spot);
  }
  // 간격 조건 때문에 덜 채워졌으면 남은 풀에서 보충
  if (picked.length < Math.min(cfg.count, pool.length)) {
    for (const spot of shuffled) {
      if (picked.length >= cfg.count) break;
      if (!picked.some(p => p.name === spot.name)) picked.push(spot);
    }
  }
  if (picked.length === 0) picked.push(activeNearbySpots[0]);

  // 출발 원점 기준 방위각(angle) 순 정렬 → 꼬이지 않는 깔끔한 순환 루프!
  picked.sort((a, b) => {
    const angA = Math.atan2(a.lat - originPoint.lat, a.lng - originPoint.lng);
    const angB = Math.atan2(b.lat - originPoint.lat, b.lng - originPoint.lng);
    return angA - angB;
  });

  isBlankCustomMode = true;
  activeWaypoints = picked.map(s => ({
    name: s.name,
    lat: s.lat,
    lng: s.lng,
    desc: `${s.desc} (원점에서 ${s.distKm}km)`
  }));
  isRouteModified = true;
  currentOsrmStats = null;
  refreshAllViews();
  showToast(`✨ [${originPoint.name}] 목표 ${cfg.label} • 경유지 ${picked.length}곳 순환 루프를 생성했습니다!`);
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
    ? activeNearbySpots
    : activeNearbySpots.filter(s => s.cat === currentSpotCategory);

  if (filtered.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:18px;font-size:12px;color:#64748b;">이 카테고리의 주변 명소가 없습니다. 다른 카테고리를 선택해 보세요.</div>`;
    return;
  }

  grid.innerHTML = filtered.map(spot => {
    const isAdded = activeWaypoints.some(w => w.name === spot.name);
    const distBadge = spot.distKm != null ? `<em class="spot-dist-tag">${spot.distKm}km</em>` : '';
    return `
      <div class="spot-item-card ${isAdded ? 'added' : ''}">
        <div class="spot-info">
          <strong>${escapeHtml(spot.name)} ${distBadge}</strong>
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

// 출발 원점 & 실제 GPS + 직접 위치 검색 (OpenStreetMap Nominatim, 무료/키 불필요)
function showLocationPermissionBanner(isDenied) {
  const banner = document.getElementById('locationPermissionBanner');
  const titleEl = document.getElementById('locationBannerTitle');
  const descEl = document.getElementById('locationBannerDesc');
  if (!banner) return;

  if (isDenied) {
    titleEl.textContent = '⚠️ 위치 권한이 거부되어 기본 위치(목포대학교 정문)로 표시 중입니다.';
    descEl.textContent =
      '브라우저 주소창 왼쪽 자물쇠/설정 아이콘에서 위치 권한을 [허용]으로 바꾼 뒤 다시 요청하거나, 아래에서 출발 위치를 직접 검색해 주세요.';
  } else {
    titleEl.textContent = '⚠️ 현재 위치(GPS)를 자동으로 확인할 수 없어 기본 위치로 표시 중입니다.';
    descEl.textContent =
      '위치 다시 요청 버튼을 누르거나, 원하는 출발 위치(예: 강남역, 해운대)를 직접 검색해서 이용해 주세요.';
  }
  banner.style.display = 'flex';
}

function hideLocationPermissionBanner() {
  const banner = document.getElementById('locationPermissionBanner');
  if (banner) banner.style.display = 'none';
}

function focusOriginSearch() {
  const input = document.getElementById('originSearchInput');
  if (!input) return;
  input.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => input.focus(), 300);
}

async function reverseGeocodeKoreanLabel(lat, lng) {
  // 1순위: 카카오 Geocoder (국내 정확한 시/군/구 + 동/읍/면)
  const kakaoSvc = await ensureKakaoServices();
  if (kakaoSvc) {
    const label = await new Promise((resolve) => {
      kakaoSvc.geocoder.coord2RegionCode(lng, lat, (result, status) => {
        if (status === window.kakao.maps.services.Status.OK && result.length > 0) {
          const r = result.find(x => x.region_type === 'H') || result[0];
          const text = [r.region_2depth_name, r.region_3depth_name].filter(Boolean).join(' ');
          resolve(text ? `${text} (내 위치)` : null);
        } else {
          resolve(null);
        }
      });
    });
    if (label) return label;
  }

  // 2순위 폴백: Nominatim
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14&accept-language=ko`;
    const res = await fetch(url);
    if (!res.ok) return '내 현재 위치 (GPS)';
    const data = await res.json();
    const a = data.address || {};
    const parts = [
      a.city || a.county || a.province || '',
      a.borough || a.suburb || a.town || a.village || a.neighbourhood || ''
    ].filter(Boolean);
    return parts.length > 0 ? `${parts.join(' ')} (내 위치)` : '내 현재 위치 (GPS)';
  } catch {
    return '내 현재 위치 (GPS)';
  }
}

function updateOriginFromPreset() {
  const val = document.getElementById('startPointSelect').value;
  const [lat, lng, name] = val.split(',');
  originPoint = { lat: parseFloat(lat), lng: parseFloat(lng), name };
  hideLocationPermissionBanner();
  currentOsrmStats = null;
  fetchWeatherForOrigin();
  fetchNearbySpotsForOrigin(true);
  refreshAllViews();
  showToast(`기준 위치가 [${name}]으로 변경되었습니다. 날씨·주변 명소·경로를 갱신합니다.`);
}

function useRealGPSLocation() {
  requestGPSLocation({ isAutoOnLoad: false });
}

function requestGPSLocation({ isAutoOnLoad = false } = {}) {
  if (!navigator.geolocation) {
    showLocationPermissionBanner(false);
    if (!isAutoOnLoad) showToast('이 브라우저에서는 위치 정보(GPS)를 지원하지 않습니다.');
    return;
  }

  const btn = document.getElementById('gpsBtn');
  if (btn && !isAutoOnLoad) {
    btn.textContent = '찾는 중...';
    btn.disabled = true;
  }

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = parseFloat(pos.coords.latitude.toFixed(5));
      const lng = parseFloat(pos.coords.longitude.toFixed(5));
      const label = await reverseGeocodeKoreanLabel(lat, lng);

      originPoint = { lat, lng, name: label };
      hideLocationPermissionBanner();
      if (btn) {
        btn.textContent = '🎯 내 위치';
        btn.disabled = false;
      }
      currentOsrmStats = null;
      fetchWeatherForOrigin();
      fetchNearbySpotsForOrigin(true);
      refreshAllViews();
      showToast(`📍 [${label}] 기준으로 날씨와 주변 코스를 불러옵니다!`);
    },
    (err) => {
      if (btn) {
        btn.textContent = '🎯 내 위치';
        btn.disabled = false;
      }
      const isDenied = err && err.code === 1;
      showLocationPermissionBanner(isDenied);
      if (!isAutoOnLoad) {
        showToast(
          isDenied
            ? '위치 권한이 차단되어 있습니다. 상단 입력창에서 출발 위치를 바로 검색해 주세요.'
            : '현재 위치를 가져오지 못했습니다. 상단 입력창에서 출발 위치를 검색해 주세요.'
        );
      }
    },
    { enableHighAccuracy: true, timeout: 7000 }
  );
}

let lastSearchedOrigins = [];

function searchBannerAddress() {
  searchAddressInto('bannerSearchInput', 'bannerSearchBtn', 'bannerSearchResults');
}

function searchOriginAddress() {
  searchAddressInto('originSearchInput', 'originSearchBtn', 'originSearchResults');
}

async function searchAddressInto(inputId, btnId, listId) {
  const input = document.getElementById(inputId);
  const btn = document.getElementById(btnId);
  const listEl = document.getElementById(listId);
  const query = (input?.value || '').trim();
  if (!query) {
    showToast('검색할 지역명이나 장소명을 입력해 주세요! (예: 강남역, 해운대)');
    return;
  }

  const origBtnText = btn.textContent;
  btn.textContent = '검색중';
  btn.disabled = true;
  listEl.style.display = 'block';
  listEl.innerHTML = `<li style="cursor:default;color:#94a3b8;">🔍 "${escapeHtml(query)}" 위치를 찾는 중...</li>`;

  try {
    // 1순위: 카카오 Places 키워드 검색 (국내 장소명·역명·학교명 초고속 정확 검색)
    const kakaoSvc = await ensureKakaoServices();
    if (kakaoSvc) {
      const kakaoItems = await kakaoKeywordSearch(kakaoSvc.places, query, { size: 5 });
      if (kakaoItems.length > 0) {
        lastSearchedOrigins = kakaoItems.map(it => ({
          name: it.place_name,
          fullAddress: it.road_address_name || it.address_name || it.place_name,
          lat: parseFloat(Number(it.y).toFixed(5)),
          lng: parseFloat(Number(it.x).toFixed(5))
        }));
        listEl.innerHTML = lastSearchedOrigins
          .map((item, idx) => `
            <li onclick="selectSearchedOrigin(${idx})">
              <strong>📍 ${escapeHtml(item.name)}</strong>
              <span>${escapeHtml(item.fullAddress)}</span>
            </li>
          `)
          .join('');
        return;
      }
    }

    // 2순위 폴백: Nominatim 검색
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=kr&limit=5&accept-language=ko`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('search failed');
    const items = await res.json();

    if (!Array.isArray(items) || items.length === 0) {
      listEl.innerHTML = `<li style="cursor:default;color:#94a3b8;">검색 결과가 없습니다. 시/구/동 또는 역 이름으로 다시 검색해 보세요.</li>`;
      return;
    }

    lastSearchedOrigins = items.map(it => {
      const shortName = (it.name || it.display_name.split(',')[0] || query).trim();
      return {
        name: shortName,
        fullAddress: it.display_name,
        lat: parseFloat(Number(it.lat).toFixed(5)),
        lng: parseFloat(Number(it.lon).toFixed(5))
      };
    });

    listEl.innerHTML = lastSearchedOrigins
      .map((item, idx) => `
        <li onclick="selectSearchedOrigin(${idx})">
          <strong>📍 ${escapeHtml(item.name)}</strong>
          <span>${escapeHtml(item.fullAddress)}</span>
        </li>
      `)
      .join('');
  } catch {
    listEl.innerHTML = `<li style="cursor:default;color:#fda4af;">위치 검색 서버 응답이 지연되었습니다. 잠시 후 다시 시도해 주세요.</li>`;
  } finally {
    btn.textContent = origBtnText;
    btn.disabled = false;
  }
}

const RECENT_ORIGINS_KEY = 'drivewave_recent_origins_v1';

function loadRecentOrigins() {
  try {
    const raw = localStorage.getItem(RECENT_ORIGINS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) return parsed;
  } catch { /* ignore */ }
  return [];
}

function saveRecentOrigin(point) {
  if (!point || !point.name) return;
  const list = loadRecentOrigins().filter(p => p.name !== point.name);
  list.unshift({ name: point.name, lat: point.lat, lng: point.lng });
  try {
    localStorage.setItem(RECENT_ORIGINS_KEY, JSON.stringify(list.slice(0, 5)));
  } catch { /* ignore */ }
  renderRecentOrigins();
}

function renderRecentOrigins() {
  const row = document.getElementById('recentOriginsRow');
  if (!row) return;
  const list = loadRecentOrigins();
  if (list.length === 0) {
    row.innerHTML = `<span class="recent-label">지역명·역명·학교명으로 어디든 검색해 보세요</span>`;
    return;
  }
  row.innerHTML =
    `<span class="recent-label">최근 검색:</span>` +
    list
      .map(
        (p, idx) =>
          `<span class="recent-chip">` +
          `<button type="button" class="recent-chip-select" onclick="applyRecentOrigin(${idx})">${escapeHtml(p.name)}</button>` +
          `<button type="button" class="recent-chip-del" onclick="removeRecentOrigin(${idx})" aria-label="삭제" title="삭제">×</button>` +
          `</span>`
      )
      .join('') +
    `<button type="button" class="btn-recent-clear" onclick="clearAllRecentOrigins()">전체 삭제</button>`;
}

function removeRecentOrigin(index) {
  const list = loadRecentOrigins();
  list.splice(index, 1);
  try {
    localStorage.setItem(RECENT_ORIGINS_KEY, JSON.stringify(list));
  } catch { /* ignore */ }
  renderRecentOrigins();
}

function clearAllRecentOrigins() {
  try {
    localStorage.removeItem(RECENT_ORIGINS_KEY);
  } catch { /* ignore */ }
  renderRecentOrigins();
  showToast('최근 검색 기록을 모두 삭제했습니다.');
}

function applyRecentOrigin(index) {
  const list = loadRecentOrigins();
  const chosen = list[index];
  if (!chosen) return;

  originPoint = { lat: chosen.lat, lng: chosen.lng, name: chosen.name };
  hideLocationPermissionBanner();
  currentOsrmStats = null;
  fetchWeatherForOrigin();
  fetchNearbySpotsForOrigin(true);
  refreshAllViews();
  showToast(`📍 [${chosen.name}] 기준으로 주변 코스와 날씨를 갱신합니다!`);
}

function selectSearchedOrigin(index) {
  const chosen = lastSearchedOrigins[index];
  if (!chosen) return;

  originPoint = {
    lat: chosen.lat,
    lng: chosen.lng,
    name: chosen.name
  };
  saveRecentOrigin(originPoint);

  const r1 = document.getElementById('originSearchResults');
  const r2 = document.getElementById('bannerSearchResults');
  if (r1) r1.style.display = 'none';
  if (r2) r2.style.display = 'none';
  hideLocationPermissionBanner();

  currentOsrmStats = null;
  fetchWeatherForOrigin();
  fetchNearbySpotsForOrigin(true);
  refreshAllViews();
  showToast(`📍 [${chosen.name}] 주변 날씨·명소·추천 코스 TOP 4를 불러오고 있습니다!`);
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

  activeNearbySpots.slice(0, 28).forEach(spot => {
    if (activeWaypoints.some(w => w.name === spot.name)) return;
    const spotIcon = L.divIcon({
      className: '',
      html: `<div class="custom-map-pin pin-spot" style="width:20px;height:20px;">+</div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });

    const distLabel = spot.distKm != null ? ` (${spot.distKm}km)` : '';
    L.marker([spot.lat, spot.lng], { icon: spotIcon })
      .bindPopup(
        `<strong>📍 ${escapeHtml(spot.name)}${distLabel}</strong><br/>` +
        `<span style="font-size:11px;color:#94a3b8;">${escapeHtml(spot.desc)}</span><br/>` +
        `<button type="button" class="popup-add-btn" onclick="addSpotToRoute('${spot.id}')">+ 현재 경로에 추가</button>`
      )
      .addTo(spotLayerGroup);
  });

  if (activeWaypoints.length > 0) {
    const fallbackLatLngs = [
      [originPoint.lat, originPoint.lng],
      ...activeWaypoints.map(w => [w.lat, w.lng]),
      [originPoint.lat, originPoint.lng]
    ];

    // 우선 직선 미리보기를 그리고, 바로 OSRM 실제 도로 경로로 교체
    const previewLine = L.polyline(fallbackLatLngs, {
      color: '#38bdf8',
      weight: 3,
      opacity: 0.55,
      dashArray: '6, 8',
      lineJoin: 'round'
    }).addTo(routeLayerGroup);

    fetchAndDrawOsrmRoadRoute(fallbackLatLngs, previewLine);
  } else {
    currentOsrmStats = null;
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

    const kakaoUrl = buildKakaoCarUrl(originPoint, wp);
    L.marker([wp.lat, wp.lng], { icon: wpIcon })
      .bindPopup(
        `<strong>[경유 ${idx + 1}] ${escapeHtml(wp.name)}</strong><br/>` +
        `<span style="font-size:11px;color:#94a3b8;">${escapeHtml(wp.desc || '')}</span><br/>` +
        `<a href="${kakaoUrl}" target="_blank" style="color:#38bdf8;font-weight:700;font-size:11px;">카카오맵 자동차 길찾기 ↗</a>`
      )
      .addTo(routeLayerGroup);
  });

  fitMapToCurrentRoute();
}

// OSRM 실제 자동차 도로 경로선 + 실제 주행 거리/소요시간 계산 (무료, 키 불필요)
async function fetchAndDrawOsrmRoadRoute(latlngs, previewLine) {
  const reqId = ++osrmRequestSeq;
  const coordStr = latlngs.map(([lat, lng]) => `${lng},${lat}`).join(';');
  const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;

  try {
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    if (reqId !== osrmRequestSeq || !data.routes || !data.routes[0]) return;

    const route = data.routes[0];
    const roadCoords = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);

    if (routeLayerGroup && previewLine) {
      routeLayerGroup.removeLayer(previewLine);
    }
    if (routeLayerGroup) {
      L.polyline(roadCoords, { color: '#0284c7', weight: 8, opacity: 0.35, lineJoin: 'round' }).addTo(routeLayerGroup);
      L.polyline(roadCoords, { color: '#38bdf8', weight: 4, opacity: 0.95, lineJoin: 'round' }).addTo(routeLayerGroup);
    }

    currentOsrmStats = {
      distanceKm: Math.max(1, Math.round(route.distance / 1000)),
      durationMin: Math.max(5, Math.round(route.duration / 60))
    };

    const metaEl = document.getElementById('currentCourseMeta');
    if (metaEl && activeWaypoints.length > 0) {
      metaEl.textContent = `실제 도로 ${currentOsrmStats.durationMin}분 • ${currentOsrmStats.distanceKm}km`;
    }
  } catch {
    // OSRM 일시 오류 시 직선 미리보기 + 추정치 유지
  }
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
