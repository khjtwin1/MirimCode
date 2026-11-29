// 로그인/회원가입/로그아웃 기능을 만들고, 로그인한 사용자 정보를 앱 전체에 공급하는 컴포넌트
import { useState } from 'react';
import { api, setToken } from './api';
import { AuthContext } from './auth';

const USER_KEY = 'mirimcode_user';

function loadUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function AuthProvider({ children }) {
  // useState(loadUser): 처음 화면이 뜰 때 저장된 사용자 정보로 시작 -> 새로고침해도 로그인 유지
  const [user, setUser] = useState(loadUser);

  // 로그인/가입에 성공했을 때 공통으로 하는 일: 토큰 저장 + 사용자 정보 저장 + 화면 상태 갱신
  const saveSession = (data) => {
    setToken(data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setUser(data.user);
  };

  const login = async (studentNo, password) => {
    saveSession(await api.post('/auth/login', { studentNo, password }));
  };

  const signup = async (studentNo, name, password) => {
    saveSession(await api.post('/auth/signup', { studentNo, name, password }));
  };

  const logout = () => {
    setToken(null);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  };

  // value 로 넘긴 값들을 자식 컴포넌트 어디서든 useAuth() 로 꺼내 쓸 수 있음
  return (
    <AuthContext.Provider value={{ user, login, signup, logout }}>{children}</AuthContext.Provider>
  );
}
