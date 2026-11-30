import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="page">
      <div className="state state-empty">
        <strong>Página não encontrada</strong>
        <p>O endereço acessado não existe.</p>
        <Link to="/" className="btn">
          Ir para o início
        </Link>
      </div>
    </section>
  );
}

/** Mostrado pelo React Router quando uma tela quebra com erro inesperado. */
export function RouteError() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : error?.message;
  return (
    <div className="state state-error" style={{ margin: '3rem auto', maxWidth: 560 }}>
      <strong>Algo deu errado nesta tela</strong>
      <p>{message}</p>
      <a href="/" className="btn">
        Recarregar
      </a>
    </div>
  );
}
