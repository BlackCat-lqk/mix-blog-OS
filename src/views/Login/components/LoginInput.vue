<!--
  LoginInput — 登录表单输入组件
  支持：文本/密码、图标前缀、密码可见切换、错误状态
-->
<template>
  <div
    class="login-input"
    :class="{
      'login-input--error': hasError,
      'login-input--disabled': disabled,
    }"
  >
    <!-- 标签 -->
    <label class="login-input__label" :for="`login-input-${uid}`">
      {{ label }}
    </label>

    <!-- 输入区域 -->
    <div class="login-input__wrapper">
      <!-- 左侧图标 -->
      <span v-if="icon || $slots.icon" class="login-input__icon" aria-hidden="true">
        <slot name="icon"><img :src="icon" alt="" /></slot>
      </span>

      <input
        :id="`login-input-${uid}`"
        :type="inputType"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :autocomplete="autocomplete"
        :inputmode="inputmode"
        :maxlength="maxlength"
        required
        :aria-invalid="hasError"
        :aria-describedby="
          hasError ? `login-input-error-${uid}` : hint ? `login-input-hint-${uid}` : undefined
        "
        class="login-input__field"
        @input="onInput"
        @blur="emit('blur')"
      />

      <!-- 密码可见切换 -->
      <button
        v-if="type === 'password'"
        type="button"
        class="login-input__toggle"
        :disabled="disabled"
        :aria-label="showPassword ? '隐藏密码' : '显示密码'"
        :aria-pressed="showPassword"
        @click="togglePassword"
      >
        <!-- 眼睛关闭图标 -->
        <img v-if="!showPassword" :src="eyeClose" alt="" />
        <!-- 眼睛开启图标 -->
        <img v-else :src="eyeOpen" alt="" />
      </button>
    </div>

    <!-- 错误信息 -->
    <p v-if="hasError" :id="`login-input-error-${uid}`" class="login-input__error" role="alert">
      {{ error }}
    </p>
    <p v-else-if="hint" :id="`login-input-hint-${uid}`" class="login-input__hint">{{ hint }}</p>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, useId } from 'vue'
import eyeOpen from '@/assets/icons/eye-open-light.svg'
import eyeClose from '@/assets/icons/eye-close-light.svg'
const uid = useId()

const props = withDefaults(
  defineProps<{
    /** v-model 绑定值 */
    modelValue: string
    /** 输入框标签（无障碍必需） */
    label: string
    /** 输入类型 */
    type?: 'text' | 'password' | 'email'
    autocomplete?: string
    inputmode?: 'text' | 'email' | 'numeric'
    maxlength?: number
    /** 占位提示 */
    placeholder?: string
    hint?: string
    /** 错误信息（非空时显示错误状态） */
    error?: string
    /** 是否禁用 */
    disabled?: boolean
    /** 左侧图标 SVG 路径（可选） */
    icon?: string
  }>(),
  {
    type: 'text',
    autocomplete: 'off',
    inputmode: 'text',
    placeholder: '',
    hint: '',
    error: '',
    disabled: false,
    icon: '',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  blur: []
}>()

// ---- 密码可见切换 ----
const showPassword = ref(false)
const inputType = computed(() => {
  if (props.type === 'password' && showPassword.value) return 'text'
  return props.type
})

const togglePassword = () => {
  showPassword.value = !showPassword.value
}

// ---- 计算状态 ----
const hasError = computed(() => !!props.error)

const onInput = (e: Event) => {
  const target = e.target as HTMLInputElement
  emit('update:modelValue', target.value)
}
</script>
<style scoped lang="scss">
.login-input {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
}
.login-input__label {
  color: var(--auth-ink, var(--app-text));
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
}
.login-input__wrapper {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
  height: 48px;
  border: 1px solid var(--auth-border, var(--app-border));
  border-radius: 10px;
  background: var(--auth-input, var(--app-input-bg));
  transition:
    border-color var(--app-motion-fast),
    box-shadow var(--app-motion-fast),
    background var(--app-motion-fast);
}
.login-input__icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 100%;
  padding-left: 6px;
  color: var(--auth-muted, var(--app-text-secondary));
}
.login-input__icon :deep(svg),
.login-input__icon img {
  width: 18px;
  height: 18px;
}
.login-input__icon img,
.login-input__toggle img {
  filter: var(--app-icon-filter);
  opacity: 0.65;
}
.login-input__field {
  flex: 1;
  min-width: 0;
  width: 100%;
  height: 100%;
  padding: 0 14px;
  border: 0;
  border-radius: inherit;
  outline: 0;
  color: var(--auth-ink, var(--app-text));
  background: transparent;
  font: inherit;
  font-size: 14px;
  caret-color: var(--auth-accent, var(--app-accent));
}
.login-input__icon + .login-input__field {
  padding-left: 4px;
}
.login-input__field::placeholder {
  color: var(--auth-muted, var(--app-text-secondary));
  opacity: 0.85;
  font-size: 13px;
}
.login-input__field:focus-visible {
  outline: none;
}
.login-input__wrapper:focus-within {
  border-color: var(--auth-accent, var(--app-accent));
  background: var(--auth-bg, var(--app-surface));
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--auth-accent, var(--app-accent)) 12%, transparent);
}
.login-input__toggle {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  margin-right: 2px;
  padding: 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--auth-muted, var(--app-text-secondary));
  cursor: pointer;
}
.login-input__toggle img {
  width: 18px;
  height: 18px;
}
.login-input__toggle:hover {
  background: color-mix(in srgb, var(--auth-accent, var(--app-accent)) 7%, transparent);
}
.login-input__toggle:focus-visible {
  outline: 2px solid var(--auth-accent, var(--app-accent));
  outline-offset: -3px;
}
.login-input--error .login-input__wrapper {
  border-color: var(--app-danger);
}
.login-input--error .login-input__wrapper:focus-within {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--app-danger) 12%, transparent);
}
.login-input__error {
  color: var(--app-danger);
  font-size: 12px;
  line-height: 1.6;
}
.login-input__hint {
  color: var(--auth-muted, var(--app-text-secondary));
  font-size: 12px;
  line-height: 1.7;
}
.login-input--disabled {
  opacity: 0.55;
}
@media (max-width: 680px), (pointer: coarse) {
  .login-input__field {
    font-size: 16px;
  }
}
</style>
