// 문제 목록 페이지 (/) : 난이도·태그·제목 검색으로 문제를 걸러서 볼 수 있음
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function ProblemListPage() {
  const [meta, setMeta] = useState(null);
  const [problems, setProblems] = useState(null);
  const [difficulty, setDifficulty] = useState('');
  const [tag, setTag] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  // 1) 화면이 처음 뜰 때 한 번만: 난이도/태그 선택지를 서버에서 가져옴 ([] = 처음 한 번만 실행)
  useEffect(() => {
    api
      .get('/meta')
      .then(setMeta)
      .catch((e) => setError(e.message));
  }, []);

  // 2) 난이도/태그/검색어가 바뀔 때마다: 조건에 맞는 문제 목록을 다시 가져옴
  useEffect(() => {
    let ignore = false; // 조건이 빨리 바뀌어 이전 요청 결과가 늦게 도착해도 무시하기 위한 표시
    const params = new URLSearchParams();
    if (difficulty) params.set('difficulty', difficulty);
    if (tag) params.set('tag', tag);
    if (q.trim()) params.set('q', q.trim());
    api
      .get(`/problems?${params.toString()}`)
      .then((data) => {
        if (!ignore) setProblems(data);
      })
      .catch((e) => {
        if (!ignore) setError(e.message);
      });
    // 정리(cleanup): 조건이 또 바뀌면 이전 요청은 무시
    return () => {
      ignore = true;
    };
  }, [difficulty, tag, q]); // 이 세 값 중 하나라도 바뀌면 위 코드를 다시 실행

  return (
    <div>
      <h2>문제 목록</h2>
      <div className="filters">
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
          <option value="">난이도 전체</option>
          {/* meta?. : meta 가 아직 없으면(로딩 중) 아무것도 그리지 않음 */}
          {meta?.difficulties.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select value={tag} onChange={(e) => setTag(e.target.value)}>
          <option value="">태그 전체</option>
          {meta?.tags.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <input placeholder="제목 검색" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {error && <p className="error">{error}</p>}
      {!problems && !error && <p>불러오는 중...</p>}
      {problems && (
        <table>
          <thead>
            <tr>
              <th>상태</th>
              <th>번호</th>
              <th>제목</th>
              <th>난이도</th>
              <th>태그</th>
            </tr>
          </thead>
          <tbody>
            {/* 문제 하나당 표의 한 줄. key 는 React 가 각 줄을 구분하기 위한 고유 값 */}
            {problems.map((p) => (
              <tr key={p.id}>
                <td>{p.solved && <span className="solved">✓</span>}</td>
                <td>{p.id}</td>
                <td>
                  <Link to={`/problems/${p.id}`}>{p.title}</Link>
                </td>
                <td>
                  <span className={`badge level-${p.difficultyId}`}>{p.difficulty}</span>
                </td>
                <td>
                  {p.tags.map((t) => (
                    <span key={t} className="tag">
                      {t}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
            {problems.length === 0 && (
              <tr>
                <td colSpan={5}>조건에 맞는 문제가 없습니다.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
