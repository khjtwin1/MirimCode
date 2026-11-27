// 앱 전체의 뼈대: 로그인 상태 공급 + 상단 메뉴 + 주소(URL)별로 보여줄 페이지 연결(라우팅)
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import AuthProvider from './AuthProvider';
import { useAuth } from './auth';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ProblemListPage from './pages/ProblemListPage';
import ProblemDetailPage from './pages/ProblemDetailPage';
import SubmissionsPage from './pages/SubmissionsPage';
import MyPage from './pages/MyPage';

// 로그인한 사람만 볼 수 있는 페이지를 감싸는 컴포넌트
// 로그인 안 했으면 /login 으로 보내 버린다 (replace: 뒤로가기 기록에 남기지 않음)
function RequireAuth({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

// 화면 맨 위 메뉴. 로그인 여부에 따라 보이는 메뉴가 달라진다
function NavBar() {
  const { user, logout } = useAuth();
  return (
    <nav className="nav">
      <Link to="/" className="logo">
        MirimCode
      </Link>
      <Link to="/">문제</Link>
      {user ? (
        // 로그인한 상태: 제출 내역, 마이페이지, 이름, 로그아웃 버튼
        <>
          <Link to="/submissions">제출 내역</Link>
          <Link to="/me">마이페이지</Link>
          <span className="spacer" />
          <span>{user.name}님</span>
          <button onClick={logout}>로그아웃</button>
        </>
      ) : (
        // 로그인 안 한 상태: 로그인, 회원가입 링크
        <>
          <span className="spacer" />
          <Link to="/login">로그인</Link>
          <Link to="/signup">회원가입</Link>
        </>
      )}
    </nav>
  );
}

function App() {
  return (
    // BrowserRouter: 주소창의 URL 에 따라 화면을 바꿔주는 기능을 켠다
    <BrowserRouter>
      {/* AuthProvider: 아래의 모든 컴포넌트가 "지금 로그인한 사용자"를 꺼내 쓸 수 있게 해준다 */}
      <AuthProvider>
        <NavBar />
        <main className="container">
          {/* Routes: 주소(path)에 맞는 페이지(element) 하나만 보여준다 */}
          <Routes>
            <Route path="/" element={<ProblemListPage />} />
            {/* :id 는 문제 번호가 들어가는 자리 (예: /problems/3) */}
            <Route path="/problems/:id" element={<ProblemDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            {/* 아래 두 페이지는 로그인해야만 볼 수 있다 */}
            <Route
              path="/submissions"
              element={
                <RequireAuth>
                  <SubmissionsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/me"
              element={
                <RequireAuth>
                  <MyPage />
                </RequireAuth>
              }
            />
            {/* 그 외 이상한 주소는 첫 화면으로 보낸다 */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
