/**
 * Listagem de TCCs com busca, filtros, troca de status e link para o PDF.
 *
 * Busca: TCCViewSet tem search_fields = ['titulo', 'resumo'], então o termo vai
 * para a API (?search=), com debounce, igual aos alunos em EntityPage.jsx.
 *
 * Filtros: o backend não filtra por tipo, semestre, idioma nem status, então eles
 * são aplicados no navegador sobre a lista que a API devolveu (applyFilters de entities.js).
 * Assim a busca e os filtros funcionam juntos.
 */
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAsync } from '../hooks/useAsync.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useReferenceData } from '../context/ReferenceData.jsx';
import { useToast } from '../components/ToastContext.jsx';
import DataTable from '../components/DataTable.jsx';
import SearchInput from '../components/SearchInput.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import StatusChanger from '../components/StatusChanger.jsx';
import PdfViewerModal from '../components/PdfViewerModal.jsx';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import { tccsApi } from '../api/services.js';
import { IDIOMAS, SEMESTRES, STATUS, TIPOS } from '../constants.js';
import { applyFilters } from './entities.js';
import { plural } from '../utils/text.js';
import '../styles/tcc.css';

// name = campo do TCC que o filtro compara.
const FILTERS = [
  { name: 'tipo', label: 'Tipo', options: TIPOS },
  { name: 'semestre_letivo_defesa', label: 'Semestre', options: SEMESTRES },
  { name: 'idioma', label: 'Idioma', options: IDIOMAS },
  { name: 'status', label: 'Status', options: STATUS },
];

export default function TccList() {
  const ref = useReferenceData();
  const toast = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [viewing, setViewing] = useState(null); // TCC cujo PDF está aberto no modal
  const [deleting, setDeleting] = useState(null); // { tcc, busy }

  const debouncedSearch = useDebounce(search.trim(), 350);

  const { data, loading, error, reload, setData } = useAsync(
    (signal) => tccsApi.list(debouncedSearch ? { search: debouncedSearch } : undefined, { signal }),
    [debouncedSearch]
  );

  // Depois de trocar o status, substitui só aquele TCC na lista (sem recarregar tudo).
  const replaceTcc = (updated) =>
    setData((list) => (Array.isArray(list) ? list.map((t) => (t.id === updated.id ? updated : t)) : list));

  const columns = useMemo(
    () => [
      { key: 'titulo', label: 'Título', width: '28%', link: (t) => `/tccs/${t.id}`, title: (t) => t.titulo },
      { key: 'aluno', label: 'Aluno', value: (t) => ref.byId.alunos.get(t.aluno)?.nome ?? '' },
      { key: 'orientador', label: 'Orientador', value: (t) => ref.label('professores', t.orientador) },
      { key: 'tipo', label: 'Tipo', value: (t) => t.tipo_display },
      { key: 'semestre_letivo_defesa', label: 'Semestre', width: '6.5rem' },
      {
        key: 'status',
        label: 'Status',
        width: '10rem',
        value: (t) => t.status, // ordena na ordem do fluxo: 0, 1, 2, 3
        render: (t) => <StatusChanger tcc={t} onChanged={replaceTcc} />,
      },
      {
        key: 'arquivo',
        label: 'PDF',
        width: '6.5rem',
        value: (t) => (t.arquivo ? 'PDF' : ''),
        render: (t) =>
          t.arquivo ? (
            <button type="button" className="btn btn-sm" onClick={() => setViewing(t)}>
              Ver PDF
            </button>
          ) : (
            <span className="muted">—</span>
          ),
      },
    ],
    // replaceTcc só usa setData, que nunca muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ref]
  );

  const rows = useMemo(() => applyFilters(Array.isArray(data) ? data : [], filters), [data, filters]);

  const hasQuery = Boolean(search.trim()) || Object.values(filters).some(Boolean);
  const isSearching = loading || search.trim() !== debouncedSearch;
  const total = Array.isArray(data) ? data.length : 0;
  const firstLoad = loading && data === undefined;

  const clearAll = () => {
    setSearch('');
    setFilters({});
  };

  const confirmDelete = async () => {
    const { tcc } = deleting;
    setDeleting((d) => ({ ...d, busy: true }));
    try {
      await tccsApi.remove(tcc.id);
      toast.success('TCC excluído.');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(err.message);
      setDeleting((d) => ({ ...d, busy: false }));
    }
  };

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <h1>TCCs</h1>
          <p className="muted">
            {firstLoad
              ? 'Carregando…'
              : hasQuery
                ? plural(rows.length, 'resultado', 'resultados')
                : `${plural(total, 'TCC cadastrado', 'TCCs cadastrados')}`}
          </p>
        </div>
        <Link to="/tccs/novo" className="btn btn-primary">
          + Cadastrar TCC
        </Link>
      </header>

      <div className="toolbar">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por título ou resumo"
          loading={isSearching && Boolean(search.trim())}
          label="Buscar TCCs"
        />
        {FILTERS.map((f) => (
          <label key={f.name} className="filter">
            <span className="sr-only">{f.label}</span>
            <select
              value={filters[f.name] || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, [f.name]: e.target.value }))}
              aria-label={`Filtrar por ${f.label.toLowerCase()}`}
            >
              <option value="">{f.label}: todos</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        ))}
        {hasQuery && (
          <button type="button" className="btn btn-ghost" onClick={clearAll}>
            Limpar
          </button>
        )}
      </div>
      <p className="muted small search-hint">
        Busca feita pela API (título e resumo). Os filtros são aplicados no navegador.
      </p>

      {error && !data ? (
        <ErrorState error={error} onRetry={reload} />
      ) : firstLoad ? (
        <Loading />
      ) : (
        <>
          {error && <div className="banner banner-error">{error.message}</div>}
          <DataTable
            columns={columns}
            rows={rows}
            initialSort={{ key: 'semestre_letivo_defesa', dir: 'desc' }}
            loading={loading}
            resetKey={`${search}|${JSON.stringify(filters)}`}
            caption="TCCs"
            empty={
              hasQuery ? (
                <EmptyState
                  title="Nenhum resultado"
                  action={
                    <button type="button" className="btn" onClick={clearAll}>
                      Limpar busca e filtros
                    </button>
                  }
                >
                  Nenhum TCC encontrado para os critérios informados.
                </EmptyState>
              ) : (
                <EmptyState
                  title="Nenhum TCC cadastrado"
                  action={
                    <Link to="/tccs/novo" className="btn btn-primary">
                      Cadastrar TCC
                    </Link>
                  }
                />
              )
            }
            actions={(t) => (
              <div className="row-actions">
                <button type="button" className="btn btn-sm" onClick={() => navigate(`/tccs/${t.id}/editar`)}>
                  Editar
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger-ghost"
                  onClick={() => setDeleting({ tcc: t, busy: false })}
                >
                  Excluir
                </button>
              </div>
            )}
          />
        </>
      )}

      <PdfViewerModal tcc={viewing} onClose={() => setViewing(null)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Excluir TCC?"
        confirmLabel="Excluir"
        danger
        busy={deleting?.busy}
        onCancel={() => !deleting?.busy && setDeleting(null)}
        onConfirm={confirmDelete}
      >
        {deleting && (
          <p>
            <strong>{deleting.tcc.titulo}</strong> será excluído permanentemente.
          </p>
        )}
      </ConfirmDialog>
    </section>
  );
}
