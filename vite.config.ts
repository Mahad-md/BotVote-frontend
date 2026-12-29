import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { createMockApi } from './mock/api.ts';

function mockApi(): Plugin {
  return {
    name: 'botvote-mock-api',
    configureServer(server) {
      server.middlewares.use(createMockApi({ file: '.mock-data/db.json' }));
    },
  };
}

export default defineConfig(({ mode }) => {
  const backend = loadEnv(mode, process.cwd(), '').API_PROXY;
  return {
    plugins: [react(), ...(backend ? [] : [mockApi()])],
    server: {
      port: 5173,
      proxy: backend ? { '/api': { target: backend, xfwd: true } } : undefined,
      watch: { ignored: ['**/.mock-data/**'] },
    },
  };
});
