// 앱 전체의 뼈대: 로그인 상태 공급 + 상단 메뉴 + 주소(URL)별로 보여줄 페이지 연결(라우팅)
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AuthProvider from './AuthProvider';
import { useAuth } from './auth';
import ProfileMenu from './ProfileMenu';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ProblemListPage from './pages/ProblemListPage';
import ProblemDetailPage from './pages/ProblemDetailPage';
import SubmissionsPage from './pages/SubmissionsPage';
import MyPage from './pages/MyPage';
import AdminPage from './pages/AdminPage';
import AdminProblemFormPage from './pages/AdminProblemFormPage';

// 로그인한 사람만 볼 수 있는 페이지를 감싸는 컴포넌트
// 로그인 안 했으면 /login 으로 보내 버린다 (replace: 뒤로가기 기록에 남기지 않음)
function RequireAuth({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

// 관리자만 볼 수 있는 페이지를 감싸는 컴포넌트 (role 이 'admin' 이 아니면 첫 화면으로)
// 화면에서만 막는 것이고, 진짜 권한 확인은 서버(requireAdmin)가 한다
function RequireAdmin({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return user.role === 'admin' ? children : <Navigate to="/" replace />;
}

// 화면 맨 위 메뉴. 로그인 여부에 따라 보이는 메뉴가 달라진다
function NavBar() {
  const { user } = useAuth();
  const { pathname } = useLocation(); // 지금 주소 (예: /submissions). 어떤 메뉴를 강조할지 정하는 데 쓴다

  // 지금 보고 있는 페이지의 메뉴에는 'active' 를 붙여서 흰 글씨 + 노란 밑줄로 보여 준다
  // (문제 메뉴는 첫 화면(/)과 문제 상세(/problems/3) 모두에서 강조)
  const problemsActive = pathname === '/' || pathname.startsWith('/problems');
  const submissionsActive = pathname.startsWith('/submissions');
  const adminActive = pathname.startsWith('/admin');

  return (
    // 상단 메뉴는 3칸: 왼쪽(로고) / 가운데(문제, 제출 내역 ...) / 오른쪽(프로필 또는 로그인·회원가입)
    <nav className="nav">
      <div className="nav-left">
        <Link to="/" className="logo">
          MirimCode
        </Link>
      </div>

      <div className="nav-center">
        <Link to="/" className={problemsActive ? 'active' : ''}>
          문제
        </Link>
        {/* 로그인한 사람에게만 제출 내역이 보인다 */}
        {user && (
          <Link to="/submissions" className={submissionsActive ? 'active' : ''}>
            제출 내역
          </Link>
        )}
        {/* 관리자 계정일 때만 관리자 메뉴가 보인다 */}
        {user && user.role === 'admin' && (
          <Link to="/admin" className={adminActive ? 'active' : ''}>
            관리자
          </Link>
        )}
      </div>

      <div className="nav-right">
        {user ? (
          // 로그인한 상태: 프로필 (마이페이지/로그아웃은 프로필 메뉴 안에 있다)
          <ProfileMenu />
        ) : (
          // 로그인 안 한 상태: 로그인, 회원가입 링크
          <>
            {/* nav-btn: 알약 모양 버튼 스타일 / primary: 노란색으로 채운 강조 버튼 */}
            <Link to="/login" className="nav-btn">
              로그인
            </Link>
            <Link to="/signup" className="nav-btn primary">
              회원가입
            </Link>
          </>
        )}
      </div>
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
            {/* 아래 세 페이지는 관리자만 볼 수 있다 */}
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminPage />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/problems/new"
              element={
                <RequireAdmin>
                  <AdminProblemFormPage />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/problems/:id/edit"
              element={
                <RequireAdmin>
                  <AdminProblemFormPage />
                </RequireAdmin>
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
