// 회원가입 / 로그인 API (/api/auth/...)
import { Router } from 'express';
import bcrypt from 'bcryptjs'; // 비밀번호를 암호화(해시)하는 라이브러리
import jwt from 'jsonwebtoken'; // 로그인 토큰(JWT)을 만드는 라이브러리
import { db } from '../db.js';
import { config } from '../config.js';

const router = Router();

// 사용자 id 를 담은 로그인 토큰을 만든다 (7일 동안 유효)
// 프론트는 이 토큰을 저장해 두고 이후 요청마다 보내서 "나는 로그인한 사람"임을 증명한다
function makeToken(userId) {
  return jwt.sign({ uid: userId }, config.jwtSecret, { expiresIn: '7d' });
}

// POST /api/auth/signup : 회원가입
router.post('/signup', function (req, res) {
  // 프론트가 보낸 값 꺼내기
  const studentNo = req.body.studentNo;
  const name = req.body.name;
  const password = req.body.password;

  // 1) 입력값 검사: 모두 글자(string)여야 하고 길이 조건을 만족해야 한다
  if (
    typeof studentNo !== 'string' ||
    typeof name !== 'string' ||
    typeof password !== 'string' ||
    studentNo.trim().length < 3 ||
    studentNo.trim().length > 20 ||
    name.trim().length < 1 ||
    name.trim().length > 30 ||
    password.length < 4
  ) {
    return res
      .status(400)
      .json({ message: '학번(3자 이상), 이름, 비밀번호(4자 이상)를 확인해주세요.' });
  }

  // 2) 이미 같은 학번으로 가입했는지 확인한다
  //    SQL 안의 ? 자리에는 [ ] 안의 값이 안전하게 들어간다 (SQL 인젝션 방지)
  const checkSql = 'SELECT id FROM users WHERE student_no = ?';

  db.query(checkSql, [studentNo.trim()], function (err, results) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '회원가입에 실패했습니다.' });
    }

    // 결과(results)는 찾은 행들의 배열이다. 1개 이상이면 이미 가입된 학번
    if (results.length > 0) {
      return res.status(409).json({ message: '이미 가입된 학번입니다.' });
    }

    // 3) 비밀번호는 원문 그대로 저장하지 않고 암호화(해시)해서 저장한다 (10 = 암호화 강도)
    const hash = bcrypt.hashSync(password, 10);

    const insertSql = 'INSERT INTO users (student_no, name, password_hash) VALUES (?, ?, ?)';

    db.query(insertSql, [studentNo.trim(), name.trim(), hash], function (err2, result) {
      if (err2) {
        console.log(err2);
        return res.status(500).json({ message: '회원가입에 실패했습니다.' });
      }

      // 4) 가입 성공 -> 바로 로그인된 상태가 되도록 토큰과 사용자 정보를 돌려준다
      //    result.insertId = 방금 만들어진 사용자의 id
      res.status(201).json({
        token: makeToken(result.insertId),
        user: { id: result.insertId, studentNo: studentNo.trim(), name: name.trim(), role: 'user' },
      });
    });
  });
});

// POST /api/auth/login : 로그인
router.post('/login', function (req, res) {
  const studentNo = req.body.studentNo;
  const password = req.body.password;

  if (typeof studentNo !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ message: '학번과 비밀번호를 입력해주세요.' });
  }

  // 학번으로 사용자를 찾는다
  const sql = 'SELECT id, student_no, name, password_hash, role FROM users WHERE student_no = ?';

  db.query(sql, [studentNo.trim()], function (err, results) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '로그인에 실패했습니다.' });
    }

    // 사용자가 없거나 비밀번호가 다르면 같은 메시지로 실패 처리
    // (학번이 있는지 없는지를 알려주지 않기 위해 메시지를 구분하지 않는다)
    if (results.length === 0) {
      return res.status(401).json({ message: '학번 또는 비밀번호가 올바르지 않습니다.' });
    }

    const user = results[0]; // 찾은 사용자 (학번은 중복이 없으므로 1명)

    // bcrypt.compareSync: 입력한 비밀번호를 같은 방식으로 암호화해서 저장된 값과 비교 (같으면 true)
    const isSame = bcrypt.compareSync(password, user.password_hash);

    if (!isSame) {
      return res.status(401).json({ message: '학번 또는 비밀번호가 올바르지 않습니다.' });
    }

    res.json({
      token: makeToken(user.id),
      user: { id: user.id, studentNo: user.student_no, name: user.name, role: user.role },
    });
  });
});

export default router;
