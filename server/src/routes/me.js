// 마이페이지 API (로그인 필수)
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { requireAuth } from '../middleware.js';

const router = Router();

router.get('/', requireAuth, function (req, res) {
  const userId = res.locals.userId;

  // users 와 submissions, verdicts 를 JOIN 해서 내 정보와 제출 통계를 한 번에 가져옴
  // LEFT JOIN : 제출이 하나도 없는 회원도 결과에 나오도록 함 (그때 s.id 는 NULL 이라 COUNT 가 0)
  // SUM(v.code = 'AC') : 조건이 참이면 1, 거짓이면 0 이므로 합계 = 정답 개수
  // COALESCE(..., 0) : 제출이 없어서 결과가 NULL 이면 0 으로 바꿔 줌
  // GROUP BY : 회원 한 명당 한 줄로 묶음
  const profileSql = `
    SELECT u.id, u.student_no, u.name, u.created_at,
           COUNT(s.id) AS total,
           COALESCE(SUM(v.code = 'AC'), 0) AS accepted
    FROM users u
    LEFT JOIN submissions s ON s.user_id = u.id
    LEFT JOIN verdicts v ON v.id = s.verdict_id
    WHERE u.id = ?
    GROUP BY u.id, u.student_no, u.name, u.created_at
  `;

  db.query(profileSql, [userId], function (err, users) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '정보를 불러오지 못했습니다.' });
    }

    if (users.length === 0) {
      return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    }

    // 정답(AC)을 받은 문제 목록. 같은 문제를 여러 번 맞혀도 한 번만 나오도록 DISTINCT 사용
    const solvedSql = `
      SELECT DISTINCT p.id, p.title, d.name AS difficulty
      FROM submissions s
      JOIN verdicts v ON v.id = s.verdict_id
      JOIN problems p ON p.id = s.problem_id
      JOIN difficulties d ON d.id = p.difficulty_id
      WHERE s.user_id = ? AND v.code = 'AC'
      ORDER BY p.id
    `;

    db.query(solvedSql, [userId], function (err2, solved) {
      if (err2) {
        console.log(err2);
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
          totalSubmissions: Number(user.total),
          acceptedSubmissions: Number(user.accepted),
          solvedCount: solved.length,
        },
        solved: solved,
      });
    });
  });
});

// PUT /api/me/password : 비밀번호 변경 (현재 비밀번호를 먼저 확인함)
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

  db.query('SELECT password_hash FROM users WHERE id = ?', [userId], function (err, rows) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '비밀번호를 변경하지 못했습니다.' });
    }
    if (rows.length === 0) {
      return res.status(404).json({ message: '사용자를 찾을 수 없습니다.' });
    }

    // 입력한 현재 비밀번호가 맞는지 확인 (남이 로그인된 내 컴퓨터에서 몰래 바꾸는 것을 막음)
    if (!bcrypt.compareSync(currentPassword, rows[0].password_hash)) {
      return res.status(401).json({ message: '현재 비밀번호가 올바르지 않습니다.' });
    }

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

// DELETE /api/me : 회원 탈퇴 (비밀번호를 한 번 더 확인함)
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

    // DELETE: 행을 지움. submissions 테이블의 user_id 는 ON DELETE CASCADE 로 걸려 있어서
    // 이 회원이 낸 제출 기록도 DB 가 알아서 함께 지움 (db/mirimcode.sql 참고)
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
