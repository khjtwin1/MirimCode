// 제출 내역 페이지 (/submissions) : 내가 제출한 기록과 결과, 제출한 코드를 보고 기록을 삭제할 수 있다 (로그인 필요)
import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function SubmissionsPage() {
  const [items, setItems] = useState(null); // 제출 목록 (null = 로딩 중)
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null); // 코드를 펼쳐 둔 제출 번호
  const [codes, setCodes] = useState({}); // 이미 불러온 코드 저장 {제출번호: 코드}

  // 화면이 처음 뜰 때 내 제출 내역을 불러온다
  useEffect(() => {
    api
      .get('/submissions')
      .then(setItems)
      .catch((e) => setError(e.message));
  }, []);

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

  // [삭제] "삭제" 버튼: DELETE /api/submissions/:id
  const removeSubmission = async (id) => {
    if (!window.confirm('이 제출 기록을 삭제할까요?')) return; // 취소를 누르면 아무 일도 하지 않는다
    try {
      await api.del(`/submissions/${id}`);
      // 서버에서 지웠으니 화면의 목록에서도 그 줄만 빼고 다시 그린다 (filter: 조건에 맞는 것만 남김)
      setItems(items.filter((s) => s.id !== id));
      if (openId === id) setOpenId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : '삭제하지 못했습니다.');
    }
  };

  return (
    <div>
      <h2>제출 내역</h2>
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
              <th>관리</th>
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
                    </button>{' '}
                    <button className="danger" onClick={() => removeSubmission(s.id)}>
                      삭제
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
                <td colSpan={7}>아직 제출한 코드가 없습니다.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
