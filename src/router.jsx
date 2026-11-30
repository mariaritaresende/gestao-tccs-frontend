import { createBrowserRouter } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { RouteError } from './pages/NotFound.jsx';
import { routes } from './routes.jsx';

// Todas as telas ficam dentro do Layout (menu lateral + conteúdo).
export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    errorElement: <RouteError />,
    children: routes,
  },
]);
