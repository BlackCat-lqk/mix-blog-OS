<!-- Shared account dialog for the desktop and standalone account page. -->
<template>
  <Teleport to="body">
    <div
      v-if="props.visible"
      class="login-modal__overlay"
      @keydown.esc="close"
      @keydown.tab="trapFocus"
    >
      <div class="login-modal__frame" v-reveal.self>
        <section
          ref="dialogElement"
          class="login-modal__card-wrapper"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
        >
          <button
            class="login-modal__close"
            type="button"
            :disabled="loading || sendingCode"
            aria-label="关闭弹窗"
            @click="close"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.7"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
          <div class="login-card" :class="{ 'login-card--register': isRegister }">
            <aside class="auth-story" aria-hidden="true">
              <LoginAnimation v-if="props.visible" />
            </aside>
            <div class="login-card__body">
              <div class="auth-form-brand"><BrandLogo /></div>
              <h2 :id="titleId" class="auth-sr-only">{{ isRegister ? '注册账号' : '登录' }}</h2>
              <form
                class="login-form"
                :aria-busy="loading"
                @submit.prevent="handleSubmit"
                novalidate
              >
                <LoginInput
                  v-model="form.email"
                  label="邮箱地址"
                  type="email"
                  inputmode="email"
                  autocomplete="email"
                  placeholder="you@example.com"
                  :error="errors.email"
                  :disabled="loading || sendingCode"
                  @blur="validateBlur('email')"
                  @update:model-value="revalidateField('email')"
                >
                  <template #icon
                    ><svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.6"
                      aria-hidden="true"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="3" />
                      <path d="m4 7 8 6 8-6" /></svg
                  ></template>
                </LoginInput>
                <div v-if="isRegister" class="email-verification">
                  <LoginInput
                    v-model="form.verificationCode"
                    label="邮箱验证码"
                    inputmode="numeric"
                    autocomplete="one-time-code"
                    placeholder="6 位验证码"
                    :maxlength="6"
                    :error="errors.verificationCode"
                    :disabled="loading"
                    @blur="validateBlur('verificationCode')"
                    @update:model-value="revalidateField('verificationCode')"
                  >
                    <template #icon
                      ><svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.6"
                        aria-hidden="true"
                      >
                        <path d="m12 3 8 3v6c0 5-8 9-8 9S4 17 4 12V6Z" />
                        <path d="m8 12 3 3 5-6" /></svg
                    ></template>
                  </LoginInput>
                  <button
                    class="email-verification__send"
                    type="button"
                    :disabled="loading || sendingCode || codeRemaining > 0"
                    @click="sendCode"
                  >
                    {{
                      sendingCode
                        ? '发送中…'
                        : codeRemaining > 0
                          ? `${codeRemaining} 秒后重发`
                          : '获取验证码'
                    }}
                  </button>
                  <p
                    v-if="codeError && codeError !== errors.email"
                    class="login-form__error"
                    role="alert"
                  >
                    {{ codeError }}
                  </p>
                  <p v-else-if="codeMessage" class="login-form__success" role="status">
                    {{ codeMessage }}
                  </p>
                </div>
                <LoginInput
                  v-if="isRegister"
                  v-model="form.userName"
                  label="用户名"
                  autocomplete="username"
                  placeholder="起一个喜欢的名字"
                  :error="errors.userName"
                  :disabled="loading"
                  @blur="validateBlur('userName')"
                  @update:model-value="revalidateField('userName')"
                >
                  <template #icon
                    ><svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.6"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21v-2a8 8 0 0 1 16 0v2" /></svg
                  ></template>
                </LoginInput>
                <LoginInput
                  v-model="form.password"
                  label="密码"
                  type="password"
                  :autocomplete="isRegister ? 'new-password' : 'current-password'"
                  :placeholder="isRegister ? '设置登录密码' : '请输入密码'"
                  :error="errors.password"
                  :disabled="loading"
                  @blur="validateBlur('password')"
                  @update:model-value="revalidateField('password')"
                >
                  <template #icon
                    ><svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.6"
                      aria-hidden="true"
                    >
                      <rect x="4" y="10" width="16" height="11" rx="3" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></svg
                  ></template>
                </LoginInput>
                <p v-if="submitError" class="login-form__error login-form__message" role="alert">
                  {{ submitError }}
                </p>
                <p
                  v-if="successMessage"
                  class="login-form__success login-form__message"
                  role="status"
                >
                  {{ successMessage }}
                </p>
                <button type="submit" class="login-form__submit" :disabled="loading || sendingCode">
                  <span v-if="loading" class="auth-spinner" aria-hidden="true"></span
                  >{{ loading ? '正在提交…' : isRegister ? '创建' : '登录' }}
                </button>
              </form>
              <div class="login-register">
                <button
                  type="button"
                  class="login-form__register"
                  :disabled="loading || sendingCode"
                  @click.stop="switchMode"
                >
                  {{ isRegister ? '返回登录' : '注册账号' }}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </Teleport>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, reactive, useId, watch } from 'vue'
import { useUserInfoStore } from '@/stores/userInfo.ts'
import { loginUserApi, registerUserApi } from '@/server/user.ts'
import LoginInput from './components/LoginInput.vue'
import LoginAnimation from './components/LoginAnimation.vue'
import BrandLogo from '@/components/BrandLogo.vue'
import { useEmailVerification } from '@/composables/useEmailVerification'
import {
  validateEmail,
  validateUserName,
  validatePassword,
  validateVerificationCode,
} from '@/utils/validation'
const emit = defineEmits(['loginStatus', 'update:visible', 'close'])

const props = defineProps({
  // 显隐
  visible: {
    type: Boolean,
    default: false,
  },
})
const userInfoStore = useUserInfoStore()
const titleId = useId()
const dialogElement = ref<HTMLElement>()
let previousFocus: HTMLElement | null = null
const restoreFocus = () => {
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
  previousFocus = null
}
const trapFocus = (event: KeyboardEvent) => {
  const controls = dialogElement.value?.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled])',
  )
  if (!controls?.length) return
  const first = controls[0]!
  const last = controls[controls.length - 1]!
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}
watch(
  () => props.visible,
  async (visible) => {
    if (!visible) {
      restoreFocus()
      return
    }
    if (typeof document === 'undefined') return
    previousFocus = document.activeElement as HTMLElement | null
    await nextTick()
    if (props.visible) dialogElement.value?.querySelector('input')?.focus({ preventScroll: true })
  },
  { immediate: true, flush: 'post' },
)
onBeforeUnmount(restoreFocus)
// ---- 表单状态 ----
const isRegister = ref(false)
const form = reactive({ email: '', userName: '', password: '', verificationCode: '' })
const errors = reactive({ email: '', userName: '', password: '', verificationCode: '' })
const edited = reactive({ email: false, userName: false, password: false, verificationCode: false })
const {
  sending: sendingCode,
  remaining: codeRemaining,
  error: codeError,
  message: codeMessage,
  send: sendCode,
  cancel: cancelCode,
} = useEmailVerification(computed(() => form.email))
watch(
  () => form.email.trim().toLowerCase(),
  () => {
    form.verificationCode = ''
    errors.verificationCode = ''
  },
)
type FormField = keyof typeof form
const loading = ref(false)
const submitError = ref('')
const successMessage = ref('')

// ---- 验证规则 ----
const validators = {
  email: validateEmail,
  userName: validateUserName,
  password: validatePassword,
  verificationCode: validateVerificationCode,
}
const validateField = (field: FormField) => {
  errors[field] = validators[field](form[field])
  return !errors[field]
}
const validateBlur = (field: FormField) => {
  // Autofocus alone is not an edit: background clicks must not show required errors.
  if (edited[field] || errors[field]) validateField(field)
}
const revalidateField = (field: FormField) => {
  edited[field] = true
  if (errors[field]) validateField(field)
  submitError.value = ''
  successMessage.value = ''
}
const validate = (): boolean => {
  const fields: FormField[] = isRegister.value
    ? ['email', 'userName', 'password', 'verificationCode']
    : ['email', 'password']
  return fields.map(validateField).every(Boolean)
}
// ---- 表单提交 ----
const handleSubmit = async () => {
  if (loading.value || sendingCode.value || !validate()) return

  loading.value = true
  submitError.value = ''
  successMessage.value = ''

  try {
    if (isRegister.value) {
      const data = await registerUserApi({ ...form, email: form.email.trim() })
      if (data.data.code !== 200) {
        submitError.value = data.data.message || '注册失败，请稍后重试'
        return
      }
      switchMode()
      form.password = ''
      form.userName = ''
      form.verificationCode = ''
      successMessage.value = '注册成功，请登录'
      return
    }
    const data = await loginUserApi({
      email: form.email.trim(),
      password: form.password,
    })
    const res = data.data
    if (res.code === 200 && res.data) {
      userInfoStore.setUserInfo(res.data)
      userInfoStore.setAuthStatus(true)
      emit('loginStatus', true)
      emit('update:visible', false)
      emit('close', false)
    } else {
      submitError.value = res.message || '登录失败，请稍后重试'
      userInfoStore.removeUserInfo()
      emit('loginStatus', false)
    }
  } catch (error) {
    submitError.value = error instanceof Error ? error.message : '提交失败，请稍后重试'
    if (!isRegister.value) {
      userInfoStore.removeUserInfo()
      emit('loginStatus', false)
    }
  } finally {
    loading.value = false
  }
}

const clearErrors = () => {
  for (const field of Object.keys(errors) as FormField[]) {
    errors[field] = ''
    edited[field] = false
  }
  submitError.value = ''
  successMessage.value = ''
}
const switchMode = () => {
  cancelCode()
  form.verificationCode = ''
  isRegister.value = !isRegister.value
  clearErrors()
}

watch(
  () => props.visible,
  (visible) => {
    if (visible) return
    cancelCode()
    isRegister.value = false
    for (const field of Object.keys(form) as FormField[]) form[field] = ''
    clearErrors()
  },
)

const close = () => {
  if (loading.value || sendingCode.value) return
  emit('update:visible', false)
  emit('close', false)
}
</script>
<style scoped lang="scss" src="./auth.scss"></style>
