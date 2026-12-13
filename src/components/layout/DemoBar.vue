<template>
  <aside class="demo-bar">
    <div class="container">
      <div>
        <strong>{{ $t('demo.title') }}</strong>
        <p>{{ $t('demo.instructions') }}</p>
      </div>
      <div class="roles">
        <button v-for="role in ['volunteer', 'organization']" :key="role"
          :aria-pressed="auth.user?.role === role" :disabled="auth.loading"
          @click="chooseRole(role)">{{ $t('demo.' + role) }}</button>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { useAuthStore } from '../../stores/auth'
import { useToastStore } from '../../stores/toast'

const auth = useAuthStore()
const toast = useToastStore()

async function chooseRole(role) {
  const result = await auth.login(role + '@example.org', import.meta.env.VITE_DEMO_PASSWORD)
  if (!result.success) return toast.error(result.message)
  // Reset all role-specific stores, including notifications, on switch.
  window.location.assign(role === 'organization' ? '/dashboard' : '/map')
}
</script>

<style scoped>
.demo-bar { background: #123f33; color: white; padding: 14px 0; }
.container, .roles { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.container { justify-content: space-between; }
p { font-size: .92rem; color: #ddf4e5; margin-top: 3px; }
button {
  padding: 9px 15px;
  border-radius: 8px;
  background: transparent;
  color: white;
  border: 1px solid #9bc2aa;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
button:hover, button[aria-pressed=true] { background: #ffdf93; border-color: #ffdf93; color: #123f33; }
</style>
