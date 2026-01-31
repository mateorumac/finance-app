import { useAuth } from "../../context/AuthContext";
import logo from "../../assets/logo-icon-text-transparent.png";
import "./Header.css";

export function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="header">
      <div className="header__content">
        <div className="header__brand">
          <img src={logo} alt="Easeful" className="header__logo-image" />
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
