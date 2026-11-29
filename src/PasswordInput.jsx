// 비밀번호 입력칸 + 오른쪽 "눈" 버튼 (로그인, 회원가입에서 같이 사용)
import { useState } from 'react';

export default function PasswordInput({ value, onChange, placeholder }) {
  const [show, setShow] = useState(false);

  return (
    <div className="pw-wrap">
      {/* show 가 true 면 type="text"(글자 그대로 보임), false 면 type="password"(●●● 로 가림) */}
      <input
        type={show ? 'text' : 'password'}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />
      {/* type="button": 폼 제출(로그인)이 되지 않도록 일반 버튼으로 지정 */}
      <button
        type="button"
        className="pw-toggle"
        onClick={() => setShow(!show)}
        aria-label={show ? '비밀번호 숨기기' : '비밀번호 보기'}
      >
        {show ? (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a19.8 19.8 0 0 1 5.06-5.94" />
            <path d="M9.9 4.24A10.9 10.9 0 0 1 12 5c7 0 11 7 11 7a19.7 19.7 0 0 1-3.17 4.19" />
            <path d="M1 1l22 22" />
          </svg>
        )}
      </button>
    </div>
  );
}
