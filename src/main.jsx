// 프론트엔드의 시작 파일. index.html 의 <div id="root"> 안에 React 앱을 그림
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/index.css';

// id 가 "root" 인 div 를 찾아서(! 는 "반드시 있다"는 뜻) 그 안에 <App /> 을 그림
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
