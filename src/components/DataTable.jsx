/**
 * Tabela genérica com ordenação por coluna e paginação, feitas no navegador.
 * (A API do professor não pagina: cada endpoint devolve a lista inteira.)
 *
 * columns: [{ key, label, value?(row), link?(row), render?(row), title?(row), align?, width?, sortable? }]
 * render?(row): conteúdo da célula como componente (ex.: <StatusChanger />).
 * A ordenação continua usando value(row), então ordenar por status funciona.
 * actions?(row): botões da última coluna.
 * resetKey: mude este valor (ex.: termo de busca) para voltar à página 1.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { compareValues } from '../utils/text.js';

const PAGE_SIZES = [10, 25, 50, 100];

export default function DataTable({
  columns,
  rows,
  rowKey = 'id',
  initialSort,
  actions,
  loading = false,
  empty = null,
  caption,
  resetKey = '',
}) {
  const [sort, setSort] = useState(initialSort || null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const getValue = (col, row) => (col.value ? col.value(row) : row[col.key]);

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return rows;
    const factor = sort.dir === 'desc' ? -1 : 1;
    // Cópia antes de ordenar: nunca alterar o array que veio por props.
    return [...rows].sort((a, b) => {
      const va = getValue(col, a);
      const vb = getValue(col, b);
      const empty = (v) => v === null || v === undefined || v === '' || v === '—';
      if (empty(va) || empty(vb)) return compareValues(empty(va) ? null : va, empty(vb) ? null : vb);
      return factor * compareValues(va, vb);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, sort, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));

  // Ao buscar/filtrar (resetKey muda) volta para a página 1. Editar um
  // registro não muda o resetKey, então a tabela continua na mesma página.
  useEffect(() => {
    setPage(1);
  }, [resetKey, pageSize]);
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const start = (page - 1) * pageSize;
  const visible = sorted.slice(start, start + pageSize);

  const toggleSort = (key) =>
    setSort((s) => (s && s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));

  if (!loading && rows.length === 0 && empty) return empty;

  return (
    <div className={`table-card${loading ? ' is-loading' : ''}`}>
      <div className="table-scroll">
        <table className="data-table">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((col) => {
                const active = sort?.key === col.key;
                const sortable = col.sortable !== false;
                return (
                  <th
                    key={col.key}
                    style={{ width: col.width, textAlign: col.align }}
                    aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  >
                    {sortable ? (
                      <button type="button" className="th-sort" onClick={() => toggleSort(col.key)}>
                        {col.label}
                        <span className={`sort-arrow${active ? ' active' : ''}`} aria-hidden="true">
                          {active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}
                        </span>
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
              {actions && (
                <th className="col-actions">
                  <span className="sr-only">Ações</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row[rowKey]}>
                {columns.map((col) => {
                  const v = getValue(col, row);
                  const text = v === null || v === undefined || v === '' ? '—' : v;
                  return (
                    <td key={col.key} style={{ textAlign: col.align }} title={col.title?.(row)} data-label={col.label}>
                      {col.render ? col.render(row) : col.link ? <Link to={col.link(row)}>{text}</Link> : text}
                    </td>
                  );
                })}
                {actions && <td className="col-actions">{actions(row)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="table-footer">
        <span className="muted">
          {sorted.length === 0
            ? 'Nenhum registro'
            : `Mostrando ${start + 1}–${Math.min(start + pageSize, sorted.length)} de ${sorted.length}`}
        </span>
        <div className="pager">
          <label className="muted">
            Por página{' '}
            <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn btn-sm" onClick={() => setPage(1)} disabled={page === 1} aria-label="Primeira página">
            «
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setPage((p) => p - 1)} disabled={page === 1} aria-label="Página anterior">
            ‹
          </button>
          <span className="page-indicator">
            {page} / {totalPages}
          </span>
          <button type="button" className="btn btn-sm" onClick={() => setPage((p) => p + 1)} disabled={page === totalPages} aria-label="Próxima página">
            ›
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setPage(totalPages)} disabled={page === totalPages} aria-label="Última página">
            »
          </button>
        </div>
      </div>
    </div>
  );
}
