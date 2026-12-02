/**
 * Colunas verticais em SVG: boas para sequências (semestres de defesa).
 * O SVG tem largura mínima proporcional ao número de colunas; se não couber
 * (celular), o contêiner .chart-scroll rola na horizontal.
 *
 * data: [{ label, value }]
 */
import { chartColor } from './palette.js';

const COL_W = 64;
const HEIGHT = 190;
const TOP = 22; // espaço para o número acima da coluna
const BOTTOM = 28; // espaço para o rótulo abaixo

export default function ColumnChart({ data, colorIndex = 2 }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const width = Math.max(data.length * COL_W, 240);
  const plot = HEIGHT - TOP - BOTTOM;

  return (
    <div className="chart-scroll">
      <svg
        className="columns-svg"
        viewBox={`0 0 ${width} ${HEIGHT}`}
        style={{ minWidth: `${width}px` }}
        role="img"
        aria-label={data.map((d) => `${d.label}: ${d.value}`).join(', ')}
      >
        <line x1="0" x2={width} y1={HEIGHT - BOTTOM} y2={HEIGHT - BOTTOM} stroke="var(--border)" />
        {data.map((d, i) => {
          const h = (d.value / max) * plot;
          const x = i * COL_W + COL_W / 2;
          return (
            <g key={d.label}>
              <rect
                x={x - 17}
                y={HEIGHT - BOTTOM - h}
                width="34"
                height={h}
                rx="4"
                fill={chartColor(colorIndex)}
              >
                <title>{`${d.label}: ${d.value}`}</title>
              </rect>
              <text x={x} y={HEIGHT - BOTTOM - h - 6} textAnchor="middle" className="chart-value">
                {d.value}
              </text>
              <text x={x} y={HEIGHT - 8} textAnchor="middle" className="chart-tick">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
