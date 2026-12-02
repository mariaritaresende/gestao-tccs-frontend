/**
 * Etiqueta colorida com o status do TCC.
 * A cor vem da classe status-0 ... status-3 (veja styles/tcc.css).
 */
import { STATUS, labelOf } from '../constants.js';
import '../styles/tcc.css';

export default function StatusBadge({ status }) {
  const value = String(status ?? '0');
  return <span className={`status-badge status-${value}`}>{labelOf(STATUS, value) || value}</span>;
}
