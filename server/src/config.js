// .env 파일에 적어 둔 값을 process.env 로 읽어 오는 라이브러리 (이 줄을 import 하는 순간 .env 를 읽음)
import 'dotenv/config';

// 서버 전체에서 쓰는 설정값 모음
// 값은 .env 에서 가져오고, .env 에 없으면 오른쪽의 기본값(?? 뒤)을 씀
// 비밀번호나 API 키는 코드에 직접 적지 않고 .env 에만 적음 (.env 는 GitHub 에 올라가지 않게 .gitignore 에 등록)
export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
  judge0: {
    url: process.env.JUDGE0_URL ?? 'https://judge0-ce.p.rapidapi.com',
    apiKey: process.env.JUDGE0_API_KEY ?? '',
    apiHost: process.env.JUDGE0_API_HOST ?? '',
  },
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'mirimcode',
  },
};
