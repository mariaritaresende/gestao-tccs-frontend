/**
 * Área para escolher o PDF do TCC: arrastar e soltar ou clicar para abrir o seletor.
 *
 * Props:
 *  - file: File escolhido agora (ou null)
 *  - onChange(file | null)
 *  - currentName: nome do PDF que o TCC já tem (na edição), ou ''
 *  - onRemoveCurrent(): marca o PDF atual para ser removido
 *  - error: mensagem vinda do formulário/backend
 *
 * Arquivos que não são PDF são recusados aqui mesmo, antes de qualquer envio.
 */
import { useId, useRef, useState } from 'react';
import { formatBytes, isPdf } from '../utils/files.js';
import '../styles/tcc.css';

export default function FileDropzone({ file, onChange, currentName, onRemoveCurrent, error, disabled }) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState(null);

  const pick = (chosen) => {
    if (!chosen) return;
    if (!isPdf(chosen)) {
      setLocalError(`"${chosen.name}" não é um PDF. Escolha um arquivo .pdf.`);
      return;
    }
    setLocalError(null);
    onChange(chosen);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files;
    if (dropped.length > 1) {
      setLocalError('Envie apenas um arquivo.');
      return;
    }
    pick(dropped[0]);
  };

  const clearChosen = () => {
    onChange(null);
    setLocalError(null);
    // Permite escolher o mesmo arquivo de novo (sem isso o onChange do input não dispara).
    if (inputRef.current) inputRef.current.value = '';
  };

  const shownError = localError || error;

  return (
    <div className={`field${shownError ? ' has-error' : ''}`}>
      <label htmlFor={inputId}>Arquivo PDF</label>

      {file ? (
        <div className="file-card">
          <span className="file-icon" aria-hidden="true">PDF</span>
          <div className="file-info">
            <strong>{file.name}</strong>
            <span className="muted small">
              {formatBytes(file.size)}
              {currentName ? ' · substituirá o arquivo atual ao salvar' : ''}
            </span>
          </div>
          <button type="button" className="btn btn-sm" onClick={clearChosen} disabled={disabled}>
            Remover
          </button>
        </div>
      ) : currentName ? (
        <div className="file-card">
          <span className="file-icon" aria-hidden="true">PDF</span>
          <div className="file-info">
            <strong>{currentName}</strong>
            <span className="muted small">Arquivo atual</span>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => inputRef.current?.click()} disabled={disabled}>
            Trocar
          </button>
          <button type="button" className="btn btn-sm btn-danger-ghost" onClick={onRemoveCurrent} disabled={disabled}>
            Remover
          </button>
        </div>
      ) : (
        <div
          className={`dropzone${dragging ? ' is-dragging' : ''}${disabled ? ' is-disabled' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => !disabled && inputRef.current?.click()}
        >
          <strong>Arraste o PDF para cá</strong>
          <span className="muted small">ou</span>
          <button
            type="button"
            className="btn btn-sm"
            disabled={disabled}
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
          >
            Escolher arquivo
          </button>
          <span className="muted small">Opcional. Apenas arquivos .pdf.</span>
        </div>
      )}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        tabIndex={-1}
        disabled={disabled}
        onChange={(e) => pick(e.target.files?.[0])}
        aria-describedby={shownError ? `${inputId}-error` : undefined}
      />

      {shownError && (
        <small className="field-error" id={`${inputId}-error`} role="alert">
          {shownError}
        </small>
      )}
    </div>
  );
}
