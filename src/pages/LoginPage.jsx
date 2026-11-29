// 로그인 페이지 (/login)
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import PasswordInput from '../PasswordInput';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  // 입력창에 적은 값과 에러 메시지를 state 로 기억함 (값이 바뀌면 화면이 다시 그려짐)
  const [studentNo, setStudentNo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault(); // 브라우저가 페이지를 새로고침하는 기본 동작을 막음
    setError('');
    try {
      await login(studentNo, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다.');
    }
  };

  return (
    <form className="card form" onSubmit={onSubmit}>
      <h2>로그인</h2>
      {/* value + onChange: 입력창의 내용을 항상 state 와 똑같이 유지(제어 컴포넌트) */}
      <input placeholder="학번" value={studentNo} onChange={(e) => setStudentNo(e.target.value)} />
      <PasswordInput
        placeholder="비밀번호"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <p className="error">{error}</p>}
      <button type="submit">로그인</button>
      <p>
        계정이 없나요? <Link to="/signup">회원가입</Link>
      </p>
    </form>
  );
}
