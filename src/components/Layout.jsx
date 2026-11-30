/**
 * Moldura da aplicação: menu lateral + área de conteúdo (<Outlet />).
 * Versão inicial feita junto com a base; a Brenda pode refinar visual e tema.
 */
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { navSections } from '../routes.jsx';
import { useReferenceData } from '../context/ReferenceData.jsx';

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { error } = useReferenceData();

  useEffect(() => setMenuOpen(false), [location.pathname]);

  return (
    <div className={`app${menuOpen ? ' menu-open' : ''}`}>
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">TCC</span>
          <span>Gestão de TCCs</span>
        </div>
        <nav aria-label="Principal">
          {navSections.map((section) => (
            <div key={section.title} className="nav-section">
              <span className="nav-title">{section.title}</span>
              {section.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className="nav-link">
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <button type="button" className="icon-button menu-button" aria-label="Abrir menu" onClick={() => setMenuOpen((o) => !o)}>
            ☰
          </button>
          <span className="topbar-title">Gestão de TCCs</span>
        </header>
        {error && (
          <div className="banner banner-error" role="alert">
            {error.message}
          </div>
        )}
        <main className="content">
          <Outlet />
        </main>
      </div>
      <div className="menu-backdrop" onClick={() => setMenuOpen(false)} aria-hidden="true" />
    </div>
  );
}
