// 문제 관련 API (/api/problems/...) : 문제 목록, 문제 상세, 코드 제출(채점)
import { Router } from 'express';
import { db } from '../db.js';
import { judge } from '../judge.js';
import { optionalAuth, requireAuth } from '../middleware.js';

const router = Router();

// GET /api/problems : 문제 목록 (난이도/태그/제목 검색 필터)
// 로그인 안 해도 볼 수 있고(optionalAuth), 로그인했다면 "내가 푼 문제" 표시(solved)도 함께 보내 준다
router.get('/', optionalAuth, function (req, res) {
  const userId = res.locals.userId; // 로그인 안 했으면 0

  // 주소 뒤의 ?difficulty=1&tag=2&q=합 같은 값. 없으면 NaN/빈 문자열이 되어 필터를 적용하지 않는다
  const difficulty = Number(req.query.difficulty);
  const tag = Number(req.query.tag);
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  // 선택된 필터만 WHERE 조건에 추가한다 (params 는 ? 자리에 들어갈 값들, 첫 번째 ? 는 userId)
  const where = [];
  const params = [userId];

  if (difficulty) {
    where.push('p.difficulty_id = ?');
    params.push(difficulty);
  }

  if (tag) {
    // 문제-태그 연결 테이블(problem_tags)에 해당 태그가 있는 문제만
    where.push('EXISTS (SELECT 1 FROM problem_tags x WHERE x.problem_id = p.id AND x.tag_id = ?)');
    params.push(tag);
  }

  if (q) {
    where.push('p.title LIKE ?'); // 제목에 검색어가 포함된 문제
    params.push('%' + q + '%');
  }

  // 조건이 하나라도 있으면 "WHERE 조건1 AND 조건2", 없으면 빈 글자
  let whereSql = '';
  if (where.length > 0) {
    whereSql = 'WHERE ' + where.join(' AND ');
  }

  // problems 에 난이도(difficulties), 태그(problem_tags, tags)를 JOIN 해서 한 번에 가져온다
  // - GROUP_CONCAT: 한 문제의 태그 여러 개를 "구현,수학" 처럼 한 줄로 합친다
  // - solved: 내가 이 문제에 정답(AC) 제출을 한 적이 있으면 1, 없으면 0
  const sql = `
    SELECT p.id, p.title, d.id AS difficultyId, d.name AS difficulty,
           GROUP_CONCAT(DISTINCT t.name ORDER BY t.name SEPARATOR ',') AS tags,
           EXISTS (
             SELECT 1 FROM submissions s
             JOIN verdicts v ON v.id = s.verdict_id
             WHERE s.user_id = ? AND s.problem_id = p.id AND v.code = 'AC'
           ) AS solved
    FROM problems p
    JOIN difficulties d ON d.id = p.difficulty_id
    LEFT JOIN problem_tags pt ON pt.problem_id = p.id
    LEFT JOIN tags t ON t.id = pt.tag_id
    ${whereSql}
    GROUP BY p.id, d.id, d.name
    ORDER BY p.id
  `;

  db.query(sql, params, function (err, rows) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '문제 목록을 불러오지 못했습니다.' });
    }

    // DB 결과를 프론트가 쓰기 편한 모양으로 바꿔서 보낸다 ("구현,수학" -> ['구현','수학'])
    const list = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      list.push({
        id: r.id,
        title: r.title,
        difficultyId: r.difficultyId,
        difficulty: r.difficulty,
        tags: r.tags ? r.tags.split(',') : [],
        solved: r.solved === 1, // 1 이면 true, 0 이면 false
      });
    }

    res.json(list);
  });
});

// GET /api/problems/:id : 문제 상세 (설명 + 태그 + 공개 예제)
// 숨겨진 테스트케이스(is_sample = 0)는 정답이 노출되면 안 되므로 절대 보내지 않는다
router.get('/:id', function (req, res) {
  const id = Number(req.params.id); // 주소의 :id

  // 1) 문제 기본 정보
  const problemSql = `
    SELECT p.id, p.title, p.description, p.input_desc, p.output_desc, p.time_limit_ms,
           d.name AS difficulty
    FROM problems p
    JOIN difficulties d ON d.id = p.difficulty_id
    WHERE p.id = ?
  `;

  db.query(problemSql, [id], function (err, problems) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '문제를 불러오지 못했습니다.' });
    }

    if (problems.length === 0) {
      return res.status(404).json({ message: '존재하지 않는 문제입니다.' });
    }

    const p = problems[0];

    // 2) 이 문제의 태그 목록
    const tagSql = `
      SELECT t.name
      FROM problem_tags pt
      JOIN tags t ON t.id = pt.tag_id
      WHERE pt.problem_id = ?
      ORDER BY t.name
    `;

    db.query(tagSql, [id], function (err2, tagRows) {
      if (err2) {
        console.log(err2);
        return res.status(500).json({ message: '문제를 불러오지 못했습니다.' });
      }

      // 3) 공개 예제(is_sample = 1)만 가져온다
      const sampleSql = `
        SELECT input_data, expected_output
        FROM test_cases
        WHERE problem_id = ? AND is_sample = 1
        ORDER BY id
      `;

      db.query(sampleSql, [id], function (err3, sampleRows) {
        if (err3) {
          console.log(err3);
          return res.status(500).json({ message: '문제를 불러오지 못했습니다.' });
        }

        // 태그 이름만 모은 배열: [{name:'수학'}, ...] -> ['수학', ...]
        const tags = [];
        for (let i = 0; i < tagRows.length; i++) {
          tags.push(tagRows[i].name);
        }

        // 예제 입력/출력 배열
        const samples = [];
        for (let i = 0; i < sampleRows.length; i++) {
          samples.push({ input: sampleRows[i].input_data, output: sampleRows[i].expected_output });
        }

        res.json({
          id: p.id,
          title: p.title,
          description: p.description,
          inputDesc: p.input_desc,
          outputDesc: p.output_desc,
          timeLimitMs: p.time_limit_ms,
          difficulty: p.difficulty,
          tags: tags,
          samples: samples,
        });
      });
    });
  });
});

// POST /api/problems/:id/submissions : 코드 제출 + 채점 (로그인 필수)
// 순서: 입력 검사 -> 문제/언어/테스트케이스 조회 -> Judge0 로 채점 -> 결과 종류 찾기 -> 제출 기록 저장 -> 응답
router.post('/:id/submissions', requireAuth, function (req, res) {
  const userId = res.locals.userId; // requireAuth 가 토큰에서 꺼내 둔 사용자 id
  const problemId = Number(req.params.id);
  const languageId = req.body.languageId;
  const code = req.body.code;

  // 1) 입력값 검사
  if (typeof languageId !== 'number' || typeof code !== 'string' || code.trim() === '') {
    return res.status(400).json({ message: '언어와 코드를 입력해주세요.' });
  }

  if (code.length > 20000) {
    return res.status(400).json({ message: '코드가 너무 깁니다. (최대 20000자)' });
  }

  // 2-1) 문제가 있는지 확인하고 시간 제한을 가져온다
  db.query(
    'SELECT id, time_limit_ms FROM problems WHERE id = ?',
    [problemId],
    function (err, problems) {
      if (err) {
        console.log(err);
        return res.status(500).json({ message: '제출에 실패했습니다.' });
      }

      if (problems.length === 0) {
        return res.status(404).json({ message: '존재하지 않는 문제입니다.' });
      }

      // 2-2) 언어가 있는지 확인하고 Judge0 언어 번호를 가져온다
      db.query(
        'SELECT id, judge0_id FROM languages WHERE id = ?',
        [languageId],
        function (err2, languages) {
          if (err2) {
            console.log(err2);
            return res.status(500).json({ message: '제출에 실패했습니다.' });
          }

          if (languages.length === 0) {
            return res.status(400).json({ message: '지원하지 않는 언어입니다.' });
          }

          // 2-3) 채점에 쓸 테스트케이스 전체(공개 + 숨김)를 가져온다
          const caseSql =
            'SELECT input_data, expected_output FROM test_cases WHERE problem_id = ? ORDER BY id';

          db.query(caseSql, [problemId], function (err3, caseRows) {
            if (err3) {
              console.log(err3);
              return res.status(500).json({ message: '제출에 실패했습니다.' });
            }

            // judge.js 가 쓰는 모양({ input, expected })으로 바꾼다
            const cases = [];
            for (let i = 0; i < caseRows.length; i++) {
              cases.push({ input: caseRows[i].input_data, expected: caseRows[i].expected_output });
            }

            // 3) Judge0 로 채점한다 (judge.js). 끝나면 아래 함수가 실행된다
            const judgeRequest = {
              judge0LanguageId: languages[0].judge0_id,
              code: code,
              timeLimitMs: problems[0].time_limit_ms,
              cases: cases,
            };

            judge(judgeRequest, function (judgeErr, result) {
              // 채점 요청 자체가 실패하면 502(외부 서버 오류)로 알려 준다
              if (judgeErr || !result) {
                console.log(judgeErr);
                return res.status(502).json({
                  message:
                    '채점(Judge0) 요청에 실패했습니다. server/.env 의 JUDGE0 설정과 API 키를 확인해주세요.',
                });
              }

              // 4) 채점 결과 코드(AC 등)에 해당하는 verdicts 테이블의 행을 찾는다
              db.query(
                'SELECT id, code, label FROM verdicts WHERE code = ?',
                [result.verdict],
                function (err4, verdicts) {
                  if (err4 || verdicts.length === 0) {
                    console.log(err4);
                    return res.status(500).json({ message: '제출에 실패했습니다.' });
                  }

                  const verdict = verdicts[0];

                  // 5) 제출 기록을 submissions 테이블에 저장
                  const insertSql = `
              INSERT INTO submissions (user_id, problem_id, language_id, verdict_id, code, runtime_ms)
              VALUES (?, ?, ?, ?, ?, ?)
            `;
                  const values = [
                    userId,
                    problemId,
                    languageId,
                    verdict.id,
                    code,
                    result.runtimeMs,
                  ];

                  db.query(insertSql, values, function (err5, inserted) {
                    if (err5) {
                      console.log(err5);
                      return res.status(500).json({ message: '제출에 실패했습니다.' });
                    }

                    // 6) 프론트에 채점 결과를 돌려준다
                    res.status(201).json({
                      id: inserted.insertId,
                      verdictCode: verdict.code,
                      verdictLabel: verdict.label,
                      runtimeMs: result.runtimeMs,
                      message: result.message,
                    });
                  });
                },
              );
            });
          });
        },
      );
    },
  );
});

export default router;
