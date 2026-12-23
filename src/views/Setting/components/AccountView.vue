<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useUserInfoStore } from '@/stores/userInfo'
import { logOutUserApi, updateUsersInfoApi } from '@/server/user'
import { validateUserName } from '@/utils/validation'
import FileUpload from '@/components/FileUpload.vue'
import logoAvatar from '@/assets/icons/user.svg'

const userStore = useUserInfoStore()
const saving = ref(false)
const signingOut = ref(false)
const error = ref('')
const message = ref('')
const previewUrl = ref('')
const avatarFailed = ref(false)
const avatar = computed(
  () => (!avatarFailed.value && (previewUrl.value || userStore.data.user.avatar)) || logoAvatar,
)
let disposed = false
let controller: AbortController | undefined
onBeforeUnmount(() => {
  disposed = true
  controller?.abort()
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
})
const form = reactive({
  coverUrl: null as File | null,
  userName: userStore.data.user.userName || '',
  desc: userStore.data.user.desc || '',
  sex: userStore.data.user.sex || '',
  birthday: userStore.data.user.birthday?.slice(0, 10) || '',
})
watch(
  () => form.coverUrl,
  (file) => {
    if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
    previewUrl.value = file ? URL.createObjectURL(file) : ''
    avatarFailed.value = false
  },
)
watch(
  () => userStore.data.user.avatar,
  () => {
    avatarFailed.value = false
  },
)
async function submit() {
  if (saving.value || signingOut.value) return
  message.value = ''
  error.value = validateUserName(form.userName)
  if (error.value) return
  saving.value = true
  controller = new AbortController()
  const account = userStore.data.user
  const token = userStore.data.token
  try {
    const payload = new FormData()
    payload.append('userName', form.userName.trim())
    if (form.coverUrl) payload.append('avatar', form.coverUrl)
    payload.append('desc', form.desc)
    payload.append('sex', form.sex)
    payload.append('birthday', form.birthday)
    const user = await updateUsersInfoApi(payload, controller.signal)
    if (disposed || userStore.data.user !== account || userStore.data.token !== token) return
    if (!user || user._id !== account._id)
      throw new Error('服务器返回的账户资料不正确，请刷新后重试。')
    // The server owns the uploaded avatar URL and normalized profile fields.
    Object.assign(userStore.data.user, user)
    form.coverUrl = null
    message.value = '个人资料已保存。'
  } catch (cause) {
    if (disposed || userStore.data.user !== account || userStore.data.token !== token) return
    error.value = cause instanceof Error ? cause.message : '保存失败，请重试。'
  } finally {
    saving.value = false
  }
}
async function outLogin() {
  if (saving.value || signingOut.value) return
  signingOut.value = true
  controller = new AbortController()
  const token = userStore.data.token
  error.value = ''
  try {
    await logOutUserApi(controller.signal)
    if (disposed || userStore.data.token !== token) return
    userStore.removeUserInfo()
  } catch (cause) {
    if (disposed || userStore.data.token !== token) return
    error.value = cause instanceof Error ? cause.message : '退出失败，请重试。'
  } finally {
    signingOut.value = false
  }
}
</script>
<template>
  <section class="account-box" aria-labelledby="account-title">
    <header class="account-heading">
      <div>
        <h1 id="account-title">账户资料</h1>
      </div>
      <button type="button" class="signout" :disabled="saving || signingOut" @click="outLogin">
        {{ signingOut ? '正在退出…' : '退出登录' }}
      </button>
    </header>
    <form class="account-form" :aria-busy="saving" @submit.prevent="submit">
      <section class="account-profile" aria-label="头像与账户">
        <span class="account-profile__avatar"
          ><img
            :src="avatar"
            :alt="form.coverUrl ? '待保存的头像预览' : '当前账户头像'"
            width="88"
            height="88"
            @error="avatarFailed = true"
        /></span>
        <div class="account-profile__details">
          <strong>{{ userStore.data.user.userName }}</strong>
          <p>{{ userStore.data.user.email }}</p>
          <FileUpload
            v-model="form.coverUrl"
            accept="image/*"
            max-size="1"
            :disabled="saving || signingOut"
            label="更换头像（不超过 1 MB）"
          />
        </div>
      </section>
      <section class="account-details" aria-labelledby="account-details-title">
        <div class="account-section-heading">
          <h2 id="account-details-title">个人信息</h2>
        </div>
        <div class="account-fields">
          <label
            >用户名<input
              v-model="form.userName"
              type="text"
              autocomplete="nickname"
              maxlength="30"
              required
              :disabled="saving || signingOut"
          /></label>
          <label
            >出生日期<input
              v-model="form.birthday"
              type="date"
              autocomplete="bday"
              :disabled="saving || signingOut"
          /></label>
          <label
            >性别<select v-model="form.sex" :disabled="saving || signingOut">
              <option value="">不透露</option>
              <option value="男">男</option>
              <option value="女">女</option>
              <option v-if="form.sex && !['男', '女'].includes(form.sex)" :value="form.sex">
                {{ form.sex }}
              </option>
            </select></label
          >
          <label class="account-fields__wide"
            >个人签名<textarea
              v-model="form.desc"
              rows="3"
              maxlength="300"
              :disabled="saving || signingOut"
            ></textarea>
          </label>
        </div>
        <p v-if="error" class="account-error" role="alert">{{ error }}</p>
        <p v-if="message" class="account-success" role="status">{{ message }}</p>
        <footer>
          <button type="submit" class="submit" :disabled="saving || signingOut">
            {{ saving ? '正在保存…' : '保存更改' }}
          </button>
        </footer>
      </section>
    </form>
  </section>
</template>
<style scoped lang="scss" src="../account.scss"></style>
