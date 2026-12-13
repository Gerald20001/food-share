import { ref } from 'vue'
import { createDemo } from './session.js'

export const stage = ref('start')
function startDemo() {
  let storage
  try { storage = window.sessionStorage } catch { /* Storage disabled */ }
  const demo = createDemo(storage, () => { stage.value = demo.stage })
  stage.value = demo.stage
  return demo
}

export const showcase = import.meta.env.MODE === 'showcase' ? startDemo() : null
