// "로그인 상태"를 앱 전체에서 공유하기 위한 Context 정의 (실제 값은 AuthProvider.jsx 가 채운다)
import { createContext, useContext } from 'react';

// 모든 컴포넌트가 꺼내 쓸 수 있는 값들

// Context 만들기 (처음 값은 null. AuthProvider 가 진짜 값을 넣어준다)
export const AuthContext = createContext(null);

// 컴포넌트에서 const { user } = useAuth() 처럼 간단히 꺼내 쓰기 위한 함수 (커스텀 훅)
export function useAuth() {
  const ctx = useContext(AuthContext);
  // AuthProvider 바깥에서 쓰면 개발자가 바로 알 수 있게 에러를 낸다
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
