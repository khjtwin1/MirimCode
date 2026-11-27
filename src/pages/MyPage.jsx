// 마이페이지 (/me) : 내 정보, 풀이 통계, 푼 문제 목록 + 이름 수정 / 비밀번호 변경 / 회원 탈퇴 (로그인 필요)
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';

export default function MyPage() {
  const [data, setData] = useState(null); // 서버에서 받은 마이페이지 데이터
  const [error, setError] = useState('');

  const { updateName, logout } = useAuth(); // 이름 바꾸기 / 로그아웃 (AuthProvider 에서 가져옴)
  const navigate = useNavigate();

  // 설정 폼 입력값과 안내 메시지 (메시지는 성공/실패를 구분하려고 { ok, text } 로 저장)
  const [newName, setNewName] = useState('');
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [withdrawPw, setWithdrawPw] = useState('');
  const [msg, setMsg] = useState(null);

  // 화면이 처음 뜰 때 서버에서 내 정보를 가져온다
  useEffect(() => {
    api
      .get('/me')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  // [수정] 이름 수정: PUT /api/me
  const onChangeName = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/me', { name: newName });
      updateName(res.name); // 상단 메뉴의 이름도 바꾼다
      setData({ ...data, user: { ...data.user, name: res.name } }); // 이 화면의 이름도 바로 바꾼다
      setNewName('');
      setMsg({ ok: true, text: '이름을 수정했습니다.' });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  };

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

  // [삭제] 회원 탈퇴: DELETE /api/me (정말 지울지 한 번 더 물어본다)
  const onWithdraw = async (e) => {
    e.preventDefault();
    if (!window.confirm('정말 탈퇴할까요? 제출 기록이 모두 삭제되고 되돌릴 수 없습니다.')) return;
    try {
      await api.del('/me', { password: withdrawPw });
      logout(); // 저장된 로그인 정보를 지우고
      navigate('/login'); // 로그인 화면으로 보낸다
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  };

  // 에러 / 로딩 중 화면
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
      {/* 내 정보 */}
      <section className="card">
        <p>
          <strong>{user.name}</strong> ({user.studentNo})
        </p>
        <p className="muted">가입일 {new Date(user.createdAt).toLocaleDateString('ko-KR')}</p>
      </section>

      {/* 통계 카드 3개 */}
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

      {/* 정답을 받은 문제 목록 */}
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

      {/* 내 정보 관리: 수정(이름, 비밀번호) / 삭제(회원 탈퇴) */}
      <section className="card">
        <h3>내 정보 관리</h3>
        {/* msg 가 있으면 성공은 초록, 실패는 빨강으로 표시 */}
        {msg && <p className={msg.ok ? 'ok' : 'error'}>{msg.text}</p>}

        <form className="inline-form" onSubmit={onChangeName}>
          <input
            placeholder="새 이름"
            autoComplete="off"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button type="submit">이름 수정</button>
        </form>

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
