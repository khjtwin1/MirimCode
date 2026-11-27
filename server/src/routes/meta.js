// 메타 정보 API (GET /api/meta) : 문제 필터와 코드 에디터에 필요한 목록(난이도, 태그, 언어)을 한 번에 준다
import { Router } from 'express';
import { db } from '../db.js';

const router = Router();

router.get('/', function (req, res) {
  // 1) 난이도 목록
  db.query('SELECT id, name FROM difficulties ORDER BY id', function (err, difficulties) {
    if (err) {
      console.log(err);
      return res.status(500).json({ message: '목록을 불러오지 못했습니다.' });
    }

    // 2) 태그 목록 (이름순)
    db.query('SELECT id, name FROM tags ORDER BY name', function (err2, tags) {
      if (err2) {
        console.log(err2);
        return res.status(500).json({ message: '목록을 불러오지 못했습니다.' });
      }

      // 3) 언어 목록
      db.query('SELECT id, code, name FROM languages ORDER BY id', function (err3, languages) {
        if (err3) {
          console.log(err3);
          return res.status(500).json({ message: '목록을 불러오지 못했습니다.' });
        }

        // 세 결과를 하나로 묶어서 프론트에 보낸다
        res.json({ difficulties: difficulties, tags: tags, languages: languages });
      });
    });
  });
});

export default router;
