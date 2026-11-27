// 마이페이지 API (로그인 필수)
//   GET    /api/me          : 내 정보 + 풀이 통계 + 푼 문제 목록   (R 조회)
//   PUT    /api/me          : 이름 수정                            (U 수정)
//   PUT    /api/me/password : 비밀번호 변경                        (U 수정)
//   DELETE /api/me          : 회원 탈퇴                            (D 삭제)
import { Router } from 'express';
import bcrypt from 'bcryptjs'; // 비밀번호 암호화/비교 라이브러리
import { db } from '../db.js';
import { requireAuth } from '../middleware.js';

const router = Router();

router.get('/', requireAuth, function (req, res) {
  const userId = res.locals.userId; // requireAuth 가 토큰에서 꺼내 둔 사용자 id

  // 1) 내 기본 정보
  const userSql = 'SELECT id, student_no, name, created_at FROM users WHERE id = ?';

  db.query(userSql, [userId], function (err, users) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '정보를 불러오지 못했습니다.' });
    }

    if (users.length === 0) {
      return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    }

    // 2) 통계: 전체 제출 수(COUNT)와 정답 제출 수
    //    SUM(v.code = 'AC') : 조건이 참이면 1, 거짓이면 0 이므로 합계 = 정답 개수
    //    COALESCE(..., 0) : 제출이 하나도 없어서 결과가 NULL 이면 0 으로 바꿔 준다
    const statSql = `
      SELECT COUNT(*) AS total,
             COALESCE(SUM(v.code = 'AC'), 0) AS accepted
      FROM submissions s
      JOIN verdicts v ON v.id = s.verdict_id
      WHERE s.user_id = ?
    `;

    db.query(statSql, [userId], function (err2, stats) {
      if (err2) {
        console.log(err2);
        return res.status(500).json({ message: '정보를 불러오지 못했습니다.' });
      }

      // 3) 정답(AC)을 받은 문제 목록. 같은 문제를 여러 번 맞혀도 한 번만 나오도록 DISTINCT 사용
      const solvedSql = `
        SELECT DISTINCT p.id, p.title, d.name AS difficulty
        FROM submissions s
        JOIN verdicts v ON v.id = s.verdict_id
        JOIN problems p ON p.id = s.problem_id
        JOIN difficulties d ON d.id = p.difficulty_id
        WHERE s.user_id = ? AND v.code = 'AC'
        ORDER BY p.id
      `;

      db.query(solvedSql, [userId], function (err3, solved) {
        if (err3) {
          console.log(err3);
          return res.status(500).json({ message: '정보를 불러오지 못했습니다.' });
        }

        const user = users[0];

        res.json({
          user: {
            id: user.id,
            studentNo: user.student_no,
            name: user.name,
            createdAt: user.created_at,
          },
          stats: {
            totalSubmissions: Number(stats[0].total),
            acceptedSubmissions: Number(stats[0].accepted),
            solvedCount: solved.length, // 푼 문제 수 = 위 3번 목록의 개수
          },
          solved: solved, // [{ id, title, difficulty }, ...] 모양 그대로 보낸다
        });
      });
    });
  });
});

// PUT /api/me : 이름 수정
router.put('/', requireAuth, function (req, res) {
  const userId = res.locals.userId;
  const name = req.body.name;

  // 이름이 글자가 아니거나 비어 있거나 너무 길면(DB 는 30자까지) 400(잘못된 요청)
  if (typeof name !== 'string' || name.trim() === '' || name.trim().length > 30) {
    return res.status(400).json({ message: '이름은 1~30자로 입력해주세요.' });
  }

  // UPDATE: 이미 있는 행의 값을 바꾼다. WHERE id = ? 를 빼먹으면 모든 회원의 이름이 바뀌므로 꼭 필요하다
  const sql = 'UPDATE users SET name = ? WHERE id = ?';

  db.query(sql, [name.trim(), userId], function (err) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '이름을 수정하지 못했습니다.' });
    }

    res.json({ name: name.trim() }); // 프론트가 화면에 바로 반영할 수 있도록 바뀐 이름을 돌려준다
  });
});

// PUT /api/me/password : 비밀번호 변경 (현재 비밀번호를 먼저 확인한다)
router.put('/password', requireAuth, function (req, res) {
  const userId = res.locals.userId;
  const currentPassword = req.body.currentPassword;
  const newPassword = req.body.newPassword;

  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    return res.status(400).json({ message: '현재 비밀번호와 새 비밀번호를 입력해주세요.' });
  }
  if (newPassword.length < 4) {
    return res.status(400).json({ message: '새 비밀번호는 4자 이상이어야 합니다.' });
  }

  // 1) 저장된 (암호화된) 비밀번호를 가져온다
  db.query('SELECT password_hash FROM users WHERE id = ?', [userId], function (err, rows) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '비밀번호를 변경하지 못했습니다.' });
    }
    if (rows.length === 0) {
      return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    }

    // 2) 입력한 현재 비밀번호가 맞는지 확인 (남이 로그인된 내 컴퓨터에서 몰래 바꾸는 것을 막는다)
    if (!bcrypt.compareSync(currentPassword, rows[0].password_hash)) {
      return res.status(401).json({ message: '현재 비밀번호가 올바르지 않습니다.' });
    }

    // 3) 새 비밀번호를 암호화해서 저장한다
    const newHash = bcrypt.hashSync(newPassword, 10);

    db.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, userId], function (err2) {
      if (err2) {
        console.log(err2);
        return res.status(500).json({ message: '비밀번호를 변경하지 못했습니다.' });
      }

      res.json({ message: '비밀번호를 변경했습니다.' });
    });
  });
});

// DELETE /api/me : 회원 탈퇴 (비밀번호를 한 번 더 확인한다)
router.delete('/', requireAuth, function (req, res) {
  const userId = res.locals.userId;
  const password = req.body.password;

  if (typeof password !== 'string') {
    return res.status(400).json({ message: '비밀번호를 입력해주세요.' });
  }

  db.query('SELECT password_hash FROM users WHERE id = ?', [userId], function (err, rows) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '회원 탈퇴에 실패했습니다.' });
    }
    if (rows.length === 0) {
      return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    }

    if (!bcrypt.compareSync(password, rows[0].password_hash)) {
      return res.status(401).json({ message: '비밀번호가 올바르지 않습니다.' });
    }

    // DELETE: 행을 지운다. submissions 테이블의 user_id 는 ON DELETE CASCADE 로 걸려 있어서
    // 이 회원이 낸 제출 기록도 DB 가 알아서 함께 지운다 (db/mirimcode.sql 참고)
    db.query('DELETE FROM users WHERE id = ?', [userId], function (err2) {
      if (err2) {
        console.log(err2);
        return res.status(500).json({ message: '회원 탈퇴에 실패했습니다.' });
      }

      res.json({ message: '회원 탈퇴가 완료되었습니다.' });
    });
  });
});

export default router;
