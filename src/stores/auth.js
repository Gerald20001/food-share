import { showcase } from '../demo'
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authAPI } from '../services/api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(showcase?.user ?? null)
  const token = ref(localStorage.getItem('token') || null)
  const loading = ref(false)

  const isAuthenticated = computed(() => showcase ? !!user.value : !!token.value)
  const isOrganization = computed(() => user.value?.role === 'organization')
  const isVolunteer = computed(() => user.value?.role === 'volunteer')

  const signIn = async (request) => {
    loading.value = true
    try {
      const { data } = await request()
      if (!data?.token || !data?.user) {
        return { success: false, message: 'Invalid response from server' }
      }
      user.value = data.user
      token.value = data.token
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      return { success: true }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || error.response?.data?.errors?.[0]?.msg || error.message
      }
    } finally {
      loading.value = false
    }
  }

  const login = (email, password) => signIn(() => authAPI.login({ email, password }))
  const register = userData => signIn(() => authAPI.register(userData))

  const logout = () => {
    user.value = null
    token.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  const initAuth = async () => {
    const storedToken = localStorage.getItem('token')
    if (storedToken) {
      token.value = storedToken
      try {
        const response = await authAPI.getCurrentUser()
        // Backend returns data directly, not wrapped
        user.value = response.data || response
        if (user.value) {
          localStorage.setItem('user', JSON.stringify(user.value))
        }
      } catch (error) {
        // Token invalid, clear it
        logout()
      }
    }
  }

  return {
    user,
    token,
    loading,
    isAuthenticated,
    isOrganization,
    isVolunteer,
    login,
    register,
    logout,
    initAuth
  }
})
