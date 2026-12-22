<template>
  <div class="file-upload">
    <span :id="labelId" class="file-upload__label">{{ label }}</span>
    <div class="file-upload__actions">
      <button
        type="button"
        class="input-file"
        :aria-describedby="labelId"
        :disabled="disabled"
        @click="handleClick"
      >
        {{ selected ? '重新选择' : '选择文件' }}
      </button>
      <span v-if="selected" class="file-upload__name" role="status">{{ selected.name }}</span>
      <button v-if="selected" type="button" class="input-file" :disabled="disabled" @click="clear">
        移除
      </button>
    </div>
    <input
      ref="fileInput"
      type="file"
      :accept="accept"
      :disabled="disabled"
      hidden
      @change="handleFileChange"
    />
    <p v-if="error" class="file-upload__error" role="alert">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue'
import type { FileUploadEmits } from '@/tsInterface/index'

const fileInput = ref<HTMLInputElement | null>(null)
const props = withDefaults(
  defineProps<{ accept?: string; maxSize?: number | string; label?: string; disabled?: boolean }>(),
  { accept: '', maxSize: 0, label: '上传文件', disabled: false },
)
const selected = defineModel<File | null>({ default: null })
const error = ref('')
const labelId = useId()
function clear() {
  selected.value = null
  error.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

const emit = defineEmits<FileUploadEmits>()

const handleClick = () => {
  fileInput.value?.click()
}

const handleFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  if (!input.files || input.files.length === 0) return

  const file = input.files[0]
  input.value = ''
  error.value = ''
  if (file && Number(props.maxSize) > 0 && file.size > Number(props.maxSize) * 1024 * 1024) {
    error.value = `文件不能超过 ${props.maxSize} MB，请重新选择。`
    return
  }
  if (file && props.accept === 'image/*' && !file.type.startsWith('image/')) {
    error.value = '请选择图片文件。'
    return
  }
  if (file != null && file != undefined) {
    selected.value = file
    emit('file-selected', file)
  }
}
</script>
<style lang="scss" scoped>
.input-file {
  background-color: var(--app-input-bg);
  min-height: 40px;
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid var(--app-border);
  color: var(--app-text);
}
.file-upload {
  display: grid;
  gap: 8px;
  font-size: 13px;
}
.file-upload__label {
  font-weight: 500;
}
.file-upload__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}
.file-upload__name {
  color: var(--app-text-secondary);
  overflow-wrap: anywhere;
  min-width: 0;
}
.file-upload__error {
  color: var(--app-danger);
}
</style>
