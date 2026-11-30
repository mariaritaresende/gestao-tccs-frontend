import { RouterProvider } from 'react-router-dom';
import { ToastProvider } from './components/ToastContext.jsx';
import { ReferenceDataProvider } from './context/ReferenceData.jsx';
import { router } from './router.jsx';

export default function App() {
  return (
    <ToastProvider>
      <ReferenceDataProvider>
        <RouterProvider router={router} />
      </ReferenceDataProvider>
    </ToastProvider>
  );
}
