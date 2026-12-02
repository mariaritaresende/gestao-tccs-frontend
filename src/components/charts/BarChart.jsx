/**
 * Barras horizontais: ideal para nomes longos (curso, orientador, departamento).
 * O rótulo e o número são HTML (quebram linha no celular); a barra é um SVG
 * com largura em porcentagem, proporcional ao maior valor.
 *
 * data: [{ label, value }]
 */
import { chartColor } from './palette.js';

export default function BarChart({ data, colorIndex = 0 }) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <ul className="bars">
      {data.map((d) => (
        <li key={d.label} className="bar-row">
          <div className="bar-head">
            <span className="bar-label" title={d.label}>
              {d.label}
            </span>
            <strong>{d.value}</strong>
          </div>
          <svg className="bar-svg" width="100%" height="10" role="presentation">
            <rect width="100%" height="10" rx="5" fill="var(--surface-2)" />
            <rect width={`${(d.value / max) * 100}%`} height="10" rx="5" fill={chartColor(colorIndex)} />
          </svg>
        </li>
      ))}
    </ul>
  );
}
