// 서버(Express)와 통신하는 함수 모음. 모든 페이지는 fetch 를 직접 쓰지 않고 이 파일의 api 를 사용함

const TOKEN_KEY = 'mirimcode_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

export class ApiError extends Error {
  status;
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// 모든 요청이 거치는 공통 함수. T 는 "응답 JSON 이 어떤 모양인지"를 호출하는 쪽이 알려주는 자리
async function request(method, path, body) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  // 로그인했다면 토큰을 헤더에 실어 보냄 -> 서버가 "누구의 요청인지" 알 수 있음
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  // 주소가 /api 로 시작하면 vite.config.js 의 proxy 설정 덕분에 Express 서버(4000번)로 전달됨
  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  // 200번대가 아니면 실패 -> 서버가 보낸 message 로 에러를 던짐 (페이지에서 catch 해서 화면에 표시)
  if (!res.ok) throw new ApiError(res.status, data.message ?? '요청에 실패했습니다.');
  return data;
}

// 페이지에서 쓰는 방법 (CRUD 와 1:1 로 대응)
// api.post('/주소', 데이터) : 생성(Create)   api.get('/주소') : 조회(Read)
// api.put('/주소', 데이터)  : 수정(Update)   api.del('/주소', 데이터) : 삭제(Delete)
export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  del: (path, body) => request('DELETE', path, body), // delete 는 JS 예약어라 del 로 이름 붙임
};
