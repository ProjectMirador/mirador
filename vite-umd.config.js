import { defineConfig } from 'vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';

/**
 * Vite configuration
 */
export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: {
      entry: './src/index.js',
      fileName: (format) => (format === 'umd' ? 'mirador.min.js' : undefined),
      formats: ['umd'],
      name: 'Mirador',
    },
    rolldownOptions: {
      external: ['__tests__/*'],
      output: {
        assetFileNames: 'mirador.[ext]',
        exports: 'named',
      },
    },
    sourcemap: true,
  },
  define: {
    'process.env': '{}',
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  plugins: [react(), babel({ presets: [reactCompilerPreset({ compilationMode: 'annotation', target: '18' })] })],
});
