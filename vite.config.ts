import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    // Keep dependencies cached when an edition updates the city figures.
    rolldownOptions: {
      output: {codeSplitting: {groups: [{name: 'vendor', test: /node_modules/}]}},
    },
  },
  resolve: {alias: {'@': fileURLToPath(new URL('.', import.meta.url))}},
  server: {host: '127.0.0.1', watch: {ignored: ['**/local-output/**', '**/etl/__pycache__/**']}},
  preview: {host: '127.0.0.1'},
});
