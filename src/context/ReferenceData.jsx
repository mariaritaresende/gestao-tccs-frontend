/**
 * Dados de referência compartilhados por todas as telas.
 *
 * A API devolve chaves estrangeiras só como número (ex.: aluno.curso = 3).
 * Para mostrar "Ciência da Computação" na tabela e preencher os <select>
 * dos formulários, as listas de unidades, departamentos, cursos, professores
 * e alunos são carregadas uma vez aqui e ficam disponíveis via useReferenceData().
 *
 * Depois de criar, editar ou excluir, a tela chama reload('cursos') (ou reload()
 * para tudo) e todas as telas passam a ver o dado novo.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  unidadesApi,
  departamentosApi,
  cursosApi,
  professoresApi,
  alunosApi,
} from '../api/services.js';

const SOURCES = {
  unidades: unidadesApi,
  departamentos: departamentosApi,
  cursos: cursosApi,
  professores: professoresApi,
  alunos: alunosApi,
};

// Texto amigável de cada tipo, usado em selects e tabelas.
const LABELS = {
  unidades: (u) => `${u.sigla} — ${u.nome}`,
  departamentos: (d) => `${d.sigla} — ${d.nome}`,
  cursos: (c) => `${c.nome} (${c.sigla})`,
  professores: (p) => p.nome,
  alunos: (a) => `${a.nome} (${a.matricula})`,
};

const KEYS = Object.keys(SOURCES);
const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });

const ReferenceDataContext = createContext(null);

export function ReferenceDataProvider({ children }) {
  const [data, setData] = useState(() => Object.fromEntries(KEYS.map((k) => [k, []])));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async (only) => {
    const keys = only ? [].concat(only) : KEYS;
    try {
      const results = await Promise.all(keys.map((k) => SOURCES[k].list()));
      setData((prev) => {
        const next = { ...prev };
        keys.forEach((k, i) => {
          next[k] = Array.isArray(results[i]) ? results[i] : [];
        });
        return next;
      });
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo(() => {
    const byId = Object.fromEntries(KEYS.map((k) => [k, new Map(data[k].map((item) => [item.id, item]))]));

    const label = (key, id) => {
      const item = byId[key]?.get(Number(id));
      return item ? LABELS[key](item) : '';
    };

    // Opções prontas para <select>, em ordem alfabética.
    const options = (key) =>
      data[key]
        .map((item) => ({ value: String(item.id), label: LABELS[key](item) }))
        .sort((a, b) => collator.compare(a.label, b.label));

    return { data, byId, label, options, loading, error, reload };
  }, [data, loading, error, reload]);

  return <ReferenceDataContext.Provider value={value}>{children}</ReferenceDataContext.Provider>;
}

export function useReferenceData() {
  const ctx = useContext(ReferenceDataContext);
  if (!ctx) throw new Error('useReferenceData precisa estar dentro de <ReferenceDataProvider>.');
  return ctx;
}
