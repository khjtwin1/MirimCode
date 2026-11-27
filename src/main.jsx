// 프론트엔드의 시작 파일. index.html 의 <div id="root"> 안에 React 앱을 그린다.
import { StrictMode } from 'react'; // 개발 중 실수를 잡아주는 검사 모드
import { createRoot } from 'react-dom/client'; // React 화면을 실제 HTML 에 연결하는 함수
import App from './App.jsx'; // 전체 화면의 뼈대(라우팅 포함)
import './styles/index.css'; // 모든 CSS (styles 폴더)

// id 가 "root" 인 div 를 찾아서(! 는 "반드시 있다"는 뜻) 그 안에 <App /> 을 그린다
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
