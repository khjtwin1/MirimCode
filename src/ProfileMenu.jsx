// 상단 메뉴 오른쪽의 프로필: "2203김하진" 을 누르면 마이페이지 / 로그아웃 메뉴가 펼쳐진다
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from './auth';

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false); // true = 메뉴가 펼쳐진 상태
  const boxRef = useRef(null); // 프로필 영역(버튼 + 메뉴)을 가리키는 표시. 바깥을 눌렀는지 알아내는 데 쓴다

  // 메뉴가 열려 있는 동안만: 메뉴 바깥을 누르거나 Esc 키를 누르면 닫는다
  useEffect(() => {
    if (!open) return;

    const onClickOutside = (e) => {
      // boxRef.current.contains(...) : 누른 곳이 프로필 영역 안인지 확인. 밖이면 닫는다
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);

    // 정리(cleanup): 메뉴가 닫히면 위에서 등록한 감시를 해제한다
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // 화면에 보일 이름: 학번 + 이름 (예: 2203김하진)
  const label = `${user.studentNo ?? ''}${user.name}`;

  return (
    <div className="profile" ref={boxRef}>
      {/* 프로필 버튼: 누를 때마다 open 을 true <-> false 로 뒤집는다 */}
      <button
        type="button"
        className="profile-btn"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {/* 이름의 첫 글자를 동그라미 안에 보여 준다 */}
        <span className="avatar">{user.name.charAt(0)}</span>
        <span>{label}</span>
        <span className={open ? 'chevron up' : 'chevron'} aria-hidden="true" />
      </button>

      {/* open 이 true 일 때만 아래 메뉴를 그린다 */}
      {open && (
        <div className="profile-menu" role="menu">
          <Link to="/me" role="menuitem" onClick={() => setOpen(false)}>
            마이페이지
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              logout();
            }}
          >
            로그아웃
          </button>
        </div>
      )}
    </div>
  );
}
