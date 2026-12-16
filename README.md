# DriveWave LOOP — 내 위치 출발, 안 내리고 한 바퀴

> **전국 어디서나 내 위치(GPS) 또는 검색한 출발지 기준으로, 유료 고속도로와 좁은 골목을 피한 무정차 순환 드라이브 코스를 자동 생성하고 실제 내비게이션 앱으로 바로 실행하는 웹 서비스**

- **Live Demo**: http://drivewave.kro.kr (`https://mokpostudent.pythonanywhere.com`)
- **Admin Console**: `/admin` (`X-Admin-Key` 인증 기반 게시글·댓글 공개/비공개 관리)

---

## 1. 추진 배경 및 해결 목표

### 추진 배경 (문제 상황)
- **수도권·인기 지역 편중**: 기존 드라이브 코스 정보는 서울·강원·제주 등 일부 유명 지역에만 집중되어 있어, 그 외 지역에서는 내 주변에서 가볍게 달릴 만한 코스를 찾기 어렵습니다.
- **순환 코스 설계의 번거로움**: 기존 지도 앱은 특정 목적지 1곳 검색 중심이어서, 출발지로 복귀하는 순환 드라이브 코스를 짜려면 사용자가 경유지를 하나씩 찾아 직접 입력해야 합니다.
- **실제 주행 품질 고려 부족**: 단순 관광지 검색만으로는 실내 시설·관광농원·좁은 골목·유료 고속도로가 섞이기 쉬워 쾌적한 드라이브 목적에 맞지 않습니다.

### 해결 목표
- **전국 어디서나 내 위치 기반 코스 자동 생성**: GPS 또는 직접 검색한 출발지 기준으로 주변 명소·드라이브스루(DT)를 조합해 순환 드라이브 코스 6선을 즉시 생성합니다.
- **실제 내비게이션 앱 원클릭 연동**: 웹사이트에서 확인한 출발지·경유지·원점 복귀 경로를 **카카오내비(무료도로 고정) · 카카오맵 · 네이버지도**로 그대로 넘겨 바로 길안내를 실행합니다.
- **고속도로·톨비 제외 및 실시간 정확도 확보**: 카카오모빌리티 실시간 교통 길찾기와 `avoid: [toll, motorway, ferries]`를 적용해 **통행료 0원 무료도로** 중심으로 탐색하고, 사이트 예상 시간·경로와 실제 내비의 오차를 최소화합니다.
- **주행 편의성 및 경량 커뮤니티 제공**: 주행 중 필요할 때 공영주차장(`P`)과 공중화장실(`WC`)을 지도에서 바로 확인할 수 있으며, 로그인 없이 링크 복사 및 4자리 PIN 기반 피드로 안전하게 코스를 공유·관리합니다.

---

## 2. 핵심 기능

### 1) 4단계 드라이브 적합도 추천 코스 6선 & 자동 루프 생성
- **실시간 기상·대기질 반영**: Open-Meteo API로 기온·풍속·날씨 및 미세먼지(PM10/PM2.5) 등급을 실시간 표시합니다.
- **노이즈 차단 & 도로명 등급 점수화**: `농업회사법인`, `관광농원`, `목장`, `박물관`, `전시관` 등 실내·사유지를 원천 차단하고, 카카오 도로명 주소(`~대로` +12 / `~로` +6 / `~안길·길` -14 / 지번 전용 -22)를 분석해 `driveScore(0~100)`를 산정합니다.
- **방위각 분산 원형 루프**: 고득점 스팟을 우선 선택하되, 한 방향에 쏠리지 않도록 최소 각도 간격을 확보해 자연스러운 원형 루프를 생성합니다.
- **맞춤 탐색**: 목표 주행 시간(`30분`~`2시간`), 탐색 반경(`5km`~`20km`), 목적 필터(`DT 포함`, `전망·야경`) 및 `새 조합 뽑기`를 지원합니다.

### 2) 카카오모빌리티 실시간 무료도로 길찾기 & OSRM 자동 폴백
- **무료도로 우선 탐색**: 기본 `avoid: ["toll", "motorway", "ferries"]` 옵션으로 톨비 없는 국도·강변·해안도로를 우선 안내하며, 토글 한 번으로 고속도로 포함 경로와 비교할 수 있습니다.
- **실시간 교통 시각화 & 카드 동기화**: 구간별 실시간 소통 상태(원활·서행·지체·정체) 색상으로 도로선을 렌더링하고, 실제 통행료(`통행료 0원`)와 주행 쾌적도 등급(`A/B/C`)을 표시합니다. 상단 추천 6선 카드의 소요시간·거리·통행료도 실시간 수치로 동기화됩니다.
- **자동 교정(Auto-Repair) & 폴백**: 차량 진입이 불가능한 경유지(`result_code: 101` 또는 도로 이격 > 160m) 감지 시 다음 고득점 스팟으로 1회 자동 교체하며, 카카오 API 오류·한도 초과 시 **OSRM 무료도로(`exclude=motorway,toll`)**로 자동 폴백합니다.

### 3) 도로 스냅 내비게이션 연동 & 온디맨드 편의 레이어
- **도로 위 스냅 좌표 전달**: 공원 한가운데 좌표 대신 실제 차량 도로 위 스냅 좌표를 내비게이션에 전달해 골목·산책로 진입을 방지합니다.
- **3대 내비 지원**: 모바일 **카카오내비 앱 무료도로 고정 실행(`Kakao.Navi.start`, `rpOption: 2`)**, 카카오맵 다중 경유지(`/link/by/car/...`), 네이버지도(모바일 `nmap://` / PC EPSG:3857)를 지원합니다.
- **공영주차장(`P`) & 공중화장실(`WC`)**: 지도 상단 퀵 토글 및 하단 탭을 통해 출발지·경유지 주변의 공영·무료 주차장(`PK6`, 아파트·민영 제외)과 공중·개방 화장실을 자동 추천과 분리해 조회하고 경유지에 추가할 수 있습니다.

### 4) 로그인 없는 경로 저장 · 주변 피드 & 관리자 콘솔
- **URL 쿼리 경로 저장**: 현재 짠 경로를 링크로 복사해 저장하고, 붙여넣기로 즉시 복원할 수 있습니다.
- **주변 드라이브 피드**: 반경 필터(`10/20/35km`), 좋아요, 댓글, **SHA-256 + 솔트 해싱 4자리 PIN** 본인 삭제 기능을 제공합니다.
- **관리자 콘솔(`/admin`)**: `X-Admin-Key` 인증 후 공개/비공개 필터, 게시글·댓글 비공개(`is_hidden`) 전환 및 복구, 영구 삭제를 지원합니다.
- **모바일 최적화 & 듀얼 테마**: Snow Cream(라이트) / Winter Midnight(다크) 라이브 전환 및 모바일 가로 스와이프 캐러셀·운전자 중심 재배치를 지원합니다.

---

## 3. 시스템 아키텍처 & 시퀀스 다이어그램

### 메인 드라이브 탐색 · 실시간 무료도로 길찾기 흐름
```mermaid
sequenceDiagram
    autonumber
    actor U as 사용자
    participant W as DriveWave 웹 (app.js / Leaflet)
    participant P as 외부 정보 API (Open-Meteo · Kakao Places)
    participant R as 실시간 길찾기 (Cloudflare → 카카오모빌리티 / OSRM)
    participant N as 내비 앱 (카카오내비 · 카카오맵 · 네이버지도)

    U->>W: 사이트 접속 및 출발 위치 설정 (GPS 허용 또는 직접 검색)
    W->>P: 실시간 날씨·미세먼지 + 주변 스팟 8종 병렬 조회
    P-->>W: 기상 정보 + 도로명 주소 포함 장소 목록
    Note over W: 농원·법인·실내 차단 → 도로명 점수화 → 방위각 분산 6선 조합
    W-->>U: 추천 코스 6선 표시

    U->>W: 코스 클릭 (또는 자동 루프 생성 / 무료도로 토글)
    W->>R: 다중 경유지 실시간 경로 요청 (avoid: toll, motorway, ferries)
    alt 카카오 실시간 응답 성공
        R-->>W: 실시간 도로선 · 소요시간 · 통행료(0원) · 소통상태
        W-->>U: 교통색상 도로선 · 주행 쾌적도(A/B/C) · 카드 시간 동기화
    else 진입 불가 경유지 감지
        Note over W: 문제 경유지를 다음 고득점 스팟으로 1회 자동 교체 후 재탐색
    else 프록시/카카오 일시 오류 또는 한도 초과
        R-->>W: OSRM 무료도로(exclude=motorway,toll) 자동 폴백
    end

    opt 사용자가 [P 주차장] 또는 [WC 화장실] 클릭
        U->>W: 지도 토글 또는 하단 탭 선택
        W->>P: 출발지·경유지 주변 공영주차장(PK6) / 공중화장실 조회
        P-->>W: 아파트·민영 제외 후 공영·무료 우선 반환
        W-->>U: 지도에 P / WC 핀 표시 (클릭 시 경유지 추가)
    end

    U->>W: 내비게이션 실행 버튼 클릭
    Note over W: 공원 중앙 대신 실제 차량 도로 위 스냅 좌표 적용
    W->>N: 카카오내비(rpOption: 2 무료도로) / 카카오맵 / 네이버지도 전달
    N-->>U: 톨비 없는 순환 드라이브 길안내 시작
```

### 커뮤니티 피드 & 관리자 운영 흐름 (Flask + SQLite)
```mermaid
sequenceDiagram
    autonumber
    actor U as 일반 사용자
    actor A as 관리자 (/admin)
    participant S as Flask 서버 (app.py)
    participant D as SQLite DB (drivewave.db)

    U->>S: 코스·후기·4자리 PIN 공유 (POST /api/feed)
    Note over S: PIN을 SHA-256 + 솔트로 단방향 해싱
    S->>D: INSERT INTO feed_posts (pin_hash, is_hidden = 0)
    S-->>U: 201 Created (피드 즉시 반영)

    U->>S: 삭제 요청 + 4자리 PIN 입력 (DELETE /api/feed/:id)
    S->>D: PIN 해시 대조
    alt PIN 일치
        S->>D: DELETE FROM feed_posts (댓글 CASCADE 삭제)
        S-->>U: 200 OK
    else PIN 불일치
        S-->>U: 403 Forbidden
    end

    A->>S: 관리자 키 로그인 (Header: X-Admin-Key)
    S->>D: 공개·비공개 전체 게시글 및 댓글 조회
    A->>S: [비공개] / [복구] / [영구 삭제] 요청
    S->>D: UPDATE is_hidden 또는 DELETE 실행
    S-->>A: 200 OK (일반 피드 즉시 반영)
```

---

## 4. 기술 스택 및 핵심 인프라 설계

| 구분 | 기술 / 서비스 | 역할 및 선정 이유 |
|---|---|---|
| **Frontend** | HTML5, CSS3, Vanilla JS (ES6+) | 프레임워크 오버헤드 없이 빠른 초기 로드 및 모바일 반응형 최적화 |
| **Map UI** | **Leaflet 1.9.4** + OpenStreetMap | 무료·경량 오픈소스 지도 라이브러리로 카카오 실시간 소통 색상 도로선, OSRM 폴백 선, 커스텀 `P`/`WC` 핀을 한 지도 위에서 자유롭게 통합 렌더링 |
| **Backend / DB** | Python 3.14, **Flask 3.x**, **SQLite3** | 경량 REST API 서버 및 별도 DB 서버 없이 파일 기반으로 동작하는 관계형 DB (`ON DELETE CASCADE`, 자동 컬럼 마이그레이션) |
| **Places & Navi** | **Kakao Maps JS SDK**, **Kakao JS SDK 2.7.4** | 국내 장소·DT·공영주차장(`PK6`)·공중화장실 정밀 검색 및 모바일 카카오내비 무료도로 고정 실행(`Kakao.Navi.start`) |
| **Realtime Proxy** | **Cloudflare Workers** + **Kakao Mobility API** | PythonAnywhere 무료 플랜의 서버 아웃바운드 제한과 브라우저 CORS 차단·REST API 키 노출 문제를 무료 서버리스 프록시로 해결해 실시간 교통·통행료 데이터 연동 |
| **Fallback Routing** | **OSRM API** (`router.project-osrm.org`) | 카카오 API 장애 또는 일일 무료 한도 초과 시에도 경로선·거리·시간·주행성 검증이 중단되지 않도록 2순위 자동 폴백으로 이중화 |
| **Weather / Air** | **Open-Meteo API** | API 키 없이 실시간 기온·풍속·날씨 코드 및 미세먼지(PM10/PM2.5) 조회 |
| **Hosting** | **PythonAnywhere** + `drivewave.kro.kr` | Flask + SQLite3 실서비스 상시 호스팅 |

---

## 5. 프로젝트 구조 및 주요 API

```text
.
├── app.py              # Flask REST API 서버 및 정적 파일/관리자 라우팅 (로컬 기본 포트 5055)
├── database.py         # SQLite3 초기화, 시드 데이터, SHA-256 PIN 해싱, is_hidden 자동 마이그레이션
├── index.html          # 메인 3단 레이아웃 UI (추천 6선 · 경로/지도 플래너 · 주변 피드)
├── admin.html          # 관리자 콘솔 UI (공개/비공개 필터, 비공개·복구·영구 삭제)
├── app.js              # 스팟 4단계 점수화, 방위각 분산, 카카오모빌리티/OSRM 라우팅, 내비 연동, 편의 레이어
├── style.css           # Snow Cream / Winter Midnight 듀얼 테마 및 모바일 반응형 스타일
├── requirements.txt    # Python 의존성 (Flask, gunicorn)
└── drivewave.db        # SQLite3 로컬 데이터베이스 (실행 시 자동 생성, Git 제외)
```

### 주요 백엔드 REST API (`app.py`)
| Method | Endpoint | 설명 |
|---|---|---|
| `GET` | `/api/health` | 서버 상태 점검 |
| `GET` | `/api/bootstrap` | 공식 코스 + 공개 피드/댓글 초기 로드 |
| `POST` | `/api/feed` | 새 드라이브 코스 공유 (4자리 PIN 해싱 저장) |
| `POST` | `/api/courses/<id>/like` | 코스/피드 좋아요 증가 |
| `POST` | `/api/feed/<id>/comments` | 피드 댓글 등록 |
| `DELETE` | `/api/feed/<id>` | 작성자 PIN 또는 관리자 키 검증 후 삭제 |
| `POST` | `/api/admin/verify` | 관리자 키(`X-Admin-Key`) 인증 |
| `GET` | `/api/admin/posts` | 관리자용 전체(공개+비공개) 게시글·댓글 조회 |
| `PATCH` | `/api/admin/feed/<id>/visibility` | 게시글 비공개/공개 전환 |
| `PATCH` | `/api/admin/comments/<id>/visibility` | 댓글 비공개/공개 전환 |
| `DELETE` | `/api/admin/comments/<id>` | 댓글 영구 삭제 |

---

## 6. 로컬 실행 방법

### 실행 환경
- **OS**: macOS (Windows/Linux 동일 지원)
- **Runtime**: Python 3.10+ (개발 환경: Python 3.14.7, `.venv` 가상환경)
- **Local Port**: `5055` *(macOS AirPlay 5000번 포트 충돌 회피)*

### 설치 및 실행
```bash
# 1. 저장소 클론
git clone https://github.com/Taboo03/WebProgramming.git
cd WebProgramming

# 2. 가상환경 생성 및 패키지 설치
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# 3. 서버 실행 (기본 포트 5055)
python app.py
```

- 메인 서비스: `http://127.0.0.1:5055`
- 관리자 콘솔: `http://127.0.0.1:5055/admin` *(환경변수 `ADMIN_KEY` 미설정 시 로컬 기본 키 사용)*
