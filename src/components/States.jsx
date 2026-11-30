/**
 * Estados de carregamento, erro e vazio.
 * Versão inicial feita junto com a base; a Brenda pode refinar o visual.
 */
export function Loading({ label = 'Carregando…' }) {
  return (
    <div className="state state-loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'Não foi possível carregar os dados' }) {
  return (
    <div className="state state-error" role="alert">
      <strong>{title}</strong>
      <p>{error?.message || String(error)}</p>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>
          Tentar de novo
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="state state-empty">
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
