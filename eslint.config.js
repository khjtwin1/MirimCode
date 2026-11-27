// ESLint 설정: 코드에서 실수나 나쁜 습관을 찾아주는 검사 도구 (npm run lint 로 실행)
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // 검사하지 않을 폴더: 빌드 결과(dist), 서버 코드(server, 서버는 브라우저용 규칙과 맞지 않음)
  globalIgnores(['dist', 'server']),
  {
    // .js / .jsx 파일만 검사
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,                  // JavaScript 기본 규칙
      reactHooks.configs.flat.recommended,     // useState/useEffect 등 React Hook 사용 규칙
      reactRefresh.configs.vite,               // 저장 시 화면이 바로 갱신(HMR)되도록 하는 규칙
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },   // JSX 문법 허용
      globals: globals.browser,                // window, document 같은 브라우저 전역 변수 허용
    },
    rules: {
      // 사용하지 않는 변수 경고 (JSX 에서 쓰는 대문자 시작 이름은 제외)
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
])
