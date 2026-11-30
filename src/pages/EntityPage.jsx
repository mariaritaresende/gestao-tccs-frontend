/**
 * Página genérica de listagem, busca e cadastro.
 * A mesma página atende unidades, departamentos, cursos, alunos e professores:
 * tudo o que muda entre eles está descrito em entities.js.
 *
 * Busca:
 *  - searchMode 'server' (alunos, professores): envia ?search= para a API,
 *    com debounce, porque o backend tem search_fields nessas views.
 *  - searchMode 'client' (unidades, departamentos, cursos): o backend não tem
 *    busca nessas views, então a lista inteira é filtrada no navegador.
 */
import { useMemo, useState } from 'react';
import { useAsync } from '../hooks/useAsync.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useReferenceData } from '../context/ReferenceData.jsx';
import { useToast } from '../components/ToastContext.jsx';
import DataTable from '../components/DataTable.jsx';
import SearchInput from '../components/SearchInput.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EntityForm from '../components/EntityForm.jsx';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import { tccsApi } from '../api/services.js';
import { applyFilters, cellValue, computeImpact, filterRows } from './entities.js';
import { plural } from '../utils/text.js';

export default function EntityPage({ entity }) {
  const ref = useReferenceData();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [editing, setEditing] = useState(null); // null = fechado | { row: null } = novo | { row } = editar
  const [deleting, setDeleting] = useState(null); // { row, impact, loadingImpact, busy }

  const debouncedSearch = useDebounce(search.trim(), 350);
  const serverSearch = entity.searchMode === 'server' ? debouncedSearch : '';

  const { data, loading, error, reload } = useAsync(
    (signal) => entity.api.list(serverSearch ? { search: serverSearch } : undefined, { signal }),
    [entity.key, serverSearch]
  );

  // Colunas com acesso aos dados de referência (nome do curso, sigla da unidade...).
  const columns = useMemo(
    () =>
      entity.columns.map((col) => ({
        ...col,
        value: (row) => cellValue(col, row, ref),
        title: col.title ? (row) => col.title(row, ref) : undefined,
      })),
    [entity, ref]
  );

  const rows = useMemo(() => {
    let list = Array.isArray(data) ? data : [];
    if (entity.searchMode === 'client') list = filterRows(list, entity.columns, search, ref);
    return applyFilters(list, filters);
  }, [data, entity, search, filters, ref]);

  const hasQuery = Boolean(search.trim()) || Object.values(filters).some(Boolean);
  const isSearching = entity.searchMode === 'server' && (loading || search.trim() !== debouncedSearch);

  const clearAll = () => {
    setSearch('');
    setFilters({});
  };

  const handleSaved = (saved, isEdit) => {
    setEditing(null);
    toast.success(`${capitalize(entity.singular)} ${isEdit ? 'atualizad' : 'cadastrad'}${entity.article} com sucesso.`);
    reload();
    ref.reload(entity.key);
  };

  const askDelete = async (row) => {
    setDeleting({ row, impact: null, loadingImpact: true, busy: false });
    try {
      const tccs = await tccsApi.list();
      setDeleting((d) => d && { ...d, impact: computeImpact(entity.key, row, ref, tccs), loadingImpact: false });
    } catch {
      // Sem a lista de TCCs, ainda dá para excluir; só não mostramos o impacto.
      setDeleting((d) => d && { ...d, impact: null, loadingImpact: false });
    }
  };

  const confirmDelete = async () => {
    const { row } = deleting;
    setDeleting((d) => ({ ...d, busy: true }));
    try {
      await entity.api.remove(row.id);
      toast.success(`${capitalize(entity.singular)} excluíd${entity.article}.`);
      setDeleting(null);
      reload();
      ref.reload(); // a exclusão em cascata pode ter apagado outros cadastros
    } catch (err) {
      toast.error(err.message);
      setDeleting((d) => ({ ...d, busy: false }));
    }
  };

  const total = Array.isArray(data) ? data.length : 0;
  const firstLoad = loading && data === undefined;

  return (
    <section className="page">
      <header className="page-header">
        <div>
          <h1>{entity.title}</h1>
          <p className="muted">
            {firstLoad
              ? 'Carregando…'
              : hasQuery
                ? `${plural(rows.length, 'resultado', 'resultados')}`
                : `${plural(total, entity.singular, entity.title.toLowerCase())} cadastrad${entity.article}${
                    total === 1 ? '' : 's'
                  }`}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing({ row: null })}>
          + Cadastrar {entity.singular}
        </button>
      </header>

      <div className="toolbar">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={entity.searchPlaceholder}
          loading={isSearching}
          label={`Buscar ${entity.title.toLowerCase()}`}
        />
        {(entity.filters || []).map((f) => (
          <label key={f.name} className="filter">
            <span className="sr-only">{f.label}</span>
            <select
              value={filters[f.name] || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, [f.name]: e.target.value }))}
              aria-label={`Filtrar por ${f.label.toLowerCase()}`}
            >
              <option value="">{f.label}: todos</option>
              {ref.options(f.optionsFrom).map((o) => (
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
      {entity.searchHint && <p className="muted small search-hint">{entity.searchHint}</p>}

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
            initialSort={entity.initialSort}
            loading={loading}
            resetKey={`${search}|${JSON.stringify(filters)}`}
            caption={entity.title}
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
                  Nada encontrado para os critérios informados.
                </EmptyState>
              ) : (
                <EmptyState
                  title={`Nenhum${entity.article === 'a' ? 'a' : ''} ${entity.singular} cadastrad${entity.article}`}
                  action={
                    <button type="button" className="btn btn-primary" onClick={() => setEditing({ row: null })}>
                      Cadastrar {entity.singular}
                    </button>
                  }
                />
              )
            }
            actions={(row) => (
              <div className="row-actions">
                <button type="button" className="btn btn-sm" onClick={() => setEditing({ row })}>
                  Editar
                </button>
                <button type="button" className="btn btn-sm btn-danger-ghost" onClick={() => askDelete(row)}>
                  Excluir
                </button>
              </div>
            )}
          />
        </>
      )}

      {editing && (
        <EntityForm
          key={editing.row?.id ?? 'new'}
          entity={entity}
          row={editing.row}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Excluir ${entity.singular}?`}
        confirmLabel="Excluir"
        danger
        busy={deleting?.busy}
        confirmDisabled={deleting?.loadingImpact}
        onCancel={() => !deleting?.busy && setDeleting(null)}
        onConfirm={confirmDelete}
      >
        {deleting && (
          <>
            <p>
              <strong>{rowTitle(deleting.row)}</strong> será excluíd{entity.article} permanentemente.
            </p>
            {deleting.loadingImpact ? (
              <p className="muted">Verificando registros relacionados…</p>
            ) : deleting.impact && deleting.impact.items.length > 0 ? (
              <div className="banner banner-warning">
                <strong>Exclusão em cascata:</strong> também serão apagados {joinList(deleting.impact.items)}.
                {deleting.impact.notes.map((n) => (
                  <div key={n}>{n}</div>
                ))}
              </div>
            ) : deleting.impact?.notes.length ? (
              <div className="banner banner-info">{deleting.impact.notes.join(' ')}</div>
            ) : deleting.impact ? (
              <p className="muted">Nenhum outro registro depende deste.</p>
            ) : null}
          </>
        )}
      </ConfirmDialog>
    </section>
  );
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function rowTitle(row) {
  return row.sigla ? `${row.nome} (${row.sigla})` : row.matricula ? `${row.nome} (${row.matricula})` : row.nome;
}

/** ['a', 'b', 'c'] -> "a, b e c" */
function joinList(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
}
