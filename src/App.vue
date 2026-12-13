<template>
  <div id="app" :data-theme="theme">
    <ToastContainer />
    <Navbar />
    <ShowcaseBar v-if="showcase" @reset="demoRun++" />
    <DemoBar v-else-if="demo" />
    <main class="main-content">
      <router-view :key="demoRun" />
    </main>
    <Footer />
  </div>
</template>

<script setup>
import { showcase } from './demo'
import ShowcaseBar from './components/layout/ShowcaseBar.vue'
import { computed, ref } from 'vue'
import { useThemeStore } from './stores/theme'
import Navbar from './components/layout/Navbar.vue'
import Footer from './components/layout/Footer.vue'
import ToastContainer from './components/common/ToastContainer.vue'

import DemoBar from './components/layout/DemoBar.vue'

const demoRun = ref(0)
const demo = import.meta.env.DEV && !!import.meta.env.VITE_DEMO_PASSWORD
const themeStore = useThemeStore()
const theme = computed(() => themeStore.theme)
</script>

<style scoped>
#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
}
</style>

