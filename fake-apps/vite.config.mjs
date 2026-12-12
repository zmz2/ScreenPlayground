// Utilities
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import Vue from '@vitejs/plugin-vue'
// Plugins
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { VueRouterAutoImports } from 'unplugin-vue-router'

import VueRouter from 'unplugin-vue-router/vite'
import { defineConfig } from 'vite'
import Layouts from 'vite-plugin-vue-layouts-next'
import Vuetify, { transformAssetUrls } from 'vite-plugin-vuetify'

const appsDir = fileURLToPath(new URL('src/apps', import.meta.url))
const appDirectories = fs
  .readdirSync(appsDir, { withFileTypes: true })
  .filter(entry => entry.isDirectory())

const appComponentDirs = appDirectories
  .map(entry => {
    const dir = path.join('src', 'apps', entry.name, 'components')
    const absolute = path.join(appsDir, entry.name, 'components')
    return fs.existsSync(absolute) ? dir : null
  })
  .filter(Boolean)

const appRouteFolders = appDirectories
  .map(entry => {
    const src = path.join('src', 'apps', entry.name, 'pages')
    const absolute = path.join(appsDir, entry.name, 'pages')
    return fs.existsSync(absolute)
      ? {
          src,
          path: `apps/${entry.name}/`,
        }
      : null
  })
  .filter(Boolean)

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    VueRouter({
      routesFolder: ['src/pages', ...appRouteFolders],
    }),
    Layouts(),
    Vue({
      template: { transformAssetUrls },
    }),
    // https://github.com/vuetifyjs/vuetify-loader/tree/master/packages/vite-plugin#readme
    Vuetify({
      autoImport: true,
      styles: {
        configFile: 'src/styles/settings.scss',
      },
    }),
    Components({
      dirs: ['src/shared/components', ...appComponentDirs],
    }),
    AutoImport({
      imports: [
        'vue',
        VueRouterAutoImports,
        {
          pinia: ['defineStore', 'storeToRefs'],
        },
      ],
      eslintrc: {
        enabled: false,
      },
      vueTemplate: true,
    }),
  ],
  optimizeDeps: {
    exclude: [
      'vuetify',
      'vue-router',
      'unplugin-vue-router/runtime',
      'unplugin-vue-router/data-loaders',
      'unplugin-vue-router/data-loaders/basic',
    ],
  },
  build: {
    rollupOptions: {
      treeshake: {
        moduleSideEffects: id => {
          // Always include the RL bridge controller
          if (id.includes('shared/controller') || id.includes('shared/mcts/controller')) {
            return true
          }
          return 'no-external'
        },
      },
    },
  },
  define: { 'process.env': {} },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('src', import.meta.url)),
    },
    extensions: [
      '.js',
      '.json',
      '.jsx',
      '.mjs',
      '.ts',
      '.tsx',
      '.vue',
    ],
  },
  server: {
    port: 3009,
    host: '127.0.0.1',
  },
})
