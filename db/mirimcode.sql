CREATE DATABASE IF NOT EXISTS mirimcode;
USE mirimcode;

-- 회원 (사용: routes/auth.js, routes/me.js)
CREATE TABLE IF NOT EXISTS users (
  id            INT          PRIMARY KEY NOT NULL AUTO_INCREMENT,  -- 기본키: 자동 증가
  student_no    VARCHAR(20)  UNIQUE KEY NOT NULL,                  -- 학번 (로그인 ID)
  name          VARCHAR(30)  NOT NULL,
  password_hash VARCHAR(100) NOT NULL,                             -- 비밀번호 암호화한 값
  role          VARCHAR(10)  NOT NULL DEFAULT 'user',              -- 권한: 'user' 학생 / 'admin' 관리자
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP    -- 가입 시각
);

-- 난이도 (쉬움/보통/어려움) (사용: 문제 목록의 난이도 필터)
CREATE TABLE IF NOT EXISTS difficulties (
  id   INT         PRIMARY KEY NOT NULL AUTO_INCREMENT,
  name VARCHAR(20) UNIQUE KEY NOT NULL
);

-- 태그 (구현, 수학, 문자열 등) (사용: 문제 목록의 태그 필터)
CREATE TABLE IF NOT EXISTS tags (
  id   INT         PRIMARY KEY NOT NULL AUTO_INCREMENT,
  name VARCHAR(30) UNIQUE KEY NOT NULL
);

-- 문제 (사용: routes/problems.js)
CREATE TABLE IF NOT EXISTS problems (
  id            INT          PRIMARY KEY NOT NULL AUTO_INCREMENT,
  title         VARCHAR(100) NOT NULL,
  description   TEXT         NOT NULL,                  -- 문제 설명
  input_desc    TEXT         NOT NULL,                  -- 입력 형식 설명
  output_desc   TEXT         NOT NULL,                  -- 출력 형식 설명
  difficulty_id INT          NOT NULL,                  -- 외래키: 난이도 번호 (difficulties.id)
  time_limit_ms INT          NOT NULL DEFAULT 1000,     -- 시간 제한(밀리초). 채점할 때 Judge0 에 전달
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (difficulty_id)
  REFERENCES difficulties (id)
);

-- 문제-태그 연결
CREATE TABLE IF NOT EXISTS problem_tags (
  problem_id INT NOT NULL,
  tag_id     INT NOT NULL,
  PRIMARY KEY (problem_id, tag_id),
  FOREIGN KEY (problem_id)
  REFERENCES problems (id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id)
  REFERENCES tags (id) ON DELETE CASCADE
);

-- 테스트케이스 (채점에 사용하는 입력/정답 쌍)
-- is_sample = 1 이면 문제 화면에 예제로 공개, 0 이면 숨겨서 채점에만 사용.
CREATE TABLE IF NOT EXISTS test_cases (
  id              INT        PRIMARY KEY NOT NULL AUTO_INCREMENT,
  problem_id      INT        NOT NULL,                  -- 외래키: 어느 문제의 테스트케이스인지
  input_data      TEXT       NOT NULL,                  -- 프로그램에 넣어 줄 입력
  expected_output TEXT       NOT NULL,                  -- 기대하는 정답 출력
  is_sample       TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (problem_id)
  REFERENCES problems (id) ON DELETE CASCADE
);

-- 지원 언어 (사용: 문제 상세의 언어 선택, 제출할 때 Judge0 언어 번호로 변환)
CREATE TABLE IF NOT EXISTS languages (
  id        INT         PRIMARY KEY NOT NULL AUTO_INCREMENT,
  code      VARCHAR(20) UNIQUE KEY NOT NULL,      -- 에디터 시작 코드 구분용 (c, java, javascript, python)
  name      VARCHAR(50) NOT NULL,                 -- 화면 표시 이름
  judge0_id INT         UNIQUE KEY NOT NULL       -- Judge0 language_id (50 = C, 62 = Java, 63 = Node.js, 71 = Python)
);

-- 채점 결과 종류 (AC 정답 / WA 오답 / TLE 시간 초과 / RE 런타임 에러)
CREATE TABLE IF NOT EXISTS verdicts (
  id    INT         PRIMARY KEY NOT NULL AUTO_INCREMENT,
  code  VARCHAR(10) UNIQUE KEY NOT NULL,            -- AC, WA, TLE, RE
  label VARCHAR(30) NOT NULL
);

-- 제출 기록 (누가 / 어떤 문제를 / 어떤 언어로 / 어떤 코드를 냈고 / 결과가 무엇인지)
-- 사용: 제출(routes/problems.js), 제출 내역(routes/submissions.js), 마이페이지 통계(routes/me.ts)
CREATE TABLE IF NOT EXISTS submissions (
  id          INT      PRIMARY KEY NOT NULL AUTO_INCREMENT,
  user_id     INT      NOT NULL,                       -- 외래키: 제출한 사람 (users.id)
  problem_id  INT      NOT NULL,                       -- 외래키: 제출한 문제 (problems.id)
  language_id INT      NOT NULL,                       -- 외래키: 사용한 언어 (languages.id)
  verdict_id  INT      NOT NULL,                       -- 외래키: 채점 결과 (verdicts.id)
  code        TEXT     NOT NULL,                       -- 제출한 코드
  runtime_ms  INT      NOT NULL DEFAULT 0,             -- 실행 시간(밀리초)
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,  -- 제출 시각 (자동 기록)
  INDEX (user_id, created_at),                         -- 인덱스: "내 제출 내역"을 빠르게 찾기 위함
  FOREIGN KEY (user_id)
  REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (problem_id)
  REFERENCES problems (id) ON DELETE CASCADE,
  FOREIGN KEY (language_id)
  REFERENCES languages (id),
  FOREIGN KEY (verdict_id)
  REFERENCES verdicts (id)
);

-- ===================== 샘플 데이터 =====================

INSERT IGNORE INTO difficulties (id, name) VALUES (1, '쉬움'), (2, '보통'), (3, '어려움');

INSERT IGNORE INTO tags (id, name) VALUES
  (1, '구현'), (2, '수학'), (3, '문자열'), (4, '반복문'), (5, '조건문'),
  (6, '배열'), (7, '정렬'), (8, '2차원 배열'), (9, '자료구조'),
  (10, '1학년'), (11, '2학년');   -- 10·11: 학년 태그 (1학년: 변수/조건문/반복문 수준, 2학년: 자료구조 활용)

INSERT IGNORE INTO languages (id, code, name, judge0_id) VALUES
  (1, 'c', 'C (GCC 9.2.0)', 50),
  (2, 'java', 'Java (OpenJDK 13.0.1)', 62),
  (3, 'javascript', 'JavaScript (Node.js 12.14.0)', 63),
  (4, 'python', 'Python (3.8.1)', 71);

INSERT IGNORE INTO verdicts (id, code, label) VALUES
  (1, 'AC', '정답'),
  (2, 'WA', '오답'),
  (3, 'TLE', '시간 초과'),
  (4, 'RE', '런타임 에러');

-- 테스트 계정: 학번 1101 / 비밀번호 test1234
INSERT IGNORE INTO users (id, student_no, name, password_hash) VALUES
  (1, '1101', '테스트', '$2a$10$oPwiYiEBGwImRwLk1nR.7.65GA97uD9e3T04GzwanfQoTAC96xZHS');

-- 관리자 계정: 학번 admin / 비밀번호 admin1234 (role 이 'admin' 이라서 관리자 페이지를 쓸 수 있다)
INSERT IGNORE INTO users (id, student_no, name, password_hash, role) VALUES
  (2, 'admin', '관리자', '$2a$10$mv/dxnkNV97x.dHmlp4Z8OiUJaG.spRW4sHvsQnf4MUu5pv7D46vy', 'admin');

-- 문제 (1~8번: 기본 문제 / 9~29번: 자료구조 수업 퀴즈 / 30~42번: 1학년 Java 수행평가)
INSERT IGNORE INTO problems (id, title, description, input_desc, output_desc, difficulty_id, time_limit_ms) VALUES
  (1, 'A+B', '두 정수 A와 B를 입력받아 A+B를 출력하는 프로그램을 작성하세요.',
      '첫째 줄에 A와 B가 공백으로 구분되어 주어진다. (-1000 ≤ A, B ≤ 1000)', 'A+B를 출력한다.', 1, 1000),
  (2, '홀수와 짝수', '정수 N이 주어지면 N이 짝수인지 홀수인지 판별하세요.',
      '첫째 줄에 정수 N이 주어진다. (0 ≤ N ≤ 1000)', 'N이 짝수면 "짝수", 홀수면 "홀수"를 출력한다.', 1, 1000),
  (3, '1부터 N까지의 합', '1부터 N까지의 모든 정수의 합을 구하세요.',
      '첫째 줄에 정수 N이 주어진다. (1 ≤ N ≤ 10000)', '1부터 N까지의 합을 출력한다.', 1, 1000),
  (4, '문자열 뒤집기', '영문 소문자로 이루어진 문자열을 거꾸로 뒤집어 출력하세요.',
      '첫째 줄에 길이 1 이상 100 이하의 영문 소문자 문자열이 주어진다.', '뒤집은 문자열을 출력한다.', 1, 1000),
  (12, '올바른 괄호 (스택)', '괄호 문자열이 올바르게 짝지어졌는지 판별하세요. 스택을 이용하면 쉽게 풀 수 있습니다.', '첫째 줄에 길이 1 이상 100 이하의 "(" , ")" 로만 이루어진 문자열이 주어진다.', '올바른 괄호이면 "YES", 아니면 "NO"를 출력한다.', 2, 1000),
  (31, '출석 확인 (2차원 배열)', '학생 수와 지난 한 주(5일) 출석 데이터(1은 출석, 0은 결석)를 입력받아 각 학생의 출석 일수와 출석률(%)을 구하세요. 2차원 배열을 사용해 보세요.', '첫째 줄에 학생 수 N (1 ≤ N ≤ 50), 다음 N줄에 5개의 0 또는 1이 공백으로 주어진다.', '학생마다 한 줄씩 "출석일수 출석률"을 출력한다. (예: 4 80)', 1, 1000),
  (42, '정렬 후 병합', '배열 A(5)와 B(5)에 데이터를 입력받아 각각 오름차순으로 정렬한 뒤, 두 배열을 병합하여 출력하세요. 병합된 데이터에는 중복된 값이 나타나지 않아야 합니다.', '첫째 줄에 A의 5개 정수, 둘째 줄에 B의 5개 정수가 공백으로 주어진다.', '첫째 줄에 정렬된 A, 둘째 줄에 정렬된 B, 셋째 줄에 중복 없이 병합된 데이터를 공백으로 구분해 출력한다.', 2, 1000);

-- 문제-태그 연결: 모든 문제에 학년 태그(10: 1학년, 11: 2학년)와 내용 태그를 붙인다 (문제 번호 순)
INSERT IGNORE INTO problem_tags (problem_id, tag_id) VALUES
  (1, 1), (1, 2), (1, 10),
  (2, 5), (2, 10),
  (3, 2), (3, 4), (3, 10),
  (4, 3), (4, 10),
  (12, 9), (12, 11),
  (31, 6), (31, 8), (31, 10),
  (42, 6), (42, 7), (42, 10);

-- 테스트케이스 (각 문제의 앞 2개는 is_sample=1 인 공개 예제)
INSERT IGNORE INTO test_cases (id, problem_id, input_data, expected_output, is_sample) VALUES
  (1, 1, '1 2', '3', 1),
  (2, 1, '5 7', '12', 1),
  (3, 1, '-3 10', '7', 0),
  (4, 1, '1000 -1000', '0', 0),
  (5, 1, '0 0', '0', 0),
  (6, 2, '4', '짝수', 1),
  (7, 2, '7', '홀수', 1),
  (8, 2, '0', '짝수', 0),
  (9, 2, '13', '홀수', 0),
  (10, 2, '1000', '짝수', 0),
  (11, 3, '5', '15', 1),
  (12, 3, '10', '55', 1),
  (13, 3, '1', '1', 0),
  (14, 3, '100', '5050', 0),
  (15, 3, '10000', '50005000', 0),
  (16, 4, 'hello', 'olleh', 1),
  (17, 4, 'coding', 'gnidoc', 1),
  (18, 4, 'a', 'a', 0),
  (19, 4, 'abcdef', 'fedcba', 0),
  (55, 12, '(()())', 'YES', 1),
  (56, 12, '(()(())))()', 'NO', 1),
  (57, 12, ')(', 'NO', 0),
  (58, 12, '()()', 'YES', 0),
  (59, 12, '((', 'NO', 0),
  (149, 31, '5\n1 1 1 1 1\n1 0 1 1 1\n1 0 1 0 1\n0 1 0 0 0\n0 0 1 1 0', '5 100\n4 80\n3 60\n1 20\n2 40', 1),
  (150, 31, '1\n1 1 1 1 1', '5 100', 1),
  (151, 31, '2\n0 0 0 0 0\n1 0 0 0 0', '0 0\n1 20', 0),
  (152, 31, '3\n1 1 0 0 1\n0 1 0 1 1\n1 1 1 1 0', '3 60\n3 60\n4 80', 0),
  (203, 42, '1 2 3 4 5\n7 6 5 4 3', '1 2 3 4 5\n3 4 5 6 7\n1 2 3 4 5 6 7', 1),
  (204, 42, '89 45 39 9 13\n49 5 13 45 77', '9 13 39 45 89\n5 13 45 49 77\n5 9 13 39 45 49 77 89', 1),
  (205, 42, '5 5 5 5 5\n5 5 5 5 5', '5 5 5 5 5\n5 5 5 5 5\n5', 0),
  (206, 42, '3 1 2 9 8\n10 11 12 13 14', '1 2 3 8 9\n10 11 12 13 14\n1 2 3 8 9 10 11 12 13 14', 0),
  (207, 42, '-1 0 1 2 3\n3 2 1 0 -1', '-1 0 1 2 3\n-1 0 1 2 3\n-1 0 1 2 3', 0);

INSERT IGNORE INTO submissions (id, user_id, problem_id, language_id, verdict_id, code, runtime_ms) VALUES
  (1, 1, 1, 4, 1, 'a, b = map(int, input().split())\nprint(a + b)', 31),
  (2, 1, 2, 4, 2, 'n = int(input())\nprint("짝수" if n % 2 == 1 else "홀수")', 28);
