// 미들웨어: 요청이 각 API 에 도착하기 전에 먼저 거치는 공통 처리 (로그인 확인)

import jwt from 'jsonwebtoken';
import { config } from './config.js';

// 요청 헤더의 토큰(JWT)을 검사해서 사용자 id 를 알려준다. 토큰이 없거나 잘못되었으면 0 을 돌려준다
function readUserId(req) {
  const header = req.headers.authorization; // 프론트가 보낸 "Bearer 토큰" 형태의 헤더
  if (!header || !header.startsWith('Bearer ')) {
    return 0; // 토큰이 없다 = 로그인 안 한 상태
  }

  const token = header.split(' ')[1]; // "Bearer " 뒤의 토큰 부분만 꺼낸다

  try {
    // 서버의 비밀 문자열로 토큰이 진짜인지 확인한다 (위조되었거나 기간이 지났으면 에러가 발생)
    const payload = jwt.verify(token, config.jwtSecret);
    return payload.uid; // 토큰을 만들 때 넣어 둔 사용자 id
  } catch (error) {
    return 0; // 잘못된 토큰
  }
}

// 로그인 안 해도 통과하는 API 용. 로그인했으면 res.locals.userId 에 id 를 넣고, 아니면 0 을 넣는다
// (예: 문제 목록은 누구나 볼 수 있지만, 로그인했다면 "푼 문제" 표시를 해 주기 위해 사용)
export function optionalAuth(req, res, next) {
  res.locals.userId = readUserId(req);
  next(); // 다음 처리로 넘어간다
}

// 로그인이 꼭 필요한 API 용. 로그인 안 했으면 401(인증 필요) 에러를 보내고 여기서 멈춘다
export function requireAuth(req, res, next) {
  const userId = readUserId(req);

  if (userId === 0) {
    return res.status(401).json({ message: '로그인이 필요합니다.' });
  }

  res.locals.userId = userId; // 이후 API 에서 "누가 요청했는지" 알 수 있도록 저장
  next();
}
