// Judge0(코드 실행 API)를 이용해 제출 코드를 채점하는 파일.
// 흐름: 테스트케이스 전체를 Judge0 에 한 번에 제출(batch) -> 끝날 때까지 결과를 반복 조회(polling)
//       -> Judge0 의 결과를 우리 서비스의 결과(AC/WA/TLE/RE)로 바꿔서 돌려준다.
import { config } from './config.js';

// 채점 요청에 필요한 정보

// 채점 결과: 정답/오답/시간초과/런타임에러 중 하나 + 실행 시간 + 안내 메시지

// Judge0 가 돌려주는 결과 중 우리가 사용하는 부분

// Judge0 에는 글자를 base64 로 바꿔서 주고받는다 (줄바꿈/한글이 깨지는 것을 막기 위함)
const toBase64 = (text) => Buffer.from(text, 'utf8').toString('base64');
const fromBase64 = (text) => (text ? Buffer.from(text, 'base64').toString('utf8') : '');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)); // ms 만큼 기다리기

// Judge0 에 보낼 요청 헤더 만들기 (API 키 인증)
// - RapidAPI: x-rapidapi-key / x-rapidapi-host 헤더
// - 그 외 서비스: X-Auth-Token 헤더
function buildHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const { apiKey, apiHost } = config.judge0;
  if (apiKey && apiHost) {
    headers['x-rapidapi-key'] = apiKey;
    headers['x-rapidapi-host'] = apiHost;
  } else if (apiKey) {
    headers['X-Auth-Token'] = apiKey;
  }
  return headers;
}

// Judge0 API 를 호출하는 공통 함수. 실패(200번대가 아님)하면 에러를 던진다
async function judge0(path, init) {
  const res = await fetch(`${config.judge0.url}${path}`, { ...init, headers: buildHeaders() });
  if (!res.ok) throw new Error(`Judge0 ${res.status}: ${await res.text()}`);
  return await res.json();
}

// 1단계: 테스트케이스 전부를 한 번에 제출(batch)하고, 모두 끝날 때까지 결과를 반복해서 조회한다
async function runAll(req) {
  // 테스트케이스 하나당 제출 하나를 만들어 한꺼번에 보낸다. 응답으로 제출별 token(영수증 번호)을 받는다
  const created = await judge0('/submissions/batch?base64_encoded=true', {
    method: 'POST',
    body: JSON.stringify({
      submissions: req.cases.map((c) => ({
        language_id: req.judge0LanguageId,
        source_code: toBase64(req.code),
        stdin: toBase64(c.input), // 프로그램에 입력으로 넣어 줄 값
        expected_output: toBase64(c.expected), // 정답 (Judge0 가 실제 출력과 비교해서 판정)
        cpu_time_limit: req.timeLimitMs / 1000, // 시간 제한(초)
      })),
    }),
  });

  // token 들을 쉼표로 이어서 "이 제출들의 결과를 알려 달라"고 요청할 준비
  const tokens = created.map((c) => c.token).join(',');
  const fields = 'token,time,stderr,compile_output,message,status'; // 필요한 항목만 받기

  // 채점은 시간이 걸리므로 1초마다 결과를 확인한다 (최대 30번 = 30초)
  for (let attempt = 0; attempt < 30; attempt++) {
    await sleep(1000);
    const { submissions } = await judge0(
      `/submissions/batch?tokens=${tokens}&base64_encoded=true&fields=${fields}`,
    );
    // status.id: 1 = 대기 중, 2 = 실행 중, 3 이상 = 채점 끝
    if (submissions.every((s) => s.status.id > 2)) return submissions;
  }
  throw new Error('Judge0 채점 시간이 너무 오래 걸립니다.');
}

// 2단계: Judge0 결과를 우리 서비스의 판정(AC/WA/TLE/RE)으로 바꾼다
async function judgeAsync(req) {
  const results = await runAll(req);
  let maxRuntimeMs = 0; // 모든 테스트케이스 중 가장 오래 걸린 시간

  // 테스트케이스를 순서대로 확인하다가, 처음으로 실패한 케이스에서 바로 결과를 돌려준다
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const runtimeMs = Math.round(Number(r.time ?? 0) * 1000); // 초 -> 밀리초
    maxRuntimeMs = Math.max(maxRuntimeMs, runtimeMs);
    const no = i + 1; // 몇 번째 테스트케이스인지 (사용자에게 알려 줄 때 사용)

    switch (r.status.id) {
      case 3: // Accepted(통과) -> 다음 테스트케이스 확인
        break;
      case 4: // Wrong Answer(오답)
        return { verdict: 'WA', runtimeMs, message: `${no}번 테스트케이스에서 오답` };
      case 5: // Time Limit Exceeded(시간 초과)
        return {
          verdict: 'TLE',
          runtimeMs: req.timeLimitMs,
          message: `${no}번 테스트케이스에서 시간 초과`,
        };
      case 13: // Internal Error(Judge0 내부 오류)
      case 14: // Exec Format Error
        // 학생의 잘못이 아니므로 오답 처리하지 않고 에러를 던진다 (화면에는 "채점 요청 실패"로 표시)
        throw new Error(`Judge0 내부 오류: ${r.status.description}`);
      default: {
        // 그 밖의 경우(6 = 컴파일 에러, 7~12 = 런타임 에러)는 모두 RE 로 처리하고 에러 내용을 보여 준다
        const detail =
          fromBase64(r.compile_output) || fromBase64(r.stderr) || fromBase64(r.message);
        return {
          verdict: 'RE',
          runtimeMs,
          message: detail.trim().slice(-500) || r.status.description, // 너무 길면 뒤쪽 500자만
        };
      }
    }
  }

  // 모든 테스트케이스를 통과하면 정답(AC)
  return { verdict: 'AC', runtimeMs: maxRuntimeMs, message: '모든 테스트케이스를 통과했습니다.' };
}

// 3단계: 다른 파일에서 쓰는 함수. 채점이 끝나면 done 함수를 실행해 준다 (db.query 와 같은 방식)
//
// [왜 이 파일만 async/await 와 Promise 가 있나요?]
// Judge0 는 인터넷에 있는 다른 서버라서 결과가 바로 오지 않고 몇 초 뒤에 온다.
// JavaScript 는 이렇게 "나중에 도착하는 결과"를 Promise(나중에 결과를 주겠다는 약속)로 다룬다.
//  - await : 결과가 올 때까지 그 줄에서 기다린다
//  - .then(성공일 때 실행할 함수, 실패일 때 실행할 함수) : 약속이 지켜졌을 때 / 깨졌을 때 실행
// 여기서 Promise 를 callback(done) 으로 바꿔 주기 때문에, routes 파일들은 Promise 없이 쓸 수 있다.
export function judge(req, done) {
  judgeAsync(req).then(
    function (result) {
      done(null, result); // 성공: 에러 자리는 null, 결과를 넘겨준다
    },
    function (err) {
      done(err); // 실패: 에러를 넘겨준다
    },
  );
}
