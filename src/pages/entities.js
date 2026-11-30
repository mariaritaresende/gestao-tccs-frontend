/**
 * Configuração das 5 entidades auxiliares.
 *
 * Em vez de escrever 5 telas quase iguais, cada entidade é descrita aqui
 * (colunas da tabela, campos do formulário, tipo de busca) e uma única página,
 * EntityPage.jsx, lê essa descrição e monta a listagem e o formulário.
 * Para incluir um campo novo, basta acrescentar uma linha neste arquivo.
 *
 * Este arquivo é JavaScript puro (sem JSX) de propósito: fica fácil de ler e de testar.
 *
 * Contrato do objeto `ref` (vem do ReferenceDataContext):
 *   ref.data.unidades / departamentos / cursos / professores / alunos  -> listas
 *   ref.byId.<chave>.get(id)                                           -> objeto
 *   ref.label(chave, id)                                               -> texto amigável
 */
import {
  unidadesApi,
  departamentosApi,
  cursosApi,
  alunosApi,
  professoresApi,
} from '../api/services.js';
import { normalize, plural } from '../utils/text.js';

const countWhere = (list, predicate) => (list || []).filter(predicate).length;

export const ENTITIES = [
  {
    key: 'unidades',
    path: 'unidades',
    api: unidadesApi,
    title: 'Unidades Acadêmicas',
    singular: 'unidade acadêmica',
    article: 'a',
    // O backend não tem search_fields para unidades, então a busca é feita no navegador.
    searchMode: 'client',
    searchPlaceholder: 'Buscar por nome ou sigla',
    initialSort: { key: 'sigla', dir: 'asc' },
    columns: [
      { key: 'sigla', label: 'Sigla', width: '8rem' },
      { key: 'nome', label: 'Nome' },
      {
        key: 'n_departamentos',
        label: 'Departamentos',
        align: 'right',
        searchable: false,
        value: (row, ref) => countWhere(ref.data.departamentos, (d) => d.unidade_academica === row.id),
      },
    ],
    fields: [
      { name: 'nome', label: 'Nome', required: true, maxLength: 255, placeholder: 'Instituto de Ciências Exatas e Tecnológicas' },
      { name: 'sigla', label: 'Sigla', feminine: true, required: true, maxLength: 10, uppercase: true, placeholder: 'ICET', hint: 'Única no sistema, até 10 caracteres.' },
    ],
  },
  {
    key: 'departamentos',
    path: 'departamentos',
    api: departamentosApi,
    title: 'Departamentos',
    singular: 'departamento',
    article: 'o',
    searchMode: 'client',
    searchPlaceholder: 'Buscar por nome, sigla ou unidade',
    initialSort: { key: 'sigla', dir: 'asc' },
    filters: [{ name: 'unidade_academica', label: 'Unidade', optionsFrom: 'unidades' }],
    columns: [
      { key: 'sigla', label: 'Sigla', width: '8rem' },
      { key: 'nome', label: 'Nome' },
      {
        key: 'unidade_academica',
        label: 'Unidade',
        value: (row, ref) => ref.byId.unidades.get(row.unidade_academica)?.sigla ?? '—',
        title: (row, ref) => ref.byId.unidades.get(row.unidade_academica)?.nome,
      },
      {
        key: 'n_professores',
        label: 'Professores',
        align: 'right',
        searchable: false,
        value: (row, ref) => countWhere(ref.data.professores, (p) => p.departamento === row.id),
      },
    ],
    fields: [
      { name: 'nome', label: 'Nome', required: true, maxLength: 255, placeholder: 'Ciência da Computação' },
      { name: 'sigla', label: 'Sigla', feminine: true, required: true, maxLength: 10, uppercase: true, placeholder: 'DCC', hint: 'Única no sistema, até 10 caracteres.' },
      { name: 'unidade_academica', label: 'Unidade acadêmica', type: 'select', required: true, optionsFrom: 'unidades' },
    ],
  },
  {
    key: 'cursos',
    path: 'cursos',
    api: cursosApi,
    title: 'Cursos',
    singular: 'curso',
    article: 'o',
    searchMode: 'client',
    searchPlaceholder: 'Buscar por nome, sigla ou código',
    initialSort: { key: 'nome', dir: 'asc' },
    columns: [
      { key: 'codigo', label: 'Código', width: '8rem' },
      { key: 'sigla', label: 'Sigla', width: '7rem' },
      { key: 'nome', label: 'Nome' },
      {
        key: 'n_alunos',
        label: 'Alunos',
        align: 'right',
        searchable: false,
        value: (row, ref) => countWhere(ref.data.alunos, (a) => a.curso === row.id),
      },
    ],
    fields: [
      { name: 'nome', label: 'Nome', required: true, maxLength: 255, placeholder: 'Ciência da Computação' },
      { name: 'sigla', label: 'Sigla', feminine: true, required: true, maxLength: 10, uppercase: true, placeholder: 'BCC', hint: 'Única, até 10 caracteres.' },
      { name: 'codigo', label: 'Código', required: true, maxLength: 50, uppercase: true, placeholder: 'G010', hint: 'Único no sistema.' },
    ],
  },
  {
    key: 'alunos',
    path: 'alunos',
    api: alunosApi,
    title: 'Alunos',
    singular: 'aluno',
    article: 'o',
    // AlunoViewSet tem search_fields = ['nome', 'matricula']: a busca vai para o servidor (?search=).
    searchMode: 'server',
    searchPlaceholder: 'Buscar por nome ou matrícula',
    searchHint: 'Busca feita pela API (nome e matrícula).',
    initialSort: { key: 'nome', dir: 'asc' },
    filters: [{ name: 'curso', label: 'Curso', optionsFrom: 'cursos' }],
    hasDetail: true,
    columns: [
      { key: 'matricula', label: 'Matrícula', width: '9rem' },
      { key: 'nome', label: 'Nome', link: (row) => `/alunos/${row.id}` },
      {
        key: 'curso',
        label: 'Curso',
        value: (row, ref) => ref.byId.cursos.get(row.curso)?.nome ?? '—',
      },
    ],
    fields: [
      { name: 'nome', label: 'Nome completo', required: true, maxLength: 255, placeholder: 'Maria Clara Ferreira' },
      { name: 'matricula', label: 'Matrícula', feminine: true, required: true, maxLength: 50, placeholder: '20231001', hint: 'Única para cada aluno.' },
      { name: 'curso', label: 'Curso', type: 'select', required: true, optionsFrom: 'cursos' },
    ],
  },
  {
    key: 'professores',
    path: 'professores',
    api: professoresApi,
    title: 'Professores',
    singular: 'professor',
    article: 'o',
    // ProfessorViewSet tem search_fields = ['nome']: busca pelo servidor, só por nome.
    searchMode: 'server',
    searchPlaceholder: 'Buscar por nome',
    searchHint: 'Busca feita pela API (nome). Use o filtro para o departamento.',
    initialSort: { key: 'nome', dir: 'asc' },
    filters: [{ name: 'departamento', label: 'Departamento', optionsFrom: 'departamentos' }],
    hasDetail: true,
    columns: [
      { key: 'nome', label: 'Nome', link: (row) => `/professores/${row.id}` },
      {
        key: 'departamento',
        label: 'Departamento',
        value: (row, ref) => {
          const d = ref.byId.departamentos.get(row.departamento);
          return d ? `${d.sigla} — ${d.nome}` : '—';
        },
      },
      {
        key: 'unidade',
        label: 'Unidade',
        width: '8rem',
        value: (row, ref) => {
          const d = ref.byId.departamentos.get(row.departamento);
          return (d && ref.byId.unidades.get(d.unidade_academica)?.sigla) || '—';
        },
      },
    ],
    fields: [
      { name: 'nome', label: 'Nome completo', required: true, maxLength: 255, placeholder: 'Ana Paula Ribeiro' },
      { name: 'departamento', label: 'Departamento', type: 'select', required: true, optionsFrom: 'departamentos' },
    ],
  },
];

export const ENTITY_BY_KEY = Object.fromEntries(ENTITIES.map((e) => [e.key, e]));

/** Valor que aparece na célula (e que é usado para ordenar e buscar). */
export function cellValue(column, row, ref) {
  return column.value ? column.value(row, ref) : row[column.key];
}

/**
 * Busca feita no navegador: o termo é dividido em palavras e todas precisam
 * aparecer em alguma coluna (sem diferenciar acentos e maiúsculas).
 * "comp icet" encontra "Computação Aplicada | ICET".
 */
export function filterRows(rows, columns, term, ref) {
  const words = normalize(term).split(/\s+/).filter(Boolean);
  if (words.length === 0) return rows;
  const searchable = columns.filter((c) => c.searchable !== false);
  return rows.filter((row) => {
    const haystack = normalize(searchable.map((c) => cellValue(c, row, ref)).join(' | '));
    return words.every((w) => haystack.includes(w));
  });
}

/** Aplica os filtros de seleção (ex.: curso = 3). Valores vazios são ignorados. */
export function applyFilters(rows, filterValues) {
  const active = Object.entries(filterValues || {}).filter(([, v]) => v !== '' && v != null);
  if (active.length === 0) return rows;
  return rows.filter((row) => active.every(([name, v]) => String(row[name]) === String(v)));
}

/** Converte o registro vindo da API nos valores iniciais do formulário. */
export function toFormValues(entity, row) {
  return Object.fromEntries(
    entity.fields.map((f) => [f.name, row && row[f.name] != null ? String(row[f.name]) : ''])
  );
}

/** Valida no navegador antes de enviar (o backend valida de novo, inclusive unicidade). */
export function validate(entity, values) {
  const errors = {};
  entity.fields.forEach((f) => {
    const v = String(values[f.name] ?? '').trim();
    if (f.required && !v) errors[f.name] = 'Campo obrigatório.';
    else if (f.maxLength && v.length > f.maxLength) errors[f.name] = `Máximo de ${f.maxLength} caracteres.`;
  });
  return errors;
}

/** Monta o JSON enviado à API: tira espaços, põe sigla em maiúsculas e converte chaves estrangeiras em número. */
export function toPayload(entity, values) {
  return Object.fromEntries(
    entity.fields.map((f) => {
      let v = String(values[f.name] ?? '').trim();
      if (f.uppercase) v = v.toUpperCase();
      if (f.type === 'select' && f.optionsFrom) return [f.name, v === '' ? null : Number(v)];
      return [f.name, v];
    })
  );
}

/**
 * Reescreve mensagens do backend que saem com português estranho.
 * A tradução padrão do Django usa sempre "com este" e o nome cru do campo:
 *   "aluno com este matricula já existe."  ->  "Já existe um aluno com esta matrícula."
 *   "curso com este sigla já existe."      ->  "Já existe um curso com esta sigla."
 * Outras mensagens passam sem alteração.
 */
export function friendlyFieldError(entity, fieldName, message) {
  const field = entity.fields.find((f) => f.name === fieldName);
  if (!field || !/já existe/i.test(message)) return message;
  const um = entity.article === 'a' ? 'uma' : 'um';
  const este = field.feminine ? 'esta' : 'este';
  return `Já existe ${um} ${entity.singular} com ${este} ${field.label.toLowerCase()}.`;
}

// Papéis do TCC que usam on_delete=CASCADE no models.py (excluir o professor exclui o TCC).
const CASCADE_ROLES = ['orientador', 'presidente', 'primeiro_membro', 'segundo_membro'];

/**
 * Calcula o que mais será apagado junto (o backend usa on_delete=CASCADE).
 * Retorna { items: ['2 departamentos', ...], notes: [...] }.
 * `tccs` é a lista completa de TCCs, buscada na hora de excluir.
 */
export function computeImpact(entityKey, row, ref, tccs = []) {
  const { departamentos = [], professores = [], alunos = [] } = ref.data;
  let deptIds = [];
  let profIds = [];
  let alunoIds = [];

  if (entityKey === 'unidades') {
    deptIds = departamentos.filter((d) => d.unidade_academica === row.id).map((d) => d.id);
  }
  if (entityKey === 'departamentos') deptIds = [row.id];
  if (entityKey === 'unidades' || entityKey === 'departamentos') {
    profIds = professores.filter((p) => deptIds.includes(p.departamento)).map((p) => p.id);
  }
  if (entityKey === 'professores') profIds = [row.id];
  if (entityKey === 'cursos') alunoIds = alunos.filter((a) => a.curso === row.id).map((a) => a.id);
  if (entityKey === 'alunos') alunoIds = [row.id];

  const profSet = new Set(profIds);
  const alunoSet = new Set(alunoIds);
  const tccsApagados = tccs.filter(
    (t) => alunoSet.has(t.aluno) || CASCADE_ROLES.some((role) => profSet.has(t[role]))
  );
  const apagadosIds = new Set(tccsApagados.map((t) => t.id));
  const semCoorientador = tccs.filter((t) => !apagadosIds.has(t.id) && profSet.has(t.coorientador));

  const items = [];
  if (entityKey === 'unidades' && deptIds.length) items.push(plural(deptIds.length, 'departamento', 'departamentos'));
  if (['unidades', 'departamentos'].includes(entityKey) && profIds.length) items.push(plural(profIds.length, 'professor', 'professores'));
  if (entityKey === 'cursos' && alunoIds.length) items.push(plural(alunoIds.length, 'aluno', 'alunos'));
  if (tccsApagados.length) items.push(plural(tccsApagados.length, 'TCC', 'TCCs'));

  const notes = [];
  if (semCoorientador.length) {
    notes.push(`${plural(semCoorientador.length, 'TCC ficará', 'TCCs ficarão')} sem coorientador.`);
  }
  return { items, notes };
}
