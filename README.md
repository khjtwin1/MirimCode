# MirimCode - 미림마고 코딩테스트 사이트

미림마고 학생들을 위한 코딩테스트(문제 풀이/자동 채점) 웹 서비스입니다.

## 기술 스택

| 구분 | 사용 기술 |
| --- | --- |
| 프론트엔드 | React 19, JavaScript, Vite, React Router |
| API 서버 | Node.js, Express, JWT |
| 채점 | Judge0 API (외부 코드 실행 API) |
| DB | MySQL (3NF) |

## 구조

```
MirimCodeJ/
├─ db/mirimcode.sql      # 스키마 + 샘플 데이터
├─ db/add_admin.sql      # (이미 만든 DB 용) 관리자 기능 추가
├─ server/               # Express API 서버 (포트 4000)
└─ src/                  # React 프론트 (포트 5173)
   ├─ pages/             # 화면(페이지) 컴포넌트
   └─ styles/            # CSS (base / layout / pages)
```

제출 흐름: 프론트 → Express(`/api/problems/:id/submissions`) → DB의 테스트케이스를 Judge0 API로 한 번에 제출(batch) 후 결과 조회 → 정답/오답/시간초과/런타임에러로 변환 → DB `submissions`에 저장 → 프론트에 반환

## 실행 방법 (로컬)

### 1. DB

```bash
mysql -u root -p < db/mirimcode.sql
```

### 2. API 서버

```bash
cd server
cp .env.example .env     # DB_USER, DB_PASSWORD, JUDGE0_API_KEY 등을 본인 환경에 맞게 수정
npm install
npm run dev
```

### 3. 프론트

```bash
npm install
npm run dev
```

http://localhost:5173 접속 → 테스트 계정 `1101` / `test1234`, 관리자 계정 `admin` / `admin1234` 또는 회원가입

## 주요 기능

- 회원가입 / 로그인 (bcrypt 해시 + JWT)
- 문제 목록 (난이도·태그·제목 필터, 푼 문제 표시) / 문제 상세
- 코드 제출 및 Judge0 API 자동 채점 (정답 / 오답 / 시간 초과 / 런타임 에러), C·Java·JavaScript·Python 지원
- 제출 내역 (제출 코드 보기, 문제 제목 검색)
- 관리자 페이지 (`/admin`, 관리자 계정만): 문제 등록 / 수정 / 삭제 (태그, 공개·숨김 테스트케이스 포함)
- 마이페이지 (푼 문제 수, 총 제출, 정답률, 푼 문제 목록, 비밀번호 변경, 회원 탈퇴)

## CRUD

| 구분 | 기능 | API |
| --- | --- | --- |
| C 생성 | 회원가입 / 코드 제출 | `POST /api/auth/signup`, `POST /api/problems/:id/submissions` |
| R 조회 | 문제 목록·상세, 제출 내역, 마이페이지 | `GET /api/problems`, `GET /api/submissions`, `GET /api/me` 등 |
| U 수정 | 비밀번호 변경 | `PUT /api/me/password` |
| D 삭제 | 회원 탈퇴 / 문제 삭제(관리자) | `DELETE /api/me`, `DELETE /api/admin/problems/:id` |

관리자 API (`/api/admin/problems`): 문제 등록 `POST`, 목록·상세 `GET`, 수정 `PUT`, 삭제 `DELETE`. 로그인(`requireAuth`)과 관리자(`requireAdmin`, DB의 `users.role = 'admin'`)를 모두 통과해야 사용할 수 있다.

## DB 테이블

`users`, `difficulties`, `tags`, `problems`, `problem_tags`, `test_cases`, `languages`, `verdicts`, `submissions`
