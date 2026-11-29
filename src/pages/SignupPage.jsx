// 회원가입 페이지 (/signup)
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import PasswordInput from '../PasswordInput';

export default function SignupPage() {
  const { signup } = useAuth(); // AuthProvider 가 만든 signup 함수
  const navigate = useNavigate();

  // 입력값과 에러 메시지를 state 로 기억
  const [studentNo, setStudentNo] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // "가입하기" 버튼을 눌렀을 때 실행
  const onSubmit = async (e) => {
    e.preventDefault(); // 폼 제출 시 새로고침 방지
    setError('');
    try {
      await signup(studentNo, name, password); // 서버에 가입 요청 (성공하면 자동 로그인)
      navigate('/'); // 문제 목록으로 이동
    } catch (err) {
      // 이미 가입된 학번, 비밀번호 너무 짧음 등 서버가 보낸 메시지를 표시
      setError(err instanceof Error ? err.message : '회원가입에 실패했습니다.');
    }
  };

  return (
    <form className="card form" onSubmit={onSubmit}>
      <h2>회원가입</h2>
      <input placeholder="학번" value={studentNo} onChange={(e) => setStudentNo(e.target.value)} />
      <input placeholder="이름" value={name} onChange={(e) => setName(e.target.value)} />
      <PasswordInput
        placeholder="비밀번호 (4자 이상)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <p className="error">{error}</p>}
      <button type="submit">가입하기</button>
      <p>
        이미 계정이 있나요? <Link to="/login">로그인</Link>
      </p>
    </form>
  );
}
