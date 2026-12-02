/**
 * Gráfico de rosca desenhado em SVG, sem biblioteca.
 *
 * Cada fatia é um <circle> com stroke-dasharray: o traço visível tem o
 * tamanho proporcional ao valor, e stroke-dashoffset empurra a fatia para
 * depois das anteriores. O círculo inteiro é girado -90° para começar no topo.
 *
 * data: [{ label, value }]
 */
import { chartColor } from './palette.js';

const RADIUS = 70;
const STROKE = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function DonutChart({ data, centerLabel = 'TCCs' }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  let offset = 0;

  return (
    <div className="donut">
      <svg
        className="donut-svg"
        viewBox="0 0 200 200"
        role="img"
        aria-label={data.map((d) => `${d.label}: ${d.value}`).join(', ')}
      >
        <g transform="rotate(-90 100 100)">
          <circle cx="100" cy="100" r={RADIUS} fill="none" stroke="var(--surface-2)" strokeWidth={STROKE} />
          {total > 0 &&
            data.map((d, i) => {
              const length = (d.value / total) * CIRCUMFERENCE;
              const circle = (
                <circle
                  key={d.label}
                  cx="100"
                  cy="100"
                  r={RADIUS}
                  fill="none"
                  stroke={chartColor(i)}
                  strokeWidth={STROKE}
                  strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
                  strokeDashoffset={-offset}
                >
                  <title>{`${d.label}: ${d.value}`}</title>
                </circle>
              );
              offset += length;
              return circle;
            })}
        </g>
        <text x="100" y="100" textAnchor="middle" className="donut-total">
          {total}
        </text>
        <text x="100" y="122" textAnchor="middle" className="donut-caption">
          {centerLabel}
        </text>
      </svg>

      <ul className="legend">
        {data.map((d, i) => (
          <li key={d.label}>
            <span className="legend-dot" style={{ background: chartColor(i) }} aria-hidden="true" />
            <span className="legend-label">{d.label}</span>
            <strong>{d.value}</strong>
            <span className="muted small">{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
