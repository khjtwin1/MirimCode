// 제출 내역 페이지 (/submissions) : 내가 제출한 기록과 결과, 제출한 코드를 볼 수 있고, 문제 제목으로 검색할 수 있다 (로그인 필요)
import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function SubmissionsPage() {
  const [items, setItems] = useState(null); // 제출 목록 (null = 로딩 중)
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null); // 코드를 펼쳐 둔 제출 번호
  const [codes, setCodes] = useState({}); // 이미 불러온 코드 저장 {제출번호: 코드}
  const [q, setQ] = useState(''); // 검색창에 적은 문제 제목

  // 화면이 처음 뜰 때, 그리고 검색어(q)가 바뀔 때마다 내 제출 내역을 다시 불러온다
  useEffect(() => {
    let ignore = false; // 검색어가 빨리 바뀌어 이전 요청 결과가 늦게 도착해도 무시하기 위한 표시
    const params = new URLSearchParams(); // ?q=합 같은 주소 뒷부분을 만들어 준다
    if (q.trim()) params.set('q', q.trim());

    api
      .get(`/submissions?${params.toString()}`)
      .then((data) => {
        if (!ignore) setItems(data);
      })
      .catch((e) => {
        if (!ignore) setError(e.message);
      });

    // 정리(cleanup): 검색어가 또 바뀌면 이전 요청의 결과는 버린다
    return () => {
      ignore = true;
    };
  }, [q]);

  // "보기/닫기" 버튼: 코드를 펼치거나 접는다
  const toggleCode = async (id) => {
    if (openId === id) {
      setOpenId(null); // 이미 펼쳐져 있으면 접기
      return;
    }
    setOpenId(id);
    // 코드는 목록에 포함되어 있지 않으므로, 처음 펼칠 때만 서버에서 가져온다 (한 번 가져오면 재사용)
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

      {/* 검색창: 입력할 때마다 q 가 바뀌고, 위의 useEffect 가 그 제목이 들어간 문제의 제출만 다시 불러온다 */}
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
                  {/* className 에 AC/WA/TLE/RE 를 붙여 결과별로 색을 다르게 */}
                  <td className={`verdict ${s.verdictCode}`}>{s.verdictLabel}</td>
                  <td>{s.runtimeMs}ms</td>
                  <td>{new Date(s.createdAt).toLocaleString('ko-KR')}</td>
                  <td>
                    <button onClick={() => toggleCode(s.id)}>
                      {openId === s.id ? '닫기' : '보기'}
                    </button>
                  </td>
                </tr>
                {/* 펼친 제출이면 바로 아래에 코드 줄을 추가로 그린다 */}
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
                {/* 검색어가 있으면 "결과 없음", 없으면 "제출한 코드 없음" 안내 */}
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
