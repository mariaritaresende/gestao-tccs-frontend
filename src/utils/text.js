/** Remove acentos e deixa minúsculo: "Ciência" -> "ciencia". Usado na busca local. */
export function normalize(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

/**
 * Compara dois valores para ordenação. Números são comparados como números,
 * textos em ordem alfabética do português ("Á" junto com "A", "G010" < "G014").
 * Valores vazios vão sempre para o fim.
 */
export function compareValues(a, b) {
  const emptyA = a === null || a === undefined || a === '';
  const emptyB = b === null || b === undefined || b === '';
  if (emptyA && emptyB) return 0;
  if (emptyA) return 1;
  if (emptyB) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return collator.compare(String(a), String(b));
}

/** plural(1, 'aluno', 'alunos') -> "1 aluno"; plural(3, ...) -> "3 alunos" */
export function plural(count, singular, pluralForm) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
