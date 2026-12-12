const GREMLINS_SYMBOL = Symbol('gremlinsLoader')

let gremlinsPromise = null

function loadGremlinsScript () {
  if (typeof window === 'undefined') {
    return Promise.resolve(null)
  }

  if (window.gremlins) {
    return Promise.resolve(window.gremlins)
  }

  if (!gremlinsPromise) {
    gremlinsPromise = new Promise(resolve => {
      const finish = () => {
        resolve(window.gremlins || null)
      }

      const reset = () => {
        gremlinsPromise = null
      }

      let script = document.querySelector('#monkey-gremlins-loader')

      const handleLoad = () => {
        cleanup()
        if (script) {
          script.dataset.gremlinsLoaded = 'true'
        }
        finish()
      }

      const handleError = () => {
        cleanup()
        reset()
        resolve(null)
      }

      const cleanup = () => {
        if (script) {
          script.removeEventListener('load', handleLoad)
          script.removeEventListener('error', handleError)
        }
      }

      if (!script) {
        script = document.createElement('script')
        script.id = 'monkey-gremlins-loader'
        script.src = 'https://unpkg.com/gremlins.js'
        script.async = true
        script.addEventListener('load', handleLoad, { once: true })
        script.addEventListener('error', handleError, { once: true })
        document.head.append(script)
      } else if (script.dataset.gremlinsLoaded === 'true') {
        finish()
        return
      } else {
        script.addEventListener('load', handleLoad, { once: true })
        script.addEventListener('error', handleError, { once: true })
      }
    })
  }

  return gremlinsPromise
}

export default {
  install (app) {
    const loader = () => loadGremlinsScript()

    app.config.globalProperties.$gremlins = loader
    app.provide(GREMLINS_SYMBOL, loader)
  },
}

export { GREMLINS_SYMBOL }
