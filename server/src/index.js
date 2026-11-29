// API 서버의 시작 파일: 서버를 만들고, 주소(/api/...)별로 담당 파일(routes)을 연결한 뒤 실행함
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { db } from './db.js';
import authRouter from './routes/auth.js';
import metaRouter from './routes/meta.js';
import problemsRouter from './routes/problems.js';
import submissionsRouter from './routes/submissions.js';
import meRouter from './routes/me.js';
import adminRouter from './routes/admin.js';

const app = express();
app.use(cors());
// 요청 본문(JSON)을 읽을 수 있게 해 줌. 코드가 너무 큰 요청은 100kb 로 제한
app.use(express.json({ limit: '100kb' }));

// 주소 앞부분(/api/auth 등)에 따라 담당 라우터 파일로 보냄
app.use('/api/auth', authRouter);
app.use('/api/meta', metaRouter);
app.use('/api/problems', problemsRouter);
app.use('/api/submissions', submissionsRouter);
app.use('/api/me', meRouter);
app.use('/api/admin', adminRouter);

// 서버를 켜기 전에 DB 에 연결되는지 먼저 확인함 (SELECT 1 은 연결 테스트용 간단한 SQL)
db.query('SELECT 1', function (err) {
  if (err) {
    console.log('MySQL 연결 실패 - server/.env 의 DB 정보와 DB 생성 여부를 확인하세요.');
    console.log(err.message);
    return;
  }

  console.log('MySQL 연결 성공!');

  app.listen(config.port, function () {
    console.log('API 서버 실행 중: http://localhost:' + config.port);
  });
});
