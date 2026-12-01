/**
 * Lista de rotas e itens do menu.
 * As rotas das 5 entidades são geradas a partir de entities.js.
 */
import EntityPage from './pages/EntityPage.jsx';
import EntityDetail from './pages/EntityDetail.jsx';
import NotFound from './pages/NotFound.jsx';
import Placeholder from './pages/Placeholder.jsx';
import TccList from './pages/TccList.jsx';
import TccForm from './pages/TccForm.jsx';
import TccDetail from './pages/TccDetail.jsx';
import { ENTITIES } from './pages/entities.js';

// Brenda: trocar o Placeholder de / pelo Dashboard.
export const routes = [
  { index: true, element: <Placeholder title="Dashboard" owner="Brenda" /> },
  { path: 'tccs', element: <TccList /> },
  { path: 'tccs/novo', element: <TccForm /> },
  { path: 'tccs/:id', element: <TccDetail /> },
  { path: 'tccs/:id/editar', element: <TccForm /> },

  ...ENTITIES.flatMap((entity) => [
    // key={entity.key}: ao trocar de /cursos para /alunos o React monta a página
    // do zero, sem reaproveitar a busca e os filtros da entidade anterior.
    { path: entity.path, element: <EntityPage key={entity.key} entity={entity} /> },
    ...(entity.hasDetail
      ? [{ path: `${entity.path}/:id`, element: <EntityDetail key={entity.key} entity={entity} /> }]
      : []),
  ]),

  { path: '*', element: <NotFound /> },
];

export const navSections = [
  {
    title: 'Geral',
    items: [
      { to: '/', label: 'Dashboard', end: true },
      { to: '/tccs', label: 'TCCs' },
    ],
  },
  {
    title: 'Cadastros',
    items: ENTITIES.map((e) => ({ to: `/${e.path}`, label: e.title })),
  },
];
