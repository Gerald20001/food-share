import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import i18n from './i18n'
import './style.css'

// A new demo cluster has its own credentials and no sessions from the last run.
if (import.meta.env.DEV && import.meta.env.VITE_DEMO_INSTANCE &&
    localStorage.getItem('demoInstance') !== import.meta.env.VITE_DEMO_INSTANCE) {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  localStorage.setItem('demoInstance', import.meta.env.VITE_DEMO_INSTANCE)
}

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.use(i18n)
document.documentElement.lang = i18n.global.locale.value
app.mount('#app')


