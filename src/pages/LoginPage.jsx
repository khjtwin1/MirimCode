// 로그인 페이지 (/login)
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import PasswordInput from '../PasswordInput';

export default function LoginPage() {
  const { login } = useAuth(); // AuthProvider 가 만든 login 함수
  const navigate = useNavigate(); // 다른 주소로 이동시키는 함수

  // 입력창에 적은 값과 에러 메시지를 state 로 기억한다 (값이 바뀌면 화면이 다시 그려진다)
  const [studentNo, setStudentNo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // "로그인" 버튼(폼 제출)을 눌렀을 때 실행
  const onSubmit = async (e) => {
    e.preventDefault(); // 브라우저가 페이지를 새로고침하는 기본 동작을 막는다
    setError('');
    try {
      await login(studentNo, password); // 서버에 로그인 요청
      navigate('/'); // 성공하면 문제 목록으로 이동
    } catch (err) {
      // 실패하면 서버가 보낸 메시지(예: 비밀번호 틀림)를 화면에 보여준다
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다.');
    }
  };

  return (
    <form className="card form" onSubmit={onSubmit}>
      <h2>로그인</h2>
      {/* value + onChange: 입력창의 내용을 항상 state 와 똑같이 유지(제어 컴포넌트) */}
      <input placeholder="학번" value={studentNo} onChange={(e) => setStudentNo(e.target.value)} />
      {/* 눈 버튼이 달린 비밀번호 입력칸 (PasswordInput.jsx) */}
      <PasswordInput
        placeholder="비밀번호"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {/* error 가 있을 때만 빨간 글씨로 표시 */}
      {error && <p className="error">{error}</p>}
      <button type="submit">로그인</button>
      <p>
        계정이 없나요? <Link to="/signup">회원가입</Link>
      </p>
    </form>
  );
}
