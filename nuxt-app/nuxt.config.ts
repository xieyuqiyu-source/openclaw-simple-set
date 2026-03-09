// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/ui'],
  ui: {
    fonts: false,
  },
  devServer: {
    host: '0.0.0.0'
  },
  css: ['~/assets/css/main.css'],
})
