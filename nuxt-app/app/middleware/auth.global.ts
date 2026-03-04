export default defineNuxtRouteMiddleware((to) => {
  // SSR 阶段无法访问 localStorage，跳过验证
  if (import.meta.server) return
  if (to.path === '/login') return

  const token = localStorage.getItem('openclaw_token')
  if (!token) {
    return navigateTo('/login')
  }
})
