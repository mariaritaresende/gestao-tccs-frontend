/**
 * Funções para lidar com o PDF do TCC.
 *
 * Por que baixar o arquivo em vez de usar a URL direto?
 * O Django responde com o cabeçalho X-Frame-Options: DENY (XFrameOptionsMiddleware
 * no settings.py), então o navegador se recusa a mostrar a URL do PDF dentro de um
 * <iframe>. Além disso, o atributo download do <a> é ignorado quando o link aponta
 * para outro endereço (localhost:8000 x localhost:5173).
 * A solução é buscar o arquivo com fetch, guardar como Blob e criar uma URL local
 * (blob:...) com URL.createObjectURL: essa URL pode ir no <iframe> e no download.
 */

/** Aceita o arquivo se o tipo for PDF ou se o nome terminar em .pdf. */
export function isPdf(file) {
  return Boolean(file) && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name || ''));
}

/** 1536 -> "1,5 KB" */
export function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${units[unit]}`;
}

/** "http://127.0.0.1:8000/media/tccs/meu%20tcc.pdf" -> "meu tcc.pdf" */
export function fileNameFromUrl(url, fallback = 'tcc.pdf') {
  try {
    const last = new URL(url).pathname.split('/').filter(Boolean).pop();
    return last ? decodeURIComponent(last) : fallback;
  } catch {
    return fallback;
  }
}

/** Baixa o arquivo da API e devolve um Blob. Lança Error com mensagem amigável. */
export async function fetchFileBlob(url, { signal } = {}) {
  let response;
  try {
    response = await fetch(url, { signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new Error('Não foi possível baixar o arquivo. Confira se o backend está rodando.');
  }
  if (response.status === 404) {
    throw new Error('O arquivo não foi encontrado no servidor (pode ter sido apagado da pasta media/).');
  }
  if (!response.ok) throw new Error(`Erro ao baixar o arquivo (HTTP ${response.status}).`);
  const blob = await response.blob();
  // Garante o tipo certo para o navegador abrir como PDF no <iframe>.
  return blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' });
}

/** Faz o navegador salvar uma URL blob: com o nome informado. */
export function saveBlobUrl(blobUrl, fileName) {
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Baixa o PDF de uma vez (usado no botão "Baixar" fora do modal). */
export async function downloadFile(url, fileName = fileNameFromUrl(url)) {
  const blob = await fetchFileBlob(url);
  const blobUrl = URL.createObjectURL(blob);
  saveBlobUrl(blobUrl, fileName);
  // Dá tempo para o download começar antes de liberar a memória.
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
