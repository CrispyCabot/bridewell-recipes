import { NavLink } from 'react-router';
import { useAuth } from '../auth/AuthContext.js';
import { SITE_NAME } from '../site.js';

export function Header() {
  const { me } = useAuth();
  return (
    <header className="header">
      <div className="header-inner">
        <NavLink to="/" className="brand">{SITE_NAME}</NavLink>
        {me !== null && (
          <nav className="nav">
            <NavLink to="/" end>Recipes</NavLink>
            <NavLink to="/recipes/new">Add a recipe</NavLink>
            <NavLink to="/books">Make a book</NavLink>
            {me.role === 'admin' && <NavLink to="/family">Family</NavLink>}
            <NavLink to="/settings">Settings</NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}
