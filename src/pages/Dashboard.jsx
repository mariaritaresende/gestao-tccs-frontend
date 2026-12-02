/**
 * Dashboard (rota "/").
 * Dados: GET /api/tccs/estatisticas/ -> { total_geral, por_status, por_tipo, ... }
 * onde cada "por_*" é um dicionário { nome: quantidade }.
 * Cada dicionário vira um gráfico; o caminho é: API -> toEntries() -> componente de gráfico.
 */
import { Link } from 'react-router-dom';
import { useAsync } from '../hooks/useAsync.js';
import { tccsApi } from '../api/services.js';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import DonutChart from '../components/charts/DonutChart.jsx';
import BarChart from '../components/charts/BarChart.jsx';
import ColumnChart from '../components/charts/ColumnChart.jsx';

/** "EM_ANDAMENTO" -> "Em andamento"; textos normais ficam como estão. */
function prettify(key) {
  const text = String(key);
  if (!/^[A-Z0-9_]+$/.test(text) && !text.includes('_')) return text;
  const spaced = text.replace(/_/g, ' ').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** { a: 3, b: 1 } -> [{ label: 'A', value: 3 }, ...] (maiores primeiro, ou ordem alfabética). */
function toEntries(dict, { sortBy = 'value' } = {}) {
  const list = Object.entries(dict || {}).map(([key, value]) => ({
    label: prettify(key),
    value: Number(value) || 0,
  }));
  return sortBy === 'label'
    ? list.sort((a, b) => a.label.localeCompare(b.label, 'pt-BR', { numeric: true }))
    : list.sort((a, b) => b.value - a.value);
}

const TOP_N = 8;

function ChartCard({ title, subtitle, wide = false, children }) {
  return (
    <section className={`card chart-card${wide ? ' chart-wide' : ''}`}>
      <header className="card-header">
        <h2>{title}</h2>
        {subtitle && <span className="muted small">{subtitle}</span>}
      </header>
      {children}
    </section>
  );
}

function Kpi({ label, value, hint }) {
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value" title={String(value)}>
        {value}
      </strong>
      {hint && <span className="muted small">{hint}</span>}
    </div>
  );
}

export default function Dashboard() {
  const { data, loading, error, reload } = useAsync((signal) => tccsApi.estatisticas({ signal }), []);

  const header = (
    <header className="page-header">
      <div>
        <h1>Dashboard</h1>
        <p className="muted">Visão geral dos Trabalhos de Conclusão de Curso.</p>
      </div>
      <button type="button" className="btn" onClick={reload} disabled={loading}>
        Atualizar
      </button>
    </header>
  );

  if (loading && !data) {
    return (
      <section className="page">
        {header}
        <Loading label="Carregando estatísticas…" />
      </section>
    );
  }

  if (error && !data) {
    return (
      <section className="page">
        {header}
        <ErrorState error={error} onRetry={reload} />
      </section>
    );
  }

  const total = data?.total_geral ?? 0;

  if (!total) {
    return (
      <section className="page">
        {header}
        <EmptyState
          title="Nenhum TCC cadastrado ainda"
          action={
            <Link className="btn btn-primary" to="/tccs">
              Ir para os TCCs
            </Link>
          }
        >
          Cadastre o primeiro TCC para ver os gráficos aqui.
        </EmptyState>
      </section>
    );
  }

  const status = toEntries(data.por_status);
  const tipo = toEntries(data.por_tipo);
  const semestre = toEntries(data.por_semestre, { sortBy: 'label' });
  const curso = toEntries(data.por_curso);
  const orientador = toEntries(data.por_orientador);
  const departamento = toEntries(data.por_departamento);

  const semSemestre = total - semestre.reduce((sum, d) => sum + d.value, 0);

  return (
    <section className="page">
      {header}
      {error && (
        <div className="banner banner-error" role="alert">
          {error.message}
        </div>
      )}

      <div className="kpi-grid">
        <Kpi label="Total de TCCs" value={total} />
        <Kpi label="Status mais comum" value={status[0]?.label ?? '—'} hint={status[0] && `${status[0].value} TCCs`} />
        <Kpi label="Curso com mais TCCs" value={curso[0]?.label ?? '—'} hint={curso[0] && `${curso[0].value} TCCs`} />
        <Kpi
          label="Orientador com mais TCCs"
          value={orientador[0]?.label ?? '—'}
          hint={orientador[0] && `${orientador[0].value} TCCs`}
        />
      </div>

      <div className="chart-grid">
        {status.length > 0 && (
          <ChartCard title="Por status">
            <DonutChart data={status} />
          </ChartCard>
        )}
        {tipo.length > 0 && (
          <ChartCard title="Por tipo">
            <DonutChart data={tipo} />
          </ChartCard>
        )}
        {semestre.length > 0 && (
          <ChartCard
            title="Por semestre de defesa"
            subtitle={semSemestre > 0 ? `${semSemestre} sem semestre definido` : undefined}
            wide
          >
            <ColumnChart data={semestre} />
          </ChartCard>
        )}
        {curso.length > 0 && (
          <ChartCard title="Por curso" subtitle={curso.length > TOP_N ? `Top ${TOP_N}` : undefined}>
            <BarChart data={curso.slice(0, TOP_N)} colorIndex={0} />
          </ChartCard>
        )}
        {orientador.length > 0 && (
          <ChartCard title="Por orientador" subtitle={orientador.length > TOP_N ? `Top ${TOP_N}` : undefined}>
            <BarChart data={orientador.slice(0, TOP_N)} colorIndex={1} />
          </ChartCard>
        )}
        {departamento.length > 0 && (
          <ChartCard title="Por departamento" subtitle={departamento.length > TOP_N ? `Top ${TOP_N}` : undefined}>
            <BarChart data={departamento.slice(0, TOP_N)} colorIndex={3} />
          </ChartCard>
        )}
      </div>
    </section>
  );
}
