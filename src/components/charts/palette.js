/**
 * Cores dos gráficos. Vêm de variáveis CSS (--chart-1 ... --chart-8 em global.css),
 * então mudam sozinhas quando o tema escuro é ligado.
 */
export const chartColor = (index) => `var(--chart-${(index % 8) + 1})`;
