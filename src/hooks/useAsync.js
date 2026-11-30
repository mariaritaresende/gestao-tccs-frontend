import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Executa uma função assíncrona (normalmente uma chamada à API) e devolve
 * { data, error, loading, reload, setData }.
 *
 * - Roda de novo sempre que algo em `deps` muda (ex.: o termo de busca).
 * - Cancela a requisição anterior (AbortController) quando chega uma nova,
 *   então uma resposta atrasada nunca sobrescreve uma mais recente.
 * - Mantém os dados anteriores enquanto carrega, para a tabela não "piscar"
 *   a cada letra digitada na busca.
 *
 * Uso: const { data, loading, error, reload } =
 *        useAsync((signal) => alunosApi.list({ search }, { signal }), [search]);
 */
export function useAsync(asyncFn, deps = []) {
  const [state, setState] = useState({ data: undefined, error: null, loading: true });
  const [version, setVersion] = useState(0);
  const fnRef = useRef(asyncFn);
  fnRef.current = asyncFn;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setState((s) => ({ ...s, loading: true, error: null }));

    Promise.resolve()
      .then(() => fnRef.current(controller.signal))
      .then((data) => {
        if (active) setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (!active || error?.name === 'AbortError') return;
        setState((s) => ({ data: s.data, error, loading: false }));
      });

    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback(
    (updater) =>
      setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })),
    []
  );

  return { ...state, reload, setData };
}
