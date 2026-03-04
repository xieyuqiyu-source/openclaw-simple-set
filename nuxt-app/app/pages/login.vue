<template>
  <UApp>
    <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <UCard class="w-full max-w-sm shadow-lg">
        <template #header>
          <div class="flex flex-col items-center gap-2 py-2">
            <UIcon name="i-heroicons-cog-6-tooth" class="text-primary-500 w-10 h-10" />
            <h1 class="text-xl font-bold text-gray-900 dark:text-white">OpenclawSet</h1>
            <p class="text-sm text-gray-400">请输入 Gateway Token 以继续</p>
          </div>
        </template>

        <form class="flex flex-col gap-4" @submit.prevent="handleLogin">
          <UFormField label="Gateway Token" name="token">
            <UInput
              v-model="token"
              type="password"
              placeholder="输入 gateway.auth.token"
              size="lg"
              class="w-full"
              :disabled="loading"
              autofocus
            />
          </UFormField>

          <UAlert
            v-if="errorMsg"
            color="error"
            :description="errorMsg"
            icon="i-heroicons-x-circle"
          />

          <UButton
            type="submit"
            block
            size="lg"
            :loading="loading"
            icon="i-heroicons-arrow-right-circle"
          >
            进入控制台
          </UButton>
        </form>

        <template #footer>
          <p class="text-xs text-center text-gray-400">
            Token 位于 <code class="bg-gray-100 dark:bg-gray-800 px-1 rounded">~/.openclaw/openclaw.json</code> → <code class="bg-gray-100 dark:bg-gray-800 px-1 rounded">gateway.auth.token</code>
          </p>
        </template>
      </UCard>
    </div>
  </UApp>
</template>

<script setup lang="ts">
definePageMeta({ layout: false })

const router = useRouter()

const token = ref('')
const loading = ref(false)
const errorMsg = ref('')

async function handleLogin() {
  if (!token.value.trim()) {
    errorMsg.value = 'Token 不能为空'
    return
  }
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await $fetch<{ success: boolean }>('/api/auth/verify', {
      method: 'POST',
      body: { token: token.value.trim() }
    })
    if (res.success) {
      localStorage.setItem('openclaw_token', token.value.trim())
      router.push('/feishu')
    }
  } catch (e: unknown) {
    const err = e as { data?: { message?: string }; message?: string }
    errorMsg.value = err?.data?.message ?? err?.message ?? '验证失败，请检查 Token'
  } finally {
    loading.value = false
  }
}
</script>
