import './style.css'
import { addCollection } from '@iconify/vue'
import heroicons from '@iconify-json/heroicons/icons.json'
import lucide from '@iconify-json/lucide/icons.json'
import { createApp } from 'vue'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'

// Register the local icon sets before mounting so the playground renders every
// icon offline and never requests https://api.iconify.design at runtime.
addCollection(heroicons)
addCollection(lucide)

const app = createApp(App)

app.use(ui)
app.mount('#app')
