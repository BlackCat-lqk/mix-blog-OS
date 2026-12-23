import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { visualizer } from 'rollup-plugin-visualizer'
import viteCompression from 'vite-plugin-compression'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = env.API_PROXY_TARGET || 'http://localhost:3000'
  return {
    build: {
      // Never publish source maps with the browser bundle.
      sourcemap: false,
    },
    plugins: [
      vue(),
      // 调试面板按需开启，避免开发首页额外加载数 MB 的调试脚本。
      command === 'serve' && mode === 'devtools' && vueDevTools(),
      // Gzip 预压缩（nginx 可直接 serve .gz 文件）
      viteCompression({
        algorithm: 'gzip',
        ext: '.gz',
        threshold: 10240, // 10KB 以上才压缩
        verbose: false,
      }),
      // Only generate the report on demand; it does not belong in production assets.
      mode === 'analyze' &&
        visualizer({
          open: false,
          gzipSize: true,
          filename: 'dist/stats.html',
        }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    // The MOBI parser is loaded inside a worker after file selection. Prebundle it
    // at startup so first use does not trigger Vite's dependency reload. The ZIP
    // library is likewise used only when downloading image slices.
    optimizeDeps: {
      include: ['@lingo-reader/mobi-parser', 'fflate'],
    },
    server: {
      proxy: {
        '/bing/HPImageArchive.aspx': {
          target: 'https://www.bing.com',
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/bing/, ''),
        },
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
        '/uploads': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
      watch: {
        // Native watchers avoid continuous filesystem scans. Enable polling only
        // for shared folders or container mounts that do not deliver file events.
        usePolling: env.DEV_USE_POLLING === 'true',
        interval: 250,
      },
    },
  }
})
