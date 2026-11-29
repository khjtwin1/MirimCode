// "로그인 상태"를 앱 전체에서 공유하기 위한 Context 정의 (실제 값은 AuthProvider.jsx 가 채움)
import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  // AuthProvider 바깥에서 쓰면 개발자가 바로 알 수 있게 에러를 냄
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
