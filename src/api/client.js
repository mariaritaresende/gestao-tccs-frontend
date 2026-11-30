/**
 * Cliente HTTP da aplicação.
 *
 * Todas as chamadas à API Django REST passam por aqui. Assim, a URL base,
 * a barra final, o envio de JSON/FormData e o tratamento de erros ficam
 * em um lugar só, e as telas só lidam com dados ou com um ApiError.
 */

// Vite troca import.meta.env.VITE_API_URL pelo valor do .env na hora do build.
export const API_URL = (
  (import.meta.env && import.meta.env.VITE_API_URL) || 'http://127.0.0.1:8000/api'
).replace(/\/+$/, '');

/** Erro padronizado: as telas sempre recebem status, mensagem e erros por campo. */
export class ApiError extends Error {
  constructor({ status, message, fieldErrors = {}, data = null }) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 = não conseguiu falar com o servidor
    this.fieldErrors = fieldErrors; // { sigla: 'unidade academica com este sigla já existe.' }
    this.data = data; // corpo original da resposta, para depuração
  }
}

/**
 * Monta a URL final.
 *
 * O DRF registra as rotas COM barra no final (/api/alunos/ e /api/alunos/3/).
 * Sem a barra, o Django responde com um redirecionamento 301, e em POST, PUT,
 * PATCH ou DELETE ele dá erro porque não consegue redirecionar mantendo o corpo.
 * Por isso a barra é sempre adicionada aqui.
 */
export function buildUrl(path, params) {
  const clean = String(path).replace(/^\/+|\/+$/g, '');
  const url = new URL(`${API_URL}/${clean}/`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, value);
      }
    });
  }
  return url.toString();
}

const STATUS_MESSAGES = {
  400: 'Os dados enviados são inválidos.',
  404: 'Registro não encontrado. Ele pode ter sido excluído.',
  405: 'Operação não permitida pela API.',
  413: 'O arquivo é grande demais.',
  500: 'Erro interno no servidor. Veja o terminal do Django.',
};

const toText = (value) => (Array.isArray(value) ? value.join(' ') : String(value));

/**
 * Converte a resposta de erro do DRF em ApiError.
 * Erros de validação chegam assim: { "sigla": ["... já existe."], "nome": ["Este campo é obrigatório."] }
 * Erros gerais chegam como { "detail": "..." } ou { "non_field_errors": [...] }.
 */
export function parseError(status, data) {
  const fieldErrors = {};
  let general = null;

  if (data && typeof data === 'object' && !Array.isArray(data)) {
    Object.entries(data).forEach(([key, value]) => {
      if (key === 'detail' || key === 'non_field_errors') general = toText(value);
      else fieldErrors[key] = toText(value);
    });
  } else if (typeof data === 'string' && data.length < 300 && !data.trim().startsWith('<')) {
    general = data;
  }

  const hasFields = Object.keys(fieldErrors).length > 0;
  const message =
    general ||
    (hasFields ? 'Verifique os campos destacados.' : null) ||
    STATUS_MESSAGES[status] ||
    `Erro inesperado (HTTP ${status}).`;

  return new ApiError({ status, message, fieldErrors, data });
}

export const NETWORK_ERROR_MESSAGE =
  'Não foi possível conectar à API. Confira se o backend está rodando (python manage.py runserver).';

async function readBody(response) {
  if (response.status === 204) return null;
  const type = response.headers.get('content-type') || '';
  if (type.includes('application/json')) return response.json();
  const text = await response.text();
  return text || null;
}

/**
 * Faz uma requisição. Aceita objeto comum (vai como JSON) ou FormData
 * (vai como multipart/form-data, necessário para o upload do PDF).
 */
export async function request(method, path, { params, body, signal } = {}) {
  const options = { method, signal, headers: { Accept: 'application/json' } };

  if (body instanceof FormData) {
    // Sem Content-Type manual: o navegador monta o boundary do multipart sozinho.
    options.body = body;
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildUrl(path, params), options);
  } catch (err) {
    if (err.name === 'AbortError') throw err; // requisição cancelada de propósito
    throw new ApiError({ status: 0, message: NETWORK_ERROR_MESSAGE });
  }

  const data = await readBody(response);
  if (!response.ok) throw parseError(response.status, data);
  return data;
}

/**
 * Envio com barra de progresso. O fetch não informa o progresso do upload,
 * então aqui é usado XMLHttpRequest. Pensado para o cadastro de TCC com PDF.
 * onProgress recebe um número de 0 a 100.
 */
export function uploadWithProgress(method, path, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, buildUrl(path));
    xhr.setRequestHeader('Accept', 'application/json');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onerror = () => reject(new ApiError({ status: 0, message: NETWORK_ERROR_MESSAGE }));
    xhr.onload = () => {
      let data = xhr.responseText || null;
      try {
        data = data ? JSON.parse(data) : null;
      } catch {
        /* resposta não era JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(parseError(xhr.status, data));
    };

    xhr.send(formData);
  });
}

export const api = {
  get: (path, opts) => request('GET', path, opts),
  post: (path, body, opts) => request('POST', path, { ...opts, body }),
  put: (path, body, opts) => request('PUT', path, { ...opts, body }),
  patch: (path, body, opts) => request('PATCH', path, { ...opts, body }),
  delete: (path, opts) => request('DELETE', path, opts),
};
