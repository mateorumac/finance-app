import { useAuth } from '../../context/AuthContext';
import './Header.css';

export function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="header">
      <div className="header__content">
        <div className="header__brand">
          <span className="header__logo">Easeful</span>
        </div>

        {user && (
          <div className="header__user">
            <span className="header__user-name">{user.name}</span>
            <button onClick={logout} className="header__logout">
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
