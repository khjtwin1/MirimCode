// 제출 내역 API (/api/submissions/...) : 내가 제출한 기록만 조회/삭제할 수 있다
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth } from '../middleware.js';

const router = Router();

// 이 파일의 모든 API 는 로그인이 필요하다 (router.use = 아래 모든 라우트에 미들웨어 적용)
router.use(requireAuth);

// GET /api/submissions : 내 제출 내역 (최신순, 최대 100개)
// 선택: ?problemId=3 을 붙이면 그 문제의 제출만 보여 준다
router.get('/', function (req, res) {
  const userId = res.locals.userId;
  const problemId = Number(req.query.problemId); // 없으면 NaN

  // 기본 조건은 "내 제출"(user_id). problemId 가 있으면 조건을 하나 더 붙인다
  const params = [userId];
  let extra = '';

  if (problemId) {
    extra = 'AND s.problem_id = ?';
    params.push(problemId);
  }

  // submissions 에 문제(problems), 언어(languages), 결과(verdicts)를 JOIN 해서 이름/라벨까지 함께 가져온다
  // (코드 본문은 크기 때문에 목록에서는 가져오지 않고, 아래 상세 API 에서 따로 가져온다)
  const sql = `
    SELECT s.id, s.problem_id, p.title AS problem_title, l.name AS language,
           v.code AS verdict_code, v.label AS verdict_label, s.runtime_ms, s.created_at
    FROM submissions s
    JOIN problems p  ON p.id = s.problem_id
    JOIN languages l ON l.id = s.language_id
    JOIN verdicts v  ON v.id = s.verdict_id
    WHERE s.user_id = ? ${extra}
    ORDER BY s.id DESC
    LIMIT 100
  `;

  db.query(sql, params, function (err, rows) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '제출 내역을 불러오지 못했습니다.' });
    }

    // DB 컬럼명(snake_case)을 프론트에서 쓰는 이름(camelCase)으로 바꿔서 보낸다
    const list = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      list.push({
        id: r.id,
        problemId: r.problem_id,
        problemTitle: r.problem_title,
        language: r.language,
        verdictCode: r.verdict_code,
        verdictLabel: r.verdict_label,
        runtimeMs: r.runtime_ms,
        createdAt: r.created_at,
      });
    }

    res.json(list);
  });
});

// GET /api/submissions/:id : 제출한 코드 보기 (본인 것만)
router.get('/:id', function (req, res) {
  const userId = res.locals.userId;

  // WHERE 에 user_id 조건도 함께 넣어서, 남의 제출 번호를 입력해도 조회되지 않게 막는다
  const sql = 'SELECT id, code FROM submissions WHERE id = ? AND user_id = ?';

  db.query(sql, [Number(req.params.id), userId], function (err, rows) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '제출 내역을 불러오지 못했습니다.' });
    }

    if (rows.length === 0) {
      return res.status(404).json({ message: '제출 내역을 찾을 수 없습니다.' });
    }

    res.json({ id: rows[0].id, code: rows[0].code });
  });
});

// DELETE /api/submissions/:id : 내 제출 기록 삭제 (본인 것만)
router.delete('/:id', function (req, res) {
  const userId = res.locals.userId;

  // WHERE 에 user_id 조건도 함께 넣어서, 남의 제출 번호를 보내도 지워지지 않게 막는다
  const sql = 'DELETE FROM submissions WHERE id = ? AND user_id = ?';

  db.query(sql, [Number(req.params.id), userId], function (err, result) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '제출 기록을 삭제하지 못했습니다.' });
    }

    // result.affectedRows = 실제로 지워진 행 수. 0 이면 없는 번호이거나 남의 제출이라는 뜻
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: '제출 내역을 찾을 수 없습니다.' });
    }

    res.json({ message: '삭제했습니다.' });
  });
});

export default router;
