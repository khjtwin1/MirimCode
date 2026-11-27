// MySQL 연결 파일. 다른 파일들은 여기서 만든 db 로 SQL 문을 실행한다.
import mysql from 'mysql2'; // 기본 버전: db.query(SQL문, 값들, 결과를 받는 함수) 형태로 사용한다
import { config } from './config.js';

// 커넥션 풀(pool): 연결을 미리 여러 개 만들어 두고 돌려 쓰는 방식 (요청마다 새로 연결하는 것보다 빠르다)
export const db = mysql.createPool({
  host: config.db.host, // MySQL 주소 (내 컴퓨터면 localhost)
  port: config.db.port, // MySQL 포트 (기본 3306)
  user: config.db.user, // MySQL 사용자 이름
  password: config.db.password, // MySQL 비밀번호
  database: config.db.database, // 사용할 데이터베이스 (mirimcode)
  waitForConnections: true, // 연결이 모자라면 에러 대신 기다린다
  connectionLimit: 10, // 동시에 최대 10개까지 연결
  charset: 'utf8mb4', // 한글이 깨지지 않도록 문자셋 지정
});
