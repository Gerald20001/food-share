<template>
  <aside class="walkthrough">
    <div class="container">
      <div class="guide-text" aria-live="polite">
        <strong>{{ $t('showcase.title') }}</strong>
        <span>{{ $t('showcase.' + hint) }}</span>
        <router-link v-if="stage === 'completed' && route.name !== 'Home'" to="/#activity">{{ $t('showcase.totals') }}</router-link>
      </div>
      <div class="controls">
        <div class="roles">
          <button v-for="role in ['volunteer', 'organization']" :key="role"
            :aria-pressed="auth.user.role === role" @click="select(role)">
            {{ $t('demo.' + role) }}
          </button>
        </div>
        <button class="reset" @click="reset">{{ $t('showcase.reset') }}</button>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showcase, stage } from '../../demo'
import { useAuthStore } from '../../stores/auth'

const emit = defineEmits(['reset'])
const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const hint = computed(() => {
  if (stage.value === 'completed') return 'completed'
  if (stage.value === 'start') return auth.isVolunteer ? 'start' : 'publish'
  return auth.isVolunteer ? 'switch' : stage.value
})

function select(role) {
  showcase.selectRole(role)
  auth.user = showcase.user
  router.push(auth.isOrganization ? '/dashboard' : stage.value === 'start' ? '/' : '/bookings')
}

async function reset() {
  showcase.reset()
  auth.user = showcase.user
  const onHome = route.name === 'Home'
  await router.replace('/')
  if (onHome) emit('reset')
  window.scrollTo(0, 0)
}
</script>

<style scoped>
.walkthrough { background: #143f33; color: #fff; }
.container, .controls, .roles { display: flex; align-items: center; }
.container { padding-block: 14px; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.guide-text { font-size: .94rem; line-height: 1.45; }
strong { display: block; color: #bdebc8; font-size: .78rem; letter-spacing: .075em; text-transform: uppercase; }
a { color: white; font-weight: 600; margin-left: 8px; }
.roles { background: #0a2d24; padding: 4px; border-radius: 12px; }
button { border: 0; padding: 10px 14px; background: transparent; color: #fff; cursor: pointer; font: inherit; font-size: .91rem; font-weight: 600; border-radius: 9px; }
button[aria-pressed=true] { background: #d7f3c8; color: #11392b; }
button:hover, .reset { text-decoration: underline; text-underline-offset: 4px; }
button:focus-visible { outline: solid 2px #ffd978; }
.reset { padding-right: 0; }
@media (max-width: 480px) {
  .controls { width: 100%; justify-content: space-between; flex-wrap: wrap; }
  button { font-size: .86rem; padding-inline: 9px; }
}
</style>
