import { useRef } from 'react';

/** Campo de busca com ícone, botão de limpar e atalho Esc para limpar. */
export default function SearchInput({ value, onChange, placeholder = 'Buscar…', loading, label = 'Buscar' }) {
  const inputRef = useRef(null);

  return (
    <div className={`search-input${loading ? ' is-loading' : ''}`}>
      <svg className="search-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        ref={inputRef}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault();
            onChange('');
          }
        }}
      />
      {value && (
        <button
          type="button"
          className="search-clear"
          aria-label="Limpar busca"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}
