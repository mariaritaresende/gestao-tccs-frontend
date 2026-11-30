/**
 * Um serviço por recurso da API. As telas chamam, por exemplo,
 * alunosApi.list({ search: 'maria' }) e não precisam saber a URL.
 */
import { api, uploadWithProgress } from './client.js';

function resource(name) {
  return {
    name,
    list: (params, opts) => api.get(name, { ...opts, params }),
    get: (id, opts) => api.get(`${name}/${id}`, opts),
    create: (data) => api.post(name, data),
    update: (id, data) => api.put(`${name}/${id}`, data),
    patch: (id, data) => api.patch(`${name}/${id}`, data),
    remove: (id) => api.delete(`${name}/${id}`),
  };
}

export const unidadesApi = resource('unidades-academicas');
export const departamentosApi = resource('departamentos');
export const cursosApi = resource('cursos');
export const alunosApi = resource('alunos');
export const professoresApi = resource('professores');

const tccsBase = resource('tccs');

export const tccsApi = {
  ...tccsBase,
  /** GET /api/tccs/estatisticas/ (dados do dashboard). */
  estatisticas: (opts) => api.get('tccs/estatisticas', opts),
  /** Mudar só o status: PATCH com JSON, sem reenviar o PDF. */
  alterarStatus: (id, status) => api.patch(`tccs/${id}`, { status }),
  /** Criar/editar com arquivo e barra de progresso (FormData). */
  createWithFile: (formData, onProgress) => uploadWithProgress('POST', 'tccs', formData, onProgress),
  updateWithFile: (id, formData, onProgress) =>
    uploadWithProgress('PATCH', `tccs/${id}`, formData, onProgress),
};
