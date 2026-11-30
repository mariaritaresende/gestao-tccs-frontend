import { useEffect, useState } from 'react';

/**
 * Devolve `value` só depois que ele ficar `delay` ms sem mudar.
 * Na busca pelo servidor, digitar "maria" gera 1 requisição em vez de 5.
 */
export function useDebounce(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
