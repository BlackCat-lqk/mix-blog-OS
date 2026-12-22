<script setup lang="ts">
import { onBeforeUnmount, reactive, ref } from 'vue'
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
let disposed = false
let controller: AbortController | undefined
onBeforeUnmount(() => {
  disposed = true
  controller?.abort()
})
const form = reactive({
  coverUrl: null as File | null,
  userName: userStore.data.user.userName || '',
  desc: userStore.data.user.desc || '',
  sex: userStore.data.user.sex || '',
  birthday: userStore.data.user.birthday?.slice(0, 10) || '',
})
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
      <p>你的专属空间</p>
      <h1 id="account-title">账户资料</h1>
      <span>管理个人信息，让大家更好地认识你。</span>
    </header>
    <div class="account-profile">
      <img
        :src="userStore.data.user.avatar || logoAvatar"
        alt="当前账户头像"
        width="64"
        height="64"
      />
      <div>
        <strong>{{ userStore.data.user.userName }}</strong>
        <p>{{ userStore.data.user.email }}</p>
      </div>
      <button type="button" class="signout" :disabled="saving || signingOut" @click="outLogin">
        {{ signingOut ? '正在退出…' : '退出登录' }}
      </button>
    </div>
    <form class="account-form" :aria-busy="saving" @submit.prevent="submit">
      <h2>个人信息</h2>
      <FileUpload
        v-model="form.coverUrl"
        accept="image/*"
        max-size="1"
        :disabled="saving || signingOut"
        label="更换头像（不超过 1 MB）"
      />
      <div class="account-fields">
        <label
          >用户名<input
            v-model="form.userName"
            type="text"
            autocomplete="nickname"
            maxlength="30"
            required
            :disabled="saving"
        /></label>
        <label
          >性别<select v-model="form.sex" :disabled="saving">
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
            placeholder="写一句话介绍自己"
            :disabled="saving"
          ></textarea>
        </label>
        <label
          >出生日期<input
            v-model="form.birthday"
            type="date"
            autocomplete="bday"
            :disabled="saving"
        /></label>
      </div>
      <p v-if="error" class="account-error" role="alert">{{ error }}</p>
      <p v-if="message" class="account-success" role="status">{{ message }}</p>
      <footer>
        <span>更改后记得保存</span
        ><button type="submit" class="submit" :disabled="saving || signingOut">
          {{ saving ? '正在保存…' : '保存更改' }}
        </button>
      </footer>
    </form>
  </section>
</template>

<style scoped lang="scss">
.account-box {
  max-width: 880px;
  margin-inline: auto;
  color: var(--app-text);
}
.account-heading > p {
  font-size: 12px;
  font-weight: 600;
  color: var(--app-accent);
}
.account-heading h1 {
  margin: 4px 0 8px;
  font-size: 28px;
}
.account-heading > span,
.account-profile p {
  color: var(--app-text-secondary);
  font-size: 13px;
  overflow-wrap: anywhere;
}
.account-profile {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-block: 24px;
  padding: 20px;
  border: 1px solid var(--app-border);
  border-radius: 12px;
  background: var(--material-card);
}
.account-profile > img {
  flex-shrink: 0;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  object-fit: cover;
}
.account-profile > div {
  flex: 1;
  min-width: 0;
}
.account-profile strong {
  display: block;
  margin-bottom: 4px;
  overflow-wrap: anywhere;
}
button {
  min-height: 40px;
  padding: 8px 16px;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  color: var(--app-text);
  background: var(--material-card);
  font-size: 13px;
}
.signout {
  color: var(--app-danger);
}
button:disabled {
  opacity: 0.5;
}
.account-form {
  display: grid;
  gap: 20px;
  padding: 24px;
  border: 1px solid var(--app-border);
  border-radius: 12px;
  background: var(--material-card);
}
.account-form h2 {
  font-size: 16px;
}
.account-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}
.account-fields label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
  font-weight: 500;
}
.account-fields__wide {
  grid-column: 1 / -1;
}
input,
select,
textarea {
  width: 100%;
  min-width: 0;
  min-height: 42px;
  padding: 10px 12px;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  color: var(--app-text);
  background: var(--material-control);
  font-size: 14px;
}
textarea {
  resize: vertical;
}
.account-error {
  color: var(--app-danger);
  font-size: 13px;
}
.account-success {
  color: var(--app-success);
  font-size: 13px;
}
.account-form footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 16px;
  border-top: 1px solid var(--app-border);
}
.account-form footer > span {
  color: var(--app-text-secondary);
  font-size: 12px;
}
button.submit {
  background: var(--app-accent);
  color: var(--app-on-accent);
  border-color: var(--app-accent);
}
@container os-window (max-width: 560px) {
  .account-fields {
    grid-template-columns: 1fr;
  }
  .account-form {
    padding: 16px;
  }
  .account-profile {
    padding: 16px;
    gap: 12px;
  }
}
</style>
