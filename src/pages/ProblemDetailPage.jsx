// 문제 상세 + 코드 제출 페이지 (/problems/:id)
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';

// 언어별로 코드 입력창에 처음 채워 둘 안내 코드 (키는 DB languages.code 값과 같음)
const STARTER = {
  c: '#include <stdio.h>\n\nint main(void) {\n    // 입력: scanf() / 출력: printf()\n    \n    return 0;\n}\n',
  java: 'import java.util.*;\n\n// 클래스 이름은 반드시 Main 이어야 합니다.\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in); // 입력\n        \n    }\n}\n',
  python: '# 입력은 input() 으로 받고, 결과는 print() 로 출력하세요.\n',
  javascript:
    "// 입력: require('fs').readFileSync(0, 'utf8') / 출력: console.log()\nconst input = require('fs').readFileSync(0, 'utf8').trim();\n",
};

export default function ProblemDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [problem, setProblem] = useState(null);
  const [meta, setMeta] = useState(null);
  const [languageId, setLanguageId] = useState(null);
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 문제 번호가 바뀌면 문제 내용과 언어 목록을 한 번에(Promise.all) 불러옴
  useEffect(() => {
    let ignore = false;
    Promise.all([api.get(`/problems/${id}`), api.get('/meta')])
      .then(([p, m]) => {
        if (ignore) return;
        setProblem(p);
        setMeta(m);
        setLanguageId(m.languages[0]?.id ?? null);
        setCode(STARTER[m.languages[0]?.code ?? ''] ?? '');
      })
      .catch((e) => {
        if (!ignore) setError(e.message);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  const changeLanguage = (newId) => {
    setLanguageId(newId);
    const lang = meta?.languages.find((l) => l.id === newId);
    // 아직 아무것도 안 쓴 상태(시작 코드 그대로)면 새 언어의 시작 코드로 바꿔 줌
    // (이미 코드를 작성했다면 내용이 사라지지 않도록 그대로 둠)
    const isUntouched = Object.values(STARTER).includes(code) || code === '';
    if (lang && isUntouched) setCode(STARTER[lang.code] ?? '');
  };

  // 코드 입력창에서 Tab 키를 누르면 포커스가 넘어가는 대신 공백 4칸을 넣어 줌
  const onKeyDown = (e) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const el = e.currentTarget;
    const { selectionStart, selectionEnd } = el;
    const next = code.slice(0, selectionStart) + '    ' + code.slice(selectionEnd);
    setCode(next);
    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = selectionStart + 4;
    });
  };

  const submit = async () => {
    if (languageId === null) return;
    setSubmitting(true);
    setError('');
    setResult(null);
    try {
      setResult(await api.post(`/problems/${id}/submissions`, { languageId, code }));
    } catch (e) {
      setError(e instanceof Error ? e.message : '제출에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  if (error && !problem) return <p className="error">{error}</p>;
  if (!problem || !meta) return <p>불러오는 중...</p>;

  return (
    <div>
      <h2>
        {problem.id}. {problem.title}
      </h2>
      <p className="muted">
        난이도 {problem.difficulty} · 시간 제한 {problem.timeLimitMs}ms · {problem.tags.join(', ')}
      </p>

      <section className="card">
        <h3>문제</h3>
        <p className="pre">{problem.description}</p>
        <h3>입력</h3>
        <p className="pre">{problem.inputDesc}</p>
        <h3>출력</h3>
        <p className="pre">{problem.outputDesc}</p>
        {/* 공개된 예제(is_sample=1)만 서버가 보내줌. 숨겨진 테스트케이스는 채점에만 사용 */}
        {problem.samples.map((s, i) => (
          <div key={i} className="samples">
            <div>
              <h4>예제 입력 {i + 1}</h4>
              <pre>{s.input}</pre>
            </div>
            <div>
              <h4>예제 출력 {i + 1}</h4>
              <pre>{s.output}</pre>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <h3>코드 제출</h3>
        <select value={languageId ?? ''} onChange={(e) => changeLanguage(Number(e.target.value))}>
          {meta.languages.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <textarea
          className="editor"
          spellCheck={false}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={onKeyDown}
          rows={14}
        />
        {user ? (
          <button onClick={submit} disabled={submitting}>
            {submitting ? '채점 중...' : '제출하기'}
          </button>
        ) : (
          <p>
            제출하려면 <Link to="/login">로그인</Link>이 필요합니다.
          </p>
        )}

        {error && <p className="error">{error}</p>}
        {/* 채점 결과: className 에 AC/WA/TLE/RE 를 붙여 결과별로 색을 다르게 함 */}
        {result && (
          <div className={`result ${result.verdictCode}`}>
            <strong>{result.verdictLabel}</strong> ({result.runtimeMs}ms)
            <pre>{result.message}</pre>
          </div>
        )}
      </section>
    </div>
  );
}
