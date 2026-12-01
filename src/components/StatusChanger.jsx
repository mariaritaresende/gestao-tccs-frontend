/**
 * Troca o status do TCC direto na tabela ou no detalhe.
 *
 * Envia PATCH /api/tccs/<id>/ com JSON { status: '2' }: só esse campo muda,
 * então não é preciso reenviar o PDF nem os outros campos (PATCH = atualização parcial).
 *
 * O <select> é controlado pelo status que veio da API: se a requisição falhar,
 * ele volta sozinho para o valor antigo, porque tcc.status não mudou.
 * Quando dá certo, onChanged(tccAtualizado) avisa a tela para trocar o registro.
 */
import { useState } from 'react';
import { tccsApi } from '../api/services.js';
import { STATUS, labelOf } from '../constants.js';
import { useToast } from './ToastContext.jsx';
import '../styles/tcc.css';

export default function StatusChanger({ tcc, onChanged }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const current = String(tcc.status ?? '0');

  const handleChange = async (event) => {
    const next = event.target.value;
    if (next === current) return;
    setBusy(true);
    try {
      const updated = await tccsApi.alterarStatus(tcc.id, next);
      onChanged?.(updated);
      toast.success(`Status alterado para "${labelOf(STATUS, next)}".`);
    } catch (err) {
      toast.error(`Não foi possível alterar o status: ${err.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <select
      className={`status-select status-${current}${busy ? ' is-busy' : ''}`}
      value={current}
      onChange={handleChange}
      disabled={busy}
      aria-label={`Status do TCC ${tcc.titulo}`}
      title="Alterar status"
    >
      {STATUS.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
  );
}
