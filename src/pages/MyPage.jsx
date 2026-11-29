// 마이페이지 (/me) : 내 정보, 풀이 통계, 푼 문제 목록 + 비밀번호 변경 / 회원 탈퇴 (로그인 필요)
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';

export default function MyPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const { logout } = useAuth();
  const navigate = useNavigate();

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [withdrawPw, setWithdrawPw] = useState('');
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api
      .get('/me')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  // [수정] 비밀번호 변경: PUT /api/me/password
  const onChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put('/me/password', { currentPassword: currentPw, newPassword: newPw });
      setCurrentPw('');
      setNewPw('');
      setMsg({ ok: true, text: '비밀번호를 변경했습니다.' });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  };

  // [삭제] 회원 탈퇴: DELETE /api/me (정말 지울지 한 번 더 물어봄)
  const onWithdraw = async (e) => {
    e.preventDefault();
    if (!window.confirm('정말 탈퇴할까요? 제출 기록이 모두 삭제되고 되돌릴 수 없습니다.')) return;
    try {
      await api.del('/me', { password: withdrawPw });
      logout();
      navigate('/login');
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  };

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>불러오는 중...</p>;

  const { user, stats, solved } = data;
  // 정답률(%) = 정답 제출 수 / 전체 제출 수 * 100 (제출이 0개면 0으로 처리해서 0으로 나누기 방지)
  const rate = stats.totalSubmissions
    ? Math.round((stats.acceptedSubmissions / stats.totalSubmissions) * 100)
    : 0;

  return (
    <div>
      <h2>마이페이지</h2>
      <section className="card">
        <p>
          <strong>{user.name}</strong> ({user.studentNo})
        </p>
        <p className="muted">가입일 {new Date(user.createdAt).toLocaleDateString('ko-KR')}</p>
      </section>

      <section className="stats">
        <div className="card">
          <div className="num">{stats.solvedCount}</div>
          <div>푼 문제</div>
        </div>
        <div className="card">
          <div className="num">{stats.totalSubmissions}</div>
          <div>총 제출</div>
        </div>
        <div className="card">
          <div className="num">{rate}%</div>
          <div>정답률</div>
        </div>
      </section>

      <section className="card">
        <h3>푼 문제</h3>
        {solved.length === 0 ? (
          <p>아직 푼 문제가 없습니다.</p>
        ) : (
          <ul>
            {solved.map((p) => (
              <li key={p.id}>
                <Link to={`/problems/${p.id}`}>
                  {p.id}. {p.title}
                </Link>{' '}
                <span className="muted">({p.difficulty})</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h3>내 정보 관리</h3>
        {msg && <p className={msg.ok ? 'ok' : 'error'}>{msg.text}</p>}

        <form className="inline-form" onSubmit={onChangePassword}>
          <input
            type="password"
            placeholder="현재 비밀번호"
            autoComplete="current-password"
            value={currentPw}
            onChange={(e) => setCurrentPw(e.target.value)}
          />
          <input
            type="password"
            placeholder="새 비밀번호 (4자 이상)"
            autoComplete="new-password"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
          />
          <button type="submit">비밀번호 변경</button>
        </form>

        <form className="inline-form" onSubmit={onWithdraw}>
          <input
            type="password"
            placeholder="비밀번호 확인"
            autoComplete="current-password"
            value={withdrawPw}
            onChange={(e) => setWithdrawPw(e.target.value)}
          />
          <button type="submit" className="danger">
            회원 탈퇴
          </button>
        </form>
      </section>
    </div>
  );
}
