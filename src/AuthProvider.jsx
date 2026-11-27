// 로그인/회원가입/로그아웃 기능을 만들고, 로그인한 사용자 정보를 앱 전체에 공급하는 컴포넌트
import { useState } from 'react';
import { api, setToken } from './api';
import { AuthContext } from './auth';

// 새로고침해도 로그인이 유지되도록 사용자 정보를 localStorage 에 저장할 때 쓰는 이름
const USER_KEY = 'mirimcode_user';

// 저장해 둔 사용자 정보를 꺼낸다. 없거나 깨져 있으면 null (= 로그아웃 상태)
function loadUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// 로그인/회원가입 API 가 돌려주는 값: 토큰(JWT) + 사용자 정보
export default function AuthProvider({ children }) {
  // useState(loadUser): 처음 화면이 뜰 때 저장된 사용자 정보로 시작 -> 새로고침해도 로그인 유지
  const [user, setUser] = useState(loadUser);

  // 로그인/가입에 성공했을 때 공통으로 하는 일: 토큰 저장 + 사용자 정보 저장 + 화면 상태 갱신
  const saveSession = (data) => {
    setToken(data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setUser(data.user);
  };

  // 로그인: 서버에 학번/비밀번호를 보내고, 맞으면 세션 저장 (틀리면 에러가 던져져 페이지에서 처리)
  const login = async (studentNo, password) => {
    saveSession(await api.post('/auth/login', { studentNo, password }));
  };

  // 회원가입: 가입이 끝나면 바로 로그인된 상태가 된다
  const signup = async (studentNo, name, password) => {
    saveSession(await api.post('/auth/signup', { studentNo, name, password }));
  };

  // 로그아웃: 저장해 둔 토큰/사용자 정보를 모두 지운다
  const logout = () => {
    setToken(null);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  };

  // 이름을 수정했을 때: 저장해 둔 사용자 정보와 화면 상태를 새 이름으로 바꾼다 (상단 메뉴의 이름도 바뀜)
  const updateName = (name) => {
    const next = { ...user, name };
    localStorage.setItem(USER_KEY, JSON.stringify(next));
    setUser(next);
  };

  // value 로 넘긴 값들을 자식 컴포넌트 어디서든 useAuth() 로 꺼내 쓸 수 있다
  return (
    <AuthContext.Provider value={{ user, login, signup, logout, updateName }}>{children}</AuthContext.Provider>
  );
}
