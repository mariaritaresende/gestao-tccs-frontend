/**
 * Moldura da aplicação: menu lateral + área de conteúdo (<Outlet />).
 * Inclui o botão de tema claro/escuro (useTheme).
 */
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { navSections } from '../routes.jsx';
import { useReferenceData } from '../context/ReferenceData.jsx';
import { useTheme } from '../hooks/useTheme.js';
import Icon from './Icon.jsx';

export default function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const { error } = useReferenceData();
  const { theme, toggle } = useTheme();
  const isDark = theme === 'dark';

  useEffect(() => setMenuOpen(false), [location.pathname]);

  const themeButton = (
    <button
      type="button"
      className="icon-button theme-button"
      onClick={toggle}
      aria-label={isDark ? 'Ativar tema claro' : 'Ativar tema escuro'}
      title={isDark ? 'Tema claro' : 'Tema escuro'}
    >
      <Icon name={isDark ? 'sun' : 'moon'} />
    </button>
  );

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
        <div className="sidebar-footer">
          <button type="button" className="btn btn-ghost theme-toggle" onClick={toggle}>
            <Icon name={isDark ? 'sun' : 'moon'} size={18} />
            {isDark ? 'Tema claro' : 'Tema escuro'}
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button type="button" className="icon-button menu-button" aria-label="Abrir menu" onClick={() => setMenuOpen((o) => !o)}>
            <Icon name="menu" />
          </button>
          <span className="topbar-title">Gestão de TCCs</span>
          {themeButton}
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
