// 관리자 페이지 (/admin) : 문제 목록을 보고, 새 문제 등록 / 수정 / 삭제로 이동한다 (관리자만)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function AdminPage() {
  const [problems, setProblems] = useState(null); // 문제 목록 (null = 로딩 중)
  const [error, setError] = useState('');

  // 화면이 처음 뜰 때 관리용 문제 목록을 불러온다 (관리자가 아니면 서버가 403 에러를 보낸다)
  useEffect(() => {
    api
      .get('/admin/problems')
      .then(setProblems)
      .catch((e) => setError(e.message));
  }, []);

  // [삭제] "삭제" 버튼: DELETE /api/admin/problems/:id
  const removeProblem = async (p) => {
    // 제출 기록까지 같이 지워지므로(CASCADE) 제출 수를 알려 주고 한 번 더 묻는다
    const ok = window.confirm(
      `"${p.title}" 문제를 삭제할까요?\n테스트케이스와 제출 기록 ${p.submissionCount}개도 함께 삭제되고 되돌릴 수 없습니다.`,
    );
    if (!ok) return;

    try {
      await api.del(`/admin/problems/${p.id}`);
      setProblems(problems.filter((x) => x.id !== p.id)); // 화면 목록에서도 그 줄만 뺀다
    } catch (e) {
      setError(e.message);
    }
  };

  if (error) return <p className="error">{error}</p>;
  if (!problems) return <p>불러오는 중...</p>;

  return (
    <div>
      <h2>관리자 페이지</h2>
      <p className="muted">문제를 등록하고 수정하고 삭제할 수 있습니다.</p>

      <p>
        <Link to="/admin/problems/new">
          <button>+ 새 문제 등록</button>
        </Link>
      </p>

      <table>
        <thead>
          <tr>
            <th>번호</th>
            <th>제목</th>
            <th>난이도</th>
            <th>테스트케이스</th>
            <th>제출 수</th>
            <th>관리</th>
          </tr>
        </thead>
        <tbody>
          {problems.map((p) => (
            <tr key={p.id}>
              <td>{p.id}</td>
              <td>
                <Link to={`/problems/${p.id}`}>{p.title}</Link>
              </td>
              <td>{p.difficulty}</td>
              <td>{p.testCaseCount}개</td>
              <td>{p.submissionCount}개</td>
              <td>
                <Link to={`/admin/problems/${p.id}/edit`}>
                  <button>수정</button>
                </Link>{' '}
                <button className="danger" onClick={() => removeProblem(p)}>
                  삭제
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
