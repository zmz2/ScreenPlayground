/**
 * plugins/index.js
 *
 * Automatically included in `./src/main.js`
 */

// Plugins
import router from '@/router'
import pinia from '@/shared/stores'
import gremlins from './gremlins'
import vuetify from './vuetify'

export function registerPlugins (app) {
  app
    .use(vuetify)
    .use(gremlins)
    .use(router)
    .use(pinia)
}
