/**
 * Listas fixas do TCC, copiadas das choices do models.py do professor.
 * Usadas nos <select> do formulário, nos filtros da listagem e no StatusBadge.
 *
 * O `value` é exatamente o que a API espera e devolve (ex.: status '2');
 * o `label` é o texto mostrado na tela.
 */

export const STATUS = [
  { value: '0', label: 'Em Elaboração' },
  { value: '1', label: 'Enviado' },
  { value: '2', label: 'Aprovado' },
  { value: '3', label: 'Reprovado' },
];

export const TIPOS = [
  { value: 'MONOGRAFIA', label: 'Monografia' },
  { value: 'RELATORIO_ESTAGIO', label: 'Relatório de Estágio' },
  { value: 'RELATORIO_TECNICO', label: 'Relatório Técnico' },
  { value: 'ARTIGO', label: 'Artigo' },
];

export const IDIOMAS = [
  { value: 'PT', label: 'Português' },
  { value: 'EN', label: 'Inglês' },
];

export const SEMESTRES = [
  '2020/1', '2020/2',
  '2021/1', '2021/2',
  '2022/1', '2022/2',
  '2023/1', '2023/2',
  '2024/1', '2024/2',
  '2025/1', '2025/2',
  '2026/1',
].map((s) => ({ value: s, label: s }));

/** Texto de um valor: labelOf(TIPOS, 'ARTIGO') -> 'Artigo'. */
export function labelOf(list, value) {
  return list.find((item) => item.value === String(value ?? ''))?.label ?? '';
}
