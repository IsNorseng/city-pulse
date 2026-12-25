import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';

export default defineConfig({
  base: './',
  build: {target: 'es2020', modulePreload: false},
  resolve: {alias: {'@': fileURLToPath(new URL('.', import.meta.url))}},
  server: {host:'127.0.0.1', watch:{ignored:['**/local-output/**']}},
  preview: {host:'127.0.0.1'},
});
