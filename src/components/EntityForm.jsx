/**
 * Formulário gerado a partir de entity.fields (veja pages/entities.js).
 * Serve para criar (row = null) e para editar (row = registro existente).
 * Erros de validação do backend (ex.: sigla duplicada) aparecem no campo certo.
 */
import { useState } from 'react';
import Field from './Field.jsx';
import Modal from './Modal.jsx';
import { useReferenceData } from '../context/ReferenceData.jsx';
import { friendlyFieldError, toFormValues, toPayload, validate } from '../pages/entities.js';

export default function EntityForm({ entity, row, onSaved, onCancel }) {
  const ref = useReferenceData();
  const isEdit = Boolean(row);
  const [values, setValues] = useState(() => toFormValues(entity, row));
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState(null);
  const [saving, setSaving] = useState(false);
  const formId = `form-${entity.key}`;

  const handleChange = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    // Ao corrigir um campo, a mensagem de erro dele some.
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  };

  const focusField = (name) => document.getElementById(`field-${name}`)?.focus();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setGeneralError(null);

    const localErrors = validate(entity, values);
    if (Object.keys(localErrors).length) {
      setErrors(localErrors);
      focusField(Object.keys(localErrors)[0]);
      return;
    }

    setSaving(true);
    try {
      const payload = toPayload(entity, values);
      const saved = isEdit ? await entity.api.update(row.id, payload) : await entity.api.create(payload);
      onSaved(saved, isEdit);
    } catch (err) {
      const known = Object.fromEntries(
        Object.entries(err.fieldErrors || {})
          .filter(([name]) => entity.fields.some((f) => f.name === name))
          .map(([name, msg]) => [name, friendlyFieldError(entity, name, msg)])
      );
      setErrors(known);
      const unknownFieldErrors = Object.entries(err.fieldErrors || {}).filter(([name]) => !(name in known));
      if (Object.keys(known).length && unknownFieldErrors.length === 0) {
        focusField(Object.keys(known)[0]);
      } else {
        setGeneralError(
          unknownFieldErrors.length ? unknownFieldErrors.map(([k, v]) => `${k}: ${v}`).join(' ') : err.message
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const title = `${isEdit ? 'Editar' : 'Cadastrar'} ${entity.singular}`;

  return (
    <Modal
      open
      title={title}
      onClose={onCancel}
      closeDisabled={saving}
      footer={
        <>
          <button type="button" className="btn" onClick={onCancel} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Cadastrar'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="form-grid">
        {generalError && (
          <div className="banner banner-error" role="alert">
            {generalError}
          </div>
        )}
        {entity.fields.map((f) => {
          const options = f.optionsFrom ? ref.options(f.optionsFrom) : f.options;
          return (
            <Field
              key={f.name}
              name={f.name}
              label={f.label}
              type={f.type}
              value={values[f.name]}
              onChange={handleChange}
              error={errors[f.name]}
              hint={f.optionsFrom && options.length === 0 ? `Nenhum item cadastrado em ${f.optionsFrom}.` : f.hint}
              required={f.required}
              maxLength={f.maxLength}
              placeholder={f.placeholder}
              options={options}
              disabled={saving}
            />
          );
        })}
      </form>
    </Modal>
  );
}
