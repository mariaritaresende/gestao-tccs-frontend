/**
 * Mostra o PDF do TCC numa janela, com botões para baixar e abrir em nova aba.
 *
 * O Django envia X-Frame-Options: DENY, então <iframe src="http://.../media/x.pdf">
 * fica em branco. Aqui o arquivo é baixado com fetch, vira um Blob e ganha uma URL
 * local (blob:...), que o <iframe> aceita. Ao fechar, URL.revokeObjectURL libera a memória.
 *
 * Props: tcc (precisa de tcc.arquivo e tcc.titulo) e onClose. Abre quando tcc != null.
 */
import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { Loading } from './States.jsx';
import { fetchFileBlob, fileNameFromUrl, saveBlobUrl } from '../utils/files.js';
import '../styles/tcc.css';

export default function PdfViewerModal({ tcc, onClose }) {
  const url = tcc?.arquivo || null;
  // `src` guarda de qual URL é o resultado, para nunca mostrar o PDF do TCC anterior.
  const [loaded, setLoaded] = useState({ src: null, blobUrl: null, error: null });
  const state =
    loaded.src === url ? { ...loaded, loading: false } : { blobUrl: null, error: null, loading: Boolean(url) };

  useEffect(() => {
    if (!url) return undefined;
    const controller = new AbortController();
    let blobUrl = null;

    fetchFileBlob(url, { signal: controller.signal })
      .then((blob) => {
        blobUrl = URL.createObjectURL(blob);
        setLoaded({ src: url, blobUrl, error: null });
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setLoaded({ src: url, blobUrl: null, error: err });
      });

    // Ao fechar o modal (ou trocar de TCC): cancela o download e libera a URL blob.
    return () => {
      controller.abort();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      setLoaded({ src: null, blobUrl: null, error: null }); // URL revogada não pode ser reaproveitada
    };
  }, [url]);

  const fileName = url ? fileNameFromUrl(url) : 'tcc.pdf';

  return (
    <Modal
      open={Boolean(tcc)}
      title={tcc?.titulo || 'PDF do TCC'}
      onClose={onClose}
      size="lg"
      footer={
        <>
          {state.blobUrl && (
            <a className="btn" href={state.blobUrl} target="_blank" rel="noreferrer">
              Abrir em nova aba
            </a>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={!state.blobUrl}
            onClick={() => saveBlobUrl(state.blobUrl, fileName)}
          >
            Baixar PDF
          </button>
        </>
      }
    >
      {state.loading ? (
        <Loading label="Carregando o PDF…" />
      ) : state.error ? (
        <div className="banner banner-error" role="alert">
          {state.error.message}
        </div>
      ) : state.blobUrl ? (
        <iframe className="pdf-frame" src={state.blobUrl} title={`PDF: ${tcc.titulo}`} />
      ) : null}
    </Modal>
  );
}
