/**
 * Detalhe de aluno ou professor, com os TCCs relacionados.
 *
 * A API não tem filtro por aluno/professor em /tccs/ (só ?search= por título
 * e resumo), então a lista de TCCs é buscada inteira e filtrada aqui.
 */
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAsync } from '../hooks/useAsync.js';
import { useReferenceData } from '../context/ReferenceData.jsx';
import { useToast } from '../components/ToastContext.jsx';
import DataTable from '../components/DataTable.jsx';
import EntityForm from '../components/EntityForm.jsx';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import { tccsApi } from '../api/services.js';
import { plural } from '../utils/text.js';

const ROLES = [
  ['orientador', 'Orientador'],
  ['coorientador', 'Coorientador'],
  ['presidente', 'Presidente da banca'],
  ['primeiro_membro', '1º membro da banca'],
  ['segundo_membro', '2º membro da banca'],
];

/** Papéis que o professor `id` tem no TCC (ex.: ['Orientador', 'Presidente da banca']). */
export function rolesOf(tcc, professorId) {
  return ROLES.filter(([field]) => tcc[field] === professorId).map(([, label]) => label);
}

export default function EntityDetail({ entity }) {
  const { id } = useParams();
  const numericId = Number(id);
  const ref = useReferenceData();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const isAluno = entity.key === 'alunos';

  const { data, loading, error, reload } = useAsync(
    async (signal) => {
      const [item, tccs] = await Promise.all([
        entity.api.get(numericId, { signal }),
        tccsApi.list(undefined, { signal }),
      ]);
      return { item, tccs: Array.isArray(tccs) ? tccs : [] };
    },
    [entity.key, numericId]
  );

  const related = useMemo(() => {
    if (!data) return [];
    return data.tccs
      .map((t) => ({ ...t, papeis: isAluno ? [] : rolesOf(t, numericId) }))
      .filter((t) => (isAluno ? t.aluno === numericId : t.papeis.length > 0));
  }, [data, isAluno, numericId]);

  const columns = useMemo(() => {
    const cols = [
      { key: 'titulo', label: 'Título', link: (t) => `/tccs/${t.id}` },
      { key: 'tipo_display', label: 'Tipo' },
      { key: 'semestre_letivo_defesa', label: 'Semestre', width: '7rem' },
      {
        key: 'status_display',
        label: 'Status',
        width: '9rem',
        value: (t) => t.status_display,
      },
    ];
    if (isAluno) {
      cols.splice(1, 0, { key: 'orientador', label: 'Orientador', value: (t) => ref.label('professores', t.orientador) });
    } else {
      cols.splice(1, 0, { key: 'aluno', label: 'Aluno', value: (t) => ref.byId.alunos.get(t.aluno)?.nome ?? '—' });
      cols.push({ key: 'papeis', label: 'Papel', sortable: false, value: (t) => t.papeis.join(', ') });
    }
    return cols;
  }, [isAluno, ref]);

  if (loading && !data) return <Loading />;
  if (error && !data) {
    return (
      <section className="page">
        <Link to={`/${entity.path}`} className="back-link">
          ← {entity.title}
        </Link>
        <ErrorState
          error={error}
          title={error.status === 404 ? 'Registro não encontrado' : undefined}
          onRetry={error.status === 404 ? undefined : reload}
        />
      </section>
    );
  }

  const { item } = data;
  const statusCount = related.reduce((acc, t) => {
    acc[t.status_display] = (acc[t.status_display] || 0) + 1;
    return acc;
  }, {});

  const info = isAluno
    ? [
        ['Matrícula', item.matricula],
        ['Curso', ref.label('cursos', item.curso) || '—'],
      ]
    : (() => {
        const dept = ref.byId.departamentos.get(item.departamento);
        return [
          ['Departamento', dept ? `${dept.sigla} — ${dept.nome}` : '—'],
          ['Unidade acadêmica', dept ? ref.label('unidades', dept.unidade_academica) || '—' : '—'],
          ['Orientações', String(related.filter((t) => t.orientador === numericId).length)],
        ];
      })();

  return (
    <section className="page">
      <Link to={`/${entity.path}`} className="back-link">
        ← {entity.title}
      </Link>
      <header className="page-header">
        <div>
          <h1>{item.nome}</h1>
          <p className="muted">{isAluno ? 'Aluno' : 'Professor'}</p>
        </div>
        <button type="button" className="btn" onClick={() => setEditing(true)}>
          Editar
        </button>
      </header>

      <dl className="info-grid">
        {info.map(([label, value]) => (
          <div key={label} className="info-item">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="section-title">
        TCCs relacionados <span className="muted">({related.length})</span>
      </h2>
      {related.length > 0 && (
        <div className="chips">
          {Object.entries(statusCount).map(([status, n]) => (
            <span key={status} className="chip">
              {status}: {n}
            </span>
          ))}
        </div>
      )}

      <DataTable
        columns={columns}
        rows={related}
        initialSort={{ key: 'semestre_letivo_defesa', dir: 'desc' }}
        caption="TCCs relacionados"
        empty={
          <EmptyState title="Nenhum TCC relacionado">
            {isAluno
              ? 'Este aluno ainda não tem TCC cadastrado.'
              : 'Este professor não participa de nenhum TCC como orientador, coorientador ou membro de banca.'}
          </EmptyState>
        }
      />
      {!isAluno && related.length > 0 && (
        <p className="muted small">
          Participa de {plural(related.length, 'TCC', 'TCCs')} em algum papel (orientação ou banca).
        </p>
      )}

      {editing && (
        <EntityForm
          entity={entity}
          row={item}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            toast.success('Alterações salvas.');
            reload();
            ref.reload(entity.key);
          }}
        />
      )}
    </section>
  );
}
