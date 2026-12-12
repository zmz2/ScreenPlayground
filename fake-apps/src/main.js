/**
 * main.js
 *
 * Bootstraps Vuetify and other plugins then mounts the App`
 */

// Composables
import { createApp } from 'vue'
// Plugins
import { registerPlugins } from '@/plugins'
import router from '@/router'
import { installRLBridge } from '@/shared/controller'
import { initMCTSController } from '@/shared/mcts/controller.mjs'
import { initRollbackRuntime } from '@/shared/rollback/runtime'

// Components
import App from './App.vue'

// Styles
import '@fontsource/roboto/latin-100.css'
import '@fontsource/roboto/latin-300.css'
import '@fontsource/roboto/latin-400.css'
import '@fontsource/roboto/latin-500.css'
import '@fontsource/roboto/latin-700.css'
import '@fontsource/roboto/latin-900.css'
import '@/styles/rl-hide.css'

const app = createApp(App)

registerPlugins(app)

if (typeof window !== 'undefined') {
  installRLBridge()
  initRollbackRuntime({ router })
  const params = new URLSearchParams(window.location.search)
  const enableMCTS = window.__GUI_AGENT_TEST__ === true || params.get('mcts') === '1'
  if (enableMCTS) {
    initMCTSController({ router })
  }
}

app.mount('#app')
