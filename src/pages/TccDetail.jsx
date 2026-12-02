/**
 * Detalhe do TCC (/tccs/:id): todos os campos com nomes (não ids), troca de status,
 * visualizar/baixar o PDF, editar e excluir.
 *
 * A API devolve aluno, orientador e banca só como número (ex.: orientador: 7);
 * os nomes vêm do ReferenceData, que já tem as listas de alunos e professores.
 */
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAsync } from '../hooks/useAsync.js';
import { useReferenceData } from '../context/ReferenceData.jsx';
import { useToast } from '../components/ToastContext.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import StatusChanger from '../components/StatusChanger.jsx';
import PdfViewerModal from '../components/PdfViewerModal.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { tccsApi } from '../api/services.js';
import { downloadFile, fileNameFromUrl } from '../utils/files.js';
import '../styles/tcc.css';

export default function TccDetail() {
  const { id } = useParams();
  const ref = useReferenceData();
  const toast = useToast();
  const navigate = useNavigate();

  const [viewing, setViewing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [deleting, setDeleting] = useState(null); // null | { busy }

  const { data: tcc, loading, error, reload, setData } = useAsync(
    (signal) => tccsApi.get(id, { signal }),
    [id]
  );

  // useAsync mantém o dado anterior enquanto carrega: não mostra o TCC de outra URL.
  const isOther = tcc && String(tcc.id) !== String(id);
  if (loading && (!tcc || isOther)) return <Loading />;
  if (error && (!tcc || isOther)) {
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

  const aluno = ref.byId.alunos.get(tcc.aluno);
  const curso = aluno ? ref.byId.cursos.get(aluno.curso) : null;

  // Link para a página do professor (feita pela Maria Rita), ou "—" se não houver.
  const professor = (profId) =>
    profId ? (
      <Link to={`/professores/${profId}`}>{ref.label('professores', profId) || `Professor #${profId}`}</Link>
    ) : (
      '—'
    );

  const info = [
    ['Aluno', aluno ? <Link to={`/alunos/${aluno.id}`}>{aluno.nome}</Link> : `Aluno #${tcc.aluno}`],
    ['Matrícula', aluno?.matricula || '—'],
    ['Curso', curso?.nome || '—'],
    ['Tipo', tcc.tipo_display],
    ['Idioma', tcc.idioma_display],
    ['Semestre da defesa', tcc.semestre_letivo_defesa || '—'],
    ['Orientador', professor(tcc.orientador)],
    ['Coorientador', professor(tcc.coorientador)],
  ];

  const banca = [
    ['Presidente', professor(tcc.presidente)],
    ['1º membro', professor(tcc.primeiro_membro)],
    ['2º membro', professor(tcc.segundo_membro)],
  ];

  const palavras = String(tcc.palavras_chave || '')
    .split(/[,;]/)
    .map((p) => p.trim())
    .filter(Boolean);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadFile(tcc.arquivo);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloading(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting({ busy: true });
    try {
      await tccsApi.remove(tcc.id);
      toast.success('TCC excluído.');
      navigate('/tccs');
    } catch (err) {
      toast.error(err.message);
      setDeleting({ busy: false });
    }
  };

  return (
    <section className="page">
      <Link to="/tccs" className="back-link">
        ← TCCs
      </Link>

      <header className="page-header">
        <div className="tcc-title">
          <h1>{tcc.titulo}</h1>
          <div className="tcc-status-line">
            <span className="muted">Status:</span>
            <StatusChanger tcc={tcc} onChanged={setData} />
          </div>
        </div>
        <div className="row-actions">
          <Link to={`/tccs/${tcc.id}/editar`} className="btn">
            Editar
          </Link>
          <button type="button" className="btn btn-danger-ghost" onClick={() => setDeleting({ busy: false })}>
            Excluir
          </button>
        </div>
      </header>

      <dl className="info-grid">
        {info.map(([label, value]) => (
          <div key={label} className="info-item">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="section-title">Banca</h2>
      <dl className="info-grid">
        {banca.map(([label, value]) => (
          <div key={label} className="info-item">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="section-title">Resumo</h2>
      <div className="text-card">
        <p className="tcc-resumo">{tcc.resumo}</p>
        {palavras.length > 0 && (
          <div className="chips" aria-label="Palavras-chave">
            {palavras.map((p) => (
              <span key={p} className="chip">
                {p}
              </span>
            ))}
          </div>
        )}
      </div>

      <h2 className="section-title">Arquivo</h2>
      {tcc.arquivo ? (
        <div className="file-card">
          <span className="file-icon" aria-hidden="true">PDF</span>
          <div className="file-info">
            <strong>{fileNameFromUrl(tcc.arquivo)}</strong>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => setViewing(true)}>
            Visualizar
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={handleDownload} disabled={downloading}>
            {downloading ? 'Baixando…' : 'Baixar'}
          </button>
        </div>
      ) : (
        <div className="state state-empty">
          <strong>Nenhum PDF anexado</strong>
          <Link to={`/tccs/${tcc.id}/editar`} className="btn">
            Anexar PDF
          </Link>
        </div>
      )}

      <PdfViewerModal tcc={viewing ? tcc : null} onClose={() => setViewing(false)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Excluir TCC?"
        confirmLabel="Excluir"
        danger
        busy={deleting?.busy}
        onCancel={() => !deleting?.busy && setDeleting(null)}
        onConfirm={confirmDelete}
      >
        <p>
          <strong>{tcc.titulo}</strong> será excluído permanentemente.
        </p>
      </ConfirmDialog>
    </section>
  );
}
