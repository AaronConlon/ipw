import { RouterProvider, createRouter } from '@tanstack/react-router';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { Toaster } from 'sonner';

// Import the generated route tree
import { routeTree } from '../routeTree.gen';

// Create a new router instance
const router = createRouter({ routeTree });

// Register the router instance for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export function App() {
  return (
    <ConfigProvider locale={zhCN}>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors />
    </ConfigProvider>
  );
}

export default App;
