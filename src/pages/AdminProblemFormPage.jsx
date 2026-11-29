// 문제 등록 / 수정 페이지 (관리자만)
//   /admin/problems/new       : 비어 있는 폼 -> "등록" 하면 POST
//   /admin/problems/:id/edit  : 기존 값이 채워진 폼 -> "수정" 하면 PUT
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';

// 테스트케이스 한 줄의 처음 모양
const emptyCase = () => ({ input: '', expected: '', isSample: false });

export default function AdminProblemFormPage() {
  const { id } = useParams(); // 주소의 :id. 새 문제 등록 화면에서는 undefined
  const isEdit = id !== undefined; // id 가 있으면 수정 화면
  const navigate = useNavigate();

  const [meta, setMeta] = useState(null); // 난이도/태그 선택지
  const [loaded, setLoaded] = useState(!isEdit); // 폼에 채울 데이터를 다 불러왔는지 (등록 화면은 바로 true)
  const [error, setError] = useState('');

  // 폼 입력값들을 각각 state 로 기억한다
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [inputDesc, setInputDesc] = useState('');
  const [outputDesc, setOutputDesc] = useState('');
  const [difficultyId, setDifficultyId] = useState(1);
  const [timeLimitMs, setTimeLimitMs] = useState(1000);
  const [tagIds, setTagIds] = useState([]); // 선택한 태그 번호들
  const [testCases, setTestCases] = useState([emptyCase()]); // 테스트케이스 목록

  // 처음 한 번: 난이도/태그 선택지를 가져오고, 수정 화면이면 기존 문제 내용도 가져와 폼에 채운다
  useEffect(() => {
    api
      .get('/meta')
      .then(setMeta)
      .catch((e) => setError(e.message));

    if (isEdit) {
      api
        .get(`/admin/problems/${id}`)
        .then((p) => {
          setTitle(p.title);
          setDescription(p.description);
          setInputDesc(p.inputDesc);
          setOutputDesc(p.outputDesc);
          setDifficultyId(p.difficultyId);
          setTimeLimitMs(p.timeLimitMs);
          setTagIds(p.tagIds);
          setTestCases(p.testCases);
          setLoaded(true);
        })
        .catch((e) => setError(e.message));
    }
  }, [id, isEdit]);

  // 태그 체크박스를 누를 때: 이미 선택했으면 빼고, 아니면 추가한다
  const toggleTag = (tagId) => {
    if (tagIds.includes(tagId)) {
      setTagIds(tagIds.filter((t) => t !== tagId));
    } else {
      setTagIds([...tagIds, tagId]);
    }
  };

  // 테스트케이스의 칸 하나만 바꾼다 (index 번째 케이스의 field 값을 value 로)
  const changeCase = (index, field, value) => {
    setTestCases(testCases.map((c, i) => (i === index ? { ...c, [field]: value } : c)));
  };

  // "등록/수정" 버튼을 눌렀을 때
  const onSubmit = async (e) => {
    e.preventDefault(); // 폼 제출 시 새로고침 방지
    setError('');

    // 서버가 기대하는 모양으로 묶는다 (숫자 칸은 글자로 들어오므로 Number 로 바꾼다)
    const body = {
      title,
      description,
      inputDesc,
      outputDesc,
      difficultyId: Number(difficultyId),
      timeLimitMs: Number(timeLimitMs),
      tagIds,
      testCases,
    };

    try {
      if (isEdit) {
        await api.put(`/admin/problems/${id}`, body); // 수정(Update)
      } else {
        await api.post('/admin/problems', body); // 등록(Create)
      }
      navigate('/admin'); // 성공하면 관리자 목록으로
    } catch (err) {
      setError(err.message);
      window.scrollTo(0, 0); // 에러 메시지가 보이도록 맨 위로
    }
  };

  if (!meta || !loaded) return error ? <p className="error">{error}</p> : <p>불러오는 중...</p>;

  return (
    <form className="admin-form" onSubmit={onSubmit}>
      <h2>{isEdit ? `문제 수정 (#${id})` : '새 문제 등록'}</h2>
      {error && <p className="error">{error}</p>}

      <section className="card">
        <label>
          제목
          <input value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          문제 설명
          <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <label>
          입력 형식
          <textarea rows={2} value={inputDesc} onChange={(e) => setInputDesc(e.target.value)} />
        </label>
        <label>
          출력 형식
          <textarea rows={2} value={outputDesc} onChange={(e) => setOutputDesc(e.target.value)} />
        </label>

        <div className="row">
          <label>
            난이도
            <select value={difficultyId} onChange={(e) => setDifficultyId(e.target.value)}>
              {meta.difficulties.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            시간 제한 (밀리초)
            <input
              type="number"
              value={timeLimitMs}
              onChange={(e) => setTimeLimitMs(e.target.value)}
            />
          </label>
        </div>

        <div>
          태그
          <div className="tag-pick">
            {meta.tags.map((t) => (
              <label key={t.id} className="check">
                <input
                  type="checkbox"
                  checked={tagIds.includes(t.id)}
                  onChange={() => toggleTag(t.id)}
                />
                {t.name}
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="card">
        <h3>테스트케이스</h3>
        <p className="muted">
          "예제 공개"를 체크한 케이스는 문제 화면에 예제로 보이고, 나머지는 채점에만 쓰입니다.
        </p>

        {testCases.map((c, i) => (
          <div className="case" key={i}>
            <div className="case-head">
              <strong>{i + 1}번</strong>
              <label className="check">
                <input
                  type="checkbox"
                  checked={c.isSample}
                  onChange={(e) => changeCase(i, 'isSample', e.target.checked)}
                />
                예제 공개
              </label>
              {/* 최소 1개는 남겨야 하므로 케이스가 2개 이상일 때만 삭제 버튼을 보여 준다 */}
              {testCases.length > 1 && (
                <button
                  type="button"
                  className="danger"
                  onClick={() => setTestCases(testCases.filter((_, idx) => idx !== i))}
                >
                  삭제
                </button>
              )}
            </div>
            <div className="row">
              <label>
                입력
                <textarea
                  rows={3}
                  value={c.input}
                  onChange={(e) => changeCase(i, 'input', e.target.value)}
                />
              </label>
              <label>
                정답 출력
                <textarea
                  rows={3}
                  value={c.expected}
                  onChange={(e) => changeCase(i, 'expected', e.target.value)}
                />
              </label>
            </div>
          </div>
        ))}

        <button type="button" onClick={() => setTestCases([...testCases, emptyCase()])}>
          + 테스트케이스 추가
        </button>
      </section>

      <p>
        <button type="submit">{isEdit ? '수정하기' : '등록하기'}</button>{' '}
        <Link to="/admin">취소</Link>
      </p>
    </form>
  );
}
