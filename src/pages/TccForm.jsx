/**
 * Cadastro (/tccs/novo) e edição (/tccs/:id/editar) de TCC, com upload do PDF.
 *
 * Por que FormData e não JSON?
 * JSON só carrega texto. Para enviar um arquivo binário (o PDF), o navegador monta
 * um corpo multipart/form-data, com cada campo em uma "parte". Por isso o envio usa
 * tccsApi.createWithFile / updateWithFile, que mandam o FormData via XMLHttpRequest
 * e informam o progresso do upload (o fetch não informa).
 *
 * Erros de validação do DRF chegam como { "titulo": ["Este campo é obrigatório."] };
 * o client.js transforma isso em err.fieldErrors.titulo, que aparece embaixo do campo.
 */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAsync } from '../hooks/useAsync.js';
import { useReferenceData } from '../context/ReferenceData.jsx';
import { useToast } from '../components/ToastContext.jsx';
import Field from '../components/Field.jsx';
import FileDropzone from '../components/FileDropzone.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { tccsApi } from '../api/services.js';
import { IDIOMAS, SEMESTRES, STATUS, TIPOS } from '../constants.js';
import { fileNameFromUrl } from '../utils/files.js';
import '../styles/tcc.css';

/**
 * Campos do formulário, na ordem em que aparecem, agrupados em seções.
 * options: lista fixa (constants.js) | optionsFrom: lista da API (ReferenceData).
 */
const SECTIONS = [
  {
    title: 'Dados do trabalho',
    fields: [
      { name: 'titulo', label: 'Título', required: true, maxLength: 255, wide: true },
      { name: 'resumo', label: 'Resumo', type: 'textarea', required: true, wide: true },
      {
        name: 'palavras_chave',
        label: 'Palavras-chave',
        required: true,
        maxLength: 255,
        wide: true,
        placeholder: 'sistemas web, React, gestão acadêmica',
        hint: 'Separe por vírgulas.',
      },
      { name: 'tipo', label: 'Tipo', type: 'select', required: true, options: TIPOS },
      { name: 'idioma', label: 'Idioma', type: 'select', required: true, options: IDIOMAS },
      {
        name: 'semestre_letivo_defesa',
        label: 'Semestre da defesa',
        type: 'select',
        options: SEMESTRES,
        hint: 'Opcional.',
      },
      { name: 'status', label: 'Status', type: 'select', required: true, options: STATUS },
    ],
  },
  {
    title: 'Aluno e orientação',
    fields: [
      { name: 'aluno', label: 'Aluno', type: 'select', required: true, optionsFrom: 'alunos', wide: true },
      { name: 'orientador', label: 'Orientador', type: 'select', required: true, optionsFrom: 'professores' },
      {
        name: 'coorientador',
        label: 'Coorientador',
        type: 'select',
        optionsFrom: 'professores',
        hint: 'Opcional. Deixe em branco se não houver.',
      },
    ],
  },
  {
    title: 'Banca',
    fields: [
      {
        name: 'presidente',
        label: 'Presidente',
        type: 'select',
        required: true,
        optionsFrom: 'professores',
        hint: 'Normalmente é o orientador.',
      },
      { name: 'primeiro_membro', label: '1º membro', type: 'select', required: true, optionsFrom: 'professores' },
      { name: 'segundo_membro', label: '2º membro', type: 'select', required: true, optionsFrom: 'professores' },
    ],
  },
];

const FIELDS = SECTIONS.flatMap((s) => s.fields);
const FIELD_NAMES = new Set([...FIELDS.map((f) => f.name), 'arquivo']);

function initialValues(tcc) {
  const values = Object.fromEntries(FIELDS.map((f) => [f.name, tcc?.[f.name] != null ? String(tcc[f.name]) : '']));
  if (!tcc) values.status = '0'; // padrão do models.py: Em Elaboração
  return values;
}

/** Validação no navegador, antes de enviar. O backend valida de novo. */
function validate(values) {
  const errors = {};
  FIELDS.forEach((f) => {
    const v = values[f.name].trim();
    if (f.required && !v) errors[f.name] = 'Campo obrigatório.';
    else if (f.maxLength && v.length > f.maxLength) errors[f.name] = `Máximo de ${f.maxLength} caracteres.`;
  });
  if (!errors.coorientador && values.coorientador && values.coorientador === values.orientador) {
    errors.coorientador = 'O coorientador precisa ser diferente do orientador.';
  }
  return errors;
}

/** Carrega o TCC (na edição) e só então monta o formulário com os valores dele. */
export default function TccForm() {
  const { id } = useParams();
  const isEdit = id !== undefined;

  const { data: tcc, error, reload } = useAsync(
    (signal) => (isEdit ? tccsApi.get(id, { signal }) : Promise.resolve(null)),
    [id]
  );

  // useAsync mantém o dado anterior enquanto carrega: só usa o TCC se for o desta URL.
  const current = isEdit && tcc && String(tcc.id) === String(id) ? tcc : null;

  if (isEdit && error && !current) {
    return (
      <section className="page">
        <Link to="/tccs" className="back-link">
          ← TCCs
        </Link>
        <ErrorState
          error={error}
          title={error.status === 404 ? 'TCC não encontrado' : undefined}
          onRetry={error.status === 404 ? undefined : reload}
        />
      </section>
    );
  }
  if (isEdit && !current) return <Loading />;

  // key: ao trocar de TCC, o formulário começa do zero com os valores do novo.
  return <TccFormContent key={current?.id ?? 'novo'} tcc={current} />;
}

function TccFormContent({ tcc }) {
  const isEdit = Boolean(tcc);
  const ref = useReferenceData();
  const toast = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState(() => initialValues(tcc));
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState(null);
  const [file, setFile] = useState(null); // PDF novo escolhido agora
  const [removeCurrent, setRemoveCurrent] = useState(false); // remover o PDF que já existe
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(null); // 0 a 100 durante o envio

  const currentName = tcc?.arquivo && !removeCurrent ? fileNameFromUrl(tcc.arquivo) : '';
  const backTo = isEdit ? `/tccs/${tcc.id}` : '/tccs';

  const handleChange = (name, value) => {
    setValues((v) => {
      const next = { ...v, [name]: value };
      // Facilita o cadastro: o orientador vira presidente se o presidente ainda estiver vazio.
      if (name === 'orientador' && !v.presidente) next.presidente = value;
      return next;
    });
    setErrors((e) => {
      const next = { ...e, [name]: undefined };
      // Se o presidente foi preenchido automaticamente, o erro dele também some.
      if (name === 'orientador' && !values.presidente) next.presidente = undefined;
      return next;
    });
  };

  const focusField = (name) => document.getElementById(`field-${name}`)?.focus();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setGeneralError(null);

    const localErrors = validate(values);
    if (Object.keys(localErrors).length) {
      setErrors(localErrors);
      focusField(Object.keys(localErrors)[0]);
      return;
    }

    // Monta o corpo multipart: um campo de texto por parte, mais o arquivo.
    const formData = new FormData();
    FIELDS.forEach((f) => formData.append(f.name, values[f.name].trim()));
    if (file) formData.append('arquivo', file);
    else if (isEdit && removeCurrent) formData.append('arquivo', ''); // vazio = remover o PDF

    setSaving(true);
    setProgress(file ? 0 : null);
    try {
      const saved = isEdit
        ? await tccsApi.updateWithFile(tcc.id, formData, setProgress)
        : await tccsApi.createWithFile(formData, setProgress);
      toast.success(isEdit ? 'TCC atualizado com sucesso.' : 'TCC cadastrado com sucesso.');
      navigate(`/tccs/${saved.id}`);
    } catch (err) {
      const fieldErrors = err.fieldErrors || {};
      const known = Object.fromEntries(Object.entries(fieldErrors).filter(([name]) => FIELD_NAMES.has(name)));
      const unknown = Object.entries(fieldErrors).filter(([name]) => !FIELD_NAMES.has(name));
      setErrors(known);
      if (Object.keys(known).length && unknown.length === 0) {
        setGeneralError('Verifique os campos destacados.');
        const first = FIELDS.find((f) => known[f.name]);
        if (first) focusField(first.name);
      } else {
        setGeneralError(unknown.length ? unknown.map(([k, v]) => `${k}: ${v}`).join(' ') : err.message);
      }
      setSaving(false);
      setProgress(null);
    }
  };

  return (
    <section className="page">
      <Link to={backTo} className="back-link">
        ← {isEdit ? 'Voltar ao TCC' : 'TCCs'}
      </Link>
      <header className="page-header">
        <div>
          <h1>{isEdit ? 'Editar TCC' : 'Cadastrar TCC'}</h1>
          {isEdit && <p className="muted">{tcc.titulo}</p>}
        </div>
      </header>

      <form className="tcc-form" onSubmit={handleSubmit} noValidate>
        {generalError && (
          <div className="banner banner-error" role="alert">
            {generalError}
          </div>
        )}

        {SECTIONS.map((section) => (
          <fieldset key={section.title} className="form-section" disabled={saving}>
            <legend>{section.title}</legend>
            <div className="form-cols">
              {section.fields.map((f) => {
                const options = f.optionsFrom ? ref.options(f.optionsFrom) : f.options;
                return (
                  <div key={f.name} className={f.wide ? 'col-wide' : undefined}>
                    <Field
                      name={f.name}
                      label={f.label}
                      type={f.type}
                      value={values[f.name]}
                      onChange={handleChange}
                      error={errors[f.name]}
                      hint={
                        f.optionsFrom && ref.loading
                          ? 'Carregando opções…'
                          : f.optionsFrom && options.length === 0
                            ? `Nenhum item cadastrado em ${f.optionsFrom}.`
                            : f.hint
                      }
                      required={f.required}
                      maxLength={f.maxLength}
                      placeholder={f.placeholder}
                      options={options}
                    />
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}

        <fieldset className="form-section" disabled={saving}>
          <legend>Arquivo</legend>
          <FileDropzone
            file={file}
            onChange={(f) => {
              setFile(f);
              setErrors((e) => ({ ...e, arquivo: undefined }));
            }}
            currentName={currentName}
            onRemoveCurrent={() => setRemoveCurrent(true)}
            error={errors.arquivo}
            disabled={saving}
          />
          {removeCurrent && !file && (
            <div className="banner banner-warning">
              O PDF atual será removido ao salvar.{' '}
              <button type="button" className="link-button" onClick={() => setRemoveCurrent(false)}>
                Desfazer
              </button>
            </div>
          )}
        </fieldset>

        {progress !== null && (
          <div className="upload-progress" role="status">
            <progress max="100" value={progress} aria-label="Progresso do envio do PDF" />
            <span>{progress < 100 ? `Enviando PDF… ${progress}%` : 'PDF enviado, salvando…'}</span>
          </div>
        )}

        <div className="form-actions">
          <button type="button" className="btn" onClick={() => navigate(backTo)} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Salvando…' : isEdit ? 'Salvar alterações' : 'Cadastrar TCC'}
          </button>
        </div>
      </form>
    </section>
  );
}
