// Vite(개발 서버/빌드 도구) 설정 파일
import react from '@vitejs/plugin-react'; // React(JSX) 를 해석해 주는 플러그인
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // 프록시(proxy): 프론트(5173)에서 /api 로 시작하는 요청을 Express 서버(4000)로 대신 전달해 준다.
    // 덕분에 프론트 코드에서는 서버 주소 없이 fetch('/api/...') 만 쓰면 되고, 브라우저의 CORS 문제도 생기지 않는다.
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
