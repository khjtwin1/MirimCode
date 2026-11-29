// 관리자 API (/api/admin/...) : 문제 등록 / 조회 / 수정 / 삭제 (관리자만 사용 가능)
//   GET    /api/admin/problems      : 문제 목록 (테스트케이스 수, 제출 수 포함)   (R)
//   GET    /api/admin/problems/:id  : 문제 1개 (숨김 테스트케이스까지 전부)       (R)
//   POST   /api/admin/problems      : 문제 등록                                    (C)
//   PUT    /api/admin/problems/:id  : 문제 수정                                    (U)
//   DELETE /api/admin/problems/:id  : 문제 삭제                                    (D)
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireAdmin } from '../middleware.js';

const router = Router();

// 이 파일의 모든 API 는 "로그인" -> "관리자" 순서로 두 번 확인한다
router.use(requireAuth, requireAdmin);

// 프론트가 보낸 문제 입력값을 검사하는 함수. 문제가 있으면 에러 메시지(글자), 괜찮으면 빈 글자('')를 돌려준다
function checkProblem(body) {
  if (typeof body.title !== 'string' || body.title.trim() === '' || body.title.trim().length > 100) {
    return '제목은 1~100자로 입력해주세요.';
  }
  if (typeof body.description !== 'string' || body.description.trim() === '') {
    return '문제 설명을 입력해주세요.';
  }
  if (typeof body.inputDesc !== 'string' || body.inputDesc.trim() === '') {
    return '입력 형식을 입력해주세요.';
  }
  if (typeof body.outputDesc !== 'string' || body.outputDesc.trim() === '') {
    return '출력 형식을 입력해주세요.';
  }
  if (!Number.isInteger(body.difficultyId)) {
    return '난이도를 선택해주세요.';
  }
  if (!Number.isInteger(body.timeLimitMs) || body.timeLimitMs < 100 || body.timeLimitMs > 10000) {
    return '시간 제한은 100~10000(밀리초) 사이로 입력해주세요.';
  }
  if (!Array.isArray(body.tagIds)) {
    return '태그 정보가 올바르지 않습니다.';
  }
  for (let i = 0; i < body.tagIds.length; i++) {
    if (!Number.isInteger(body.tagIds[i])) {
      return '태그 정보가 올바르지 않습니다.';
    }
  }
  if (!Array.isArray(body.testCases) || body.testCases.length === 0 || body.testCases.length > 50) {
    return '테스트케이스는 1~50개를 입력해주세요.';
  }
  for (let i = 0; i < body.testCases.length; i++) {
    const c = body.testCases[i];
    // 입력은 비어 있어도 되지만(입력이 없는 문제), 정답 출력은 꼭 있어야 한다
    if (typeof c.input !== 'string' || typeof c.expected !== 'string' || c.expected.trim() === '') {
      return (i + 1) + '번 테스트케이스의 정답 출력을 입력해주세요.';
    }
  }
  return '';
}

// 문제를 저장할 때 DB 에 에러가 나면 지금까지 한 일을 모두 취소(rollback)하고 에러 응답을 보낸다
// conn = 트랜잭션 중인 DB 연결. 쓰고 나면 release 로 연결을 풀(pool)에 돌려줘야 한다
function fail(conn, res, err, status, message) {
  console.log(err);
  conn.rollback(function () {
    conn.release();
    res.status(status).json({ message: message });
  });
}

// 문제에 딸린 태그 연결(problem_tags)과 테스트케이스(test_cases)를 INSERT 한다 (등록/수정에서 같이 사용)
// "VALUES ?" 에 [[...], [...]] 처럼 배열의 배열을 넘기면 여러 행이 한 번에 INSERT 된다
function insertChildren(conn, problemId, body, done) {
  // 1) 태그 연결 (태그를 하나도 안 골랐으면 건너뛴다)
  const tagRows = [];
  for (let i = 0; i < body.tagIds.length; i++) {
    tagRows.push([problemId, body.tagIds[i]]);
  }

  // 2) 테스트케이스
  const caseRows = [];
  for (let i = 0; i < body.testCases.length; i++) {
    const c = body.testCases[i];
    caseRows.push([problemId, c.input, c.expected.trim(), c.isSample ? 1 : 0]);
  }

  const insertCases = function () {
    conn.query(
      'INSERT INTO test_cases (problem_id, input_data, expected_output, is_sample) VALUES ?',
      [caseRows],
      done,
    );
  };

  if (tagRows.length === 0) {
    return insertCases();
  }

  conn.query('INSERT INTO problem_tags (problem_id, tag_id) VALUES ?', [tagRows], function (err) {
    if (err) {
      return done(err);
    }
    insertCases();
  });
}

// GET /api/admin/problems : 관리용 문제 목록
router.get('/problems', function (req, res) {
  // 서브쿼리(SELECT 안의 SELECT)로 문제마다 테스트케이스 수와 제출 수를 센다
  const sql = `
    SELECT p.id, p.title, d.name AS difficulty,
           (SELECT COUNT(*) FROM test_cases t WHERE t.problem_id = p.id) AS testCaseCount,
           (SELECT COUNT(*) FROM submissions s WHERE s.problem_id = p.id) AS submissionCount
    FROM problems p
    JOIN difficulties d ON d.id = p.difficulty_id
    ORDER BY p.id
  `;

  db.query(sql, function (err, rows) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '문제 목록을 불러오지 못했습니다.' });
    }

    res.json(rows);
  });
});

// GET /api/admin/problems/:id : 수정 화면에 채울 문제 1개 (숨김 테스트케이스 포함)
router.get('/problems/:id', function (req, res) {
  const id = Number(req.params.id);

  db.query('SELECT * FROM problems WHERE id = ?', [id], function (err, problems) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '문제를 불러오지 못했습니다.' });
    }

    if (problems.length === 0) {
      return res.status(404).json({ message: '존재하지 않는 문제입니다.' });
    }

    db.query('SELECT tag_id FROM problem_tags WHERE problem_id = ?', [id], function (err2, tags) {
      if (err2) {
        console.log(err2);
        return res.status(500).json({ message: '문제를 불러오지 못했습니다.' });
      }

      const caseSql =
        'SELECT input_data, expected_output, is_sample FROM test_cases WHERE problem_id = ? ORDER BY id';

      db.query(caseSql, [id], function (err3, cases) {
        if (err3) {
          console.log(err3);
          return res.status(500).json({ message: '문제를 불러오지 못했습니다.' });
        }

        const p = problems[0];
        const tagIds = [];
        for (let i = 0; i < tags.length; i++) {
          tagIds.push(tags[i].tag_id);
        }

        const testCases = [];
        for (let i = 0; i < cases.length; i++) {
          testCases.push({
            input: cases[i].input_data,
            expected: cases[i].expected_output,
            isSample: cases[i].is_sample === 1,
          });
        }

        // DB 컬럼 이름(input_desc)을 프론트에서 쓰는 이름(inputDesc)으로 바꿔서 보낸다
        res.json({
          id: p.id,
          title: p.title,
          description: p.description,
          inputDesc: p.input_desc,
          outputDesc: p.output_desc,
          difficultyId: p.difficulty_id,
          timeLimitMs: p.time_limit_ms,
          tagIds: tagIds,
          testCases: testCases,
        });
      });
    });
  });
});

// POST /api/admin/problems : 문제 등록
// problems / problem_tags / test_cases 세 테이블에 나눠 저장하므로 "트랜잭션"으로 묶는다
// (전부 성공하면 commit 으로 확정, 하나라도 실패하면 rollback 으로 전부 취소 -> 반쪽짜리 문제가 남지 않는다)
router.post('/problems', function (req, res) {
  const message = checkProblem(req.body);
  if (message !== '') {
    return res.status(400).json({ message: message });
  }

  const b = req.body;

  db.getConnection(function (connErr, conn) {
    if (connErr) {
      console.log(connErr);
      return res.status(500).json({ message: '문제를 등록하지 못했습니다.' });
    }

    conn.beginTransaction(function (txErr) {
      if (txErr) {
        conn.release();
        return res.status(500).json({ message: '문제를 등록하지 못했습니다.' });
      }

      const sql = `
        INSERT INTO problems (title, description, input_desc, output_desc, difficulty_id, time_limit_ms)
        VALUES (?, ?, ?, ?, ?, ?)
      `;
      const values = [
        b.title.trim(),
        b.description,
        b.inputDesc,
        b.outputDesc,
        b.difficultyId,
        b.timeLimitMs,
      ];

      conn.query(sql, values, function (err, result) {
        if (err) {
          // 없는 난이도 번호를 보내면 외래키 오류가 나므로 400 으로 알려 준다
          return fail(conn, res, err, 400, '난이도를 확인해주세요.');
        }

        const problemId = result.insertId; // 방금 만들어진 문제 번호

        insertChildren(conn, problemId, b, function (err2) {
          if (err2) {
            return fail(conn, res, err2, 400, '태그 또는 테스트케이스를 확인해주세요.');
          }

          conn.commit(function (err3) {
            if (err3) {
              return fail(conn, res, err3, 500, '문제를 등록하지 못했습니다.');
            }

            conn.release();
            res.status(201).json({ id: problemId });
          });
        });
      });
    });
  });
});

// PUT /api/admin/problems/:id : 문제 수정
// 문제 본문은 UPDATE 하고, 태그 연결과 테스트케이스는 "전부 지우고 새로 넣는" 방식으로 바꾼다 (역시 트랜잭션)
router.put('/problems/:id', function (req, res) {
  const id = Number(req.params.id);
  const message = checkProblem(req.body);
  if (message !== '') {
    return res.status(400).json({ message: message });
  }

  const b = req.body;

  db.getConnection(function (connErr, conn) {
    if (connErr) {
      console.log(connErr);
      return res.status(500).json({ message: '문제를 수정하지 못했습니다.' });
    }

    conn.beginTransaction(function (txErr) {
      if (txErr) {
        conn.release();
        return res.status(500).json({ message: '문제를 수정하지 못했습니다.' });
      }

      // WHERE id = ? 가 없으면 모든 문제가 바뀌므로 꼭 필요하다
      const sql = `
        UPDATE problems
        SET title = ?, description = ?, input_desc = ?, output_desc = ?, difficulty_id = ?, time_limit_ms = ?
        WHERE id = ?
      `;
      const values = [
        b.title.trim(),
        b.description,
        b.inputDesc,
        b.outputDesc,
        b.difficultyId,
        b.timeLimitMs,
        id,
      ];

      conn.query(sql, values, function (err, result) {
        if (err) {
          return fail(conn, res, err, 400, '난이도를 확인해주세요.');
        }

        // affectedRows 가 0 이면 그 번호의 문제가 없다는 뜻
        if (result.affectedRows === 0) {
          return fail(conn, res, 'no problem', 404, '존재하지 않는 문제입니다.');
        }

        // 기존 태그 연결을 지우고
        conn.query('DELETE FROM problem_tags WHERE problem_id = ?', [id], function (err2) {
          if (err2) {
            return fail(conn, res, err2, 500, '문제를 수정하지 못했습니다.');
          }

          // 기존 테스트케이스를 지우고
          conn.query('DELETE FROM test_cases WHERE problem_id = ?', [id], function (err3) {
            if (err3) {
              return fail(conn, res, err3, 500, '문제를 수정하지 못했습니다.');
            }

            // 새로 입력한 태그와 테스트케이스를 넣는다
            insertChildren(conn, id, b, function (err4) {
              if (err4) {
                return fail(conn, res, err4, 400, '태그 또는 테스트케이스를 확인해주세요.');
              }

              conn.commit(function (err5) {
                if (err5) {
                  return fail(conn, res, err5, 500, '문제를 수정하지 못했습니다.');
                }

                conn.release();
                res.json({ id: id });
              });
            });
          });
        });
      });
    });
  });
});

// DELETE /api/admin/problems/:id : 문제 삭제
// problem_tags, test_cases, submissions 는 problem_id 외래키에 ON DELETE CASCADE 가 걸려 있어서
// 이 문제에 딸린 태그 연결, 테스트케이스, 제출 기록도 DB 가 알아서 함께 지운다
router.delete('/problems/:id', function (req, res) {
  db.query('DELETE FROM problems WHERE id = ?', [Number(req.params.id)], function (err, result) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '문제를 삭제하지 못했습니다.' });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: '존재하지 않는 문제입니다.' });
    }

    res.json({ message: '삭제했습니다.' });
  });
});

export default router;
