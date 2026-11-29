// 제출 내역 페이지 (/submissions) : 내가 제출한 기록과 결과, 제출한 코드를 볼 수 있고, 문제 제목으로 검색할 수 있음 (로그인 필요)
import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function SubmissionsPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [codes, setCodes] = useState({});
  const [q, setQ] = useState('');

  // 화면이 처음 뜰 때, 그리고 검색어(q)가 바뀔 때마다 내 제출 내역을 다시 불러옴
  useEffect(() => {
    let ignore = false; // 검색어가 빨리 바뀌어 이전 요청 결과가 늦게 도착해도 무시하기 위한 표시
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());

    api
      .get(`/submissions?${params.toString()}`)
      .then((data) => {
        if (!ignore) setItems(data);
      })
      .catch((e) => {
        if (!ignore) setError(e.message);
      });

    // 정리(cleanup): 검색어가 또 바뀌면 이전 요청의 결과는 버림
    return () => {
      ignore = true;
    };
  }, [q]);

  const toggleCode = async (id) => {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    // 코드는 목록에 포함되어 있지 않으므로, 처음 펼칠 때만 서버에서 가져옴 (한 번 가져오면 재사용)
    if (codes[id] === undefined) {
      try {
        const data = await api.get(`/submissions/${id}`);
        setCodes((prev) => ({ ...prev, [id]: data.code }));
      } catch (e) {
        setError(e instanceof Error ? e.message : '코드를 불러오지 못했습니다.');
      }
    }
  };

  return (
    <div>
      <h2>제출 내역</h2>

      {/* 검색창: 입력할 때마다 q 가 바뀌고, 위의 useEffect 가 그 제목이 들어간 문제의 제출만 다시 불러옴 */}
      <div className="filters">
        <input
          placeholder="푼 문제 제목 검색"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {error && <p className="error">{error}</p>}
      {!items && !error && <p>불러오는 중...</p>}
      {items && (
        <table>
          <thead>
            <tr>
              <th>번호</th>
              <th>문제</th>
              <th>언어</th>
              <th>결과</th>
              <th>실행 시간</th>
              <th>제출 시각</th>
              <th>코드</th>
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              // Fragment: 표의 줄 2개(요약 줄 + 코드 줄)를 key 하나로 묶기 위해 사용
              <Fragment key={s.id}>
                <tr>
                  <td>{s.id}</td>
                  <td>
                    <Link to={`/problems/${s.problemId}`}>{s.problemTitle}</Link>
                  </td>
                  <td>{s.language}</td>
                  <td className={`verdict ${s.verdictCode}`}>{s.verdictLabel}</td>
                  <td>{s.runtimeMs}ms</td>
                  <td>{new Date(s.createdAt).toLocaleString('ko-KR')}</td>
                  <td>
                    <button onClick={() => toggleCode(s.id)}>
                      {openId === s.id ? '닫기' : '보기'}
                    </button>
                  </td>
                </tr>
                {openId === s.id && (
                  <tr>
                    <td colSpan={7}>
                      <pre>{codes[s.id] ?? '불러오는 중...'}</pre>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={7}>
                  {q.trim() ? '검색 결과가 없습니다.' : '아직 제출한 코드가 없습니다.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
