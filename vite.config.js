import { defineConfig, esmExternalRequirePlugin } from 'vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import fs from 'fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'url';
import { globSync } from 'glob';
import * as packageJson from './package.json' with { type: 'json' };

const peers = Object.keys(packageJson.peerDependencies);
const peerPatterns = [...peers, ...peers.map((peer) => new RegExp(`^${peer}/`))];

/**
 * Vite configuration
 */
export default defineConfig({
  ...(process.env.NETLIFY
    ? {
        build: {
          rolldownOptions: {
            external: ['__tests__/*'],
            input: Object.fromEntries(
              globSync('./demo/*.html').map((file) => [
                // This remove `src/` as well as the file extension from each
                // file, so e.g. src/nested/foo.js becomes nested/foo
                path.relative('demo', file.slice(0, file.length - path.extname(file).length)),
                // This expands the relative paths to absolute paths, so e.g.
                // src/nested/foo becomes /project/src/nested/foo.js
                fileURLToPath(new URL(file, import.meta.url)),
              ]),
            ),
          },
          sourcemap: true,
        },
      }
    : {
        build: {
          lib: {
            entry: './src/index.js',
            fileName: (format) => (format === 'es' ? 'mirador.es.js' : undefined),
            formats: ['es'],
            name: 'Mirador',
          },
          rolldownOptions: {
            external: (id) => id.startsWith('__tests__/'),
            output: {
              assetFileNames: 'mirador.[ext]',
              exports: 'named',
              globals: {
                react: 'React',
                'react-dom': 'ReactDOM',
              },
            },
          },
          sourcemap: true,
        },
      }),
  define: {
    'process.env': '{}',
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset({ compilationMode: 'annotation', target: '18' })] }),
    !process.env.NETLIFY && esmExternalRequirePlugin({ external: peerPatterns }),
    // Copy fixtures to dist for Netlify
    process.env.NETLIFY && {
      closeBundle: async () => {
        const fixturesSource = path.resolve(import.meta.dirname, '__tests__/fixtures');
        const fixturesDest = path.resolve(import.meta.dirname, 'dist/__tests__/fixtures');
        await fs.cp(fixturesSource, fixturesDest, { recursive: true });
        console.log('[copy] Copied fixtures to dist');
      },
      name: 'copy-fixtures',
    },
    {
      /**
       * Middleware to rewrite HTML URLs to point to the deep path
       */
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          // Strip query parameters
          const originalUrl = req.url.split('?')[0];

          // Handle root URL directly
          if (originalUrl === '/') {
            req.url = '/demo/index.html'; // eslint-disable-line no-param-reassign
            return next();
          }

          // Skip if path already rewritten or includes file extensions other than .html
          if (originalUrl.startsWith('/demo/')) return next();
          if (path.extname(originalUrl) && path.extname(originalUrl) !== '.html') return next();

          // Add .html extension if needed
          const pathWithExtension = path.extname(originalUrl) ? originalUrl : `${originalUrl}.html`;

          const deepPath = path.join('demo', decodeURIComponent(pathWithExtension));

          try {
            // Check if this is a file we own (not HMR-related vite files, for example)
            await fs.access(deepPath);
            req.url = `/demo${pathWithExtension}`; // eslint-disable-line no-param-reassign
          } catch {
            // Not ours / does not exist — skip rewrite
          }

          return next();
        });
      },
      name: 'html-url-rewrite',
    },
  ],
  server: {
    fs: {
      allow: [
        path.resolve(import.meta.dirname, 'src'),
        path.resolve(import.meta.dirname, 'demo'),
        path.resolve(import.meta.dirname, '__tests__/integration/'),
        path.resolve(import.meta.dirname, '__tests__/fixtures'),
      ], // allow serving from here
    },
    middlewareMode: false,
    open: '/index.html',
    port: '4444',
  },
});
