// 상단 메뉴 오른쪽의 프로필: "2203김하진" 을 누르면 마이페이지 / 로그아웃 메뉴가 펼쳐짐
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from './auth';

export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  // 메뉴가 열려 있는 동안만: 메뉴 바깥을 누르거나 Esc 키를 누르면 닫음
  useEffect(() => {
    if (!open) return;

    const onClickOutside = (e) => {
      // boxRef.current.contains(...) : 누른 곳이 프로필 영역 안인지 확인. 밖이면 닫음
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const label = `${user.studentNo ?? ''}${user.name}`;

  return (
    <div className="profile" ref={boxRef}>
      <button
        type="button"
        className="profile-btn"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="avatar">{user.name.charAt(0)}</span>
        <span>{label}</span>
        <span className={open ? 'chevron up' : 'chevron'} aria-hidden="true" />
      </button>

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
