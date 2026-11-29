-- 이미 만들어 둔 DB 에 관리자 기능만 추가할 때 한 번만 실행한다. (처음부터 mirimcode.sql 로 만들었다면 필요 없음)
-- 실행 방법: mysql> SOURCE 이 파일의 경로;
USE mirimcode;

-- users 테이블에 권한(role) 칸을 추가한다. 이미 있으면 "Duplicate column" 에러가 나는데, 그때는 이 줄만 건너뛰면 된다.
ALTER TABLE users ADD COLUMN role VARCHAR(10) NOT NULL DEFAULT 'user';

-- 관리자 계정: 학번 admin / 비밀번호 admin1234
INSERT IGNORE INTO users (student_no, name, password_hash, role) VALUES
  ('admin', '관리자', '$2a$10$mv/dxnkNV97x.dHmlp4Z8OiUJaG.spRW4sHvsQnf4MUu5pv7D46vy', 'admin');
