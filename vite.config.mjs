import { defineConfig } from 'vite';
import { extensions, classicEmberSupport, ember } from '@embroider/vite';
import { babel } from '@rollup/plugin-babel';

export default defineConfig({
  server: { host: '127.0.0.1', port: 4200, strictPort: true },
  define: {
    __BRASA_ISOLATED_TEST__: JSON.stringify(
      process.env.npm_lifecycle_event === 'test',
    ),
  },
  plugins: [
    classicEmberSupport(),
    ember(),
    babel({ babelHelpers: 'runtime', extensions }),
  ],
});
