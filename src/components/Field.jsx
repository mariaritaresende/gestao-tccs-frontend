/**
 * Campo de formulário com rótulo, dica e mensagem de erro.
 * type: 'text' (padrão) | 'select' | 'textarea' | qualquer type de <input>.
 * onChange recebe (name, value), para um único handler servir o formulário inteiro.
 */
export default function Field({
  label,
  name,
  type = 'text',
  value,
  onChange,
  error,
  hint,
  required,
  options = [],
  placeholder,
  maxLength,
  disabled,
  autoFocus,
}) {
  const id = `field-${name}`;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const common = {
    id,
    name,
    value: value ?? '',
    onChange: (e) => onChange(name, e.target.value),
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy,
    required,
    disabled,
    autoFocus,
  };

  let control;
  if (type === 'select') {
    control = (
      <select {...common}>
        <option value="">Selecione…</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  } else if (type === 'textarea') {
    control = <textarea rows={4} placeholder={placeholder} maxLength={maxLength} {...common} />;
  } else {
    control = <input type={type} placeholder={placeholder} maxLength={maxLength} autoComplete="off" {...common} />;
  }

  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>
        {label}
        {required && <span className="required" aria-hidden="true"> *</span>}
      </label>
      {control}
      {error ? (
        <small className="field-error" id={`${id}-error`} role="alert">
          {error}
        </small>
      ) : hint ? (
        <small className="field-hint" id={`${id}-hint`}>
          {hint}
        </small>
      ) : null}
    </div>
  );
}
