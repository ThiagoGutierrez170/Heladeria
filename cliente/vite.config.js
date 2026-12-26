import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { apiBaseUrl } from './src/utils/apiBaseUrl.js'

// https://vitejs.dev/config/
export default defineConfig({

  plugins: [react(), {
    name: 'validar-url-api',
    configResolved(config) {
      apiBaseUrl(config.env.VITE_API_URL, config.isProduction);
    }
  }],
  server: {
    port: 5000,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
        selfHandleResponse: false,
        configure: (proxy) => {
          proxy.on('proxyRes', (proxyRes, req, res) => {
            if (proxyRes.statusCode === 401) {
              // Si el servidor responde con un 401, redirigimos al usuario a la página de login
              console.log("HAZ SIDO REDIRIGIDO");
              res.writeHead(401, {
                'Location': '/'
              });
              res.end();
              return;
            }
            proxyRes.pipe(res);
          });
        }
      },
    },
  },
})
