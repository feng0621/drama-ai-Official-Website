import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { initAnalytics, trackException } from './utils/analytics'
import './style.css'

initAnalytics()

window.addEventListener('error', (event) => {
  trackException(event.message || 'window.error', false)
})
window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason
  const description =
    reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : 'unhandledrejection'
  trackException(description, false)
})

createApp(App).use(router).mount('#app')
