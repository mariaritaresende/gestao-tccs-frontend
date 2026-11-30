/**
 * Tela provisória para as rotas das outras partes (TCCs e Dashboard).
 * Clarisse e Brenda trocam este componente pelas telas delas em routes.jsx.
 */
export default function Placeholder({ title, owner }) {
  return (
    <section className="page">
      <header className="page-header">
        <h1>{title}</h1>
      </header>
      <div className="state state-empty">
        <strong>Em construção</strong>
        <p>Esta tela faz parte da etapa de {owner}.</p>
      </div>
    </section>
  );
}
