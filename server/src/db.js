// MySQL 연결 파일. 다른 파일들은 여기서 만든 db 로 SQL 문을 실행함
import mysql from 'mysql2'; // 기본 버전: db.query(SQL문, 값들, 결과를 받는 함수) 형태로 사용함
import { config } from './config.js';

// 커넥션 풀(pool): 연결을 미리 여러 개 만들어 두고 돌려 쓰는 방식 (요청마다 새로 연결하는 것보다 빠름)
export const db = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  database: config.db.database,
  waitForConnections: true, // 연결이 모자라면 에러 대신 기다림
  connectionLimit: 10,
  charset: 'utf8mb4', // 한글이 깨지지 않도록 문자셋 지정
});
