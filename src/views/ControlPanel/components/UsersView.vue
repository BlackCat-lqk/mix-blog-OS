<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, useId, watch } from 'vue'
import type { ManagedUser, ManagedUserInput } from '@/tsInterface/index'
import { useUserInfoStore } from '@/stores/userInfo'
import { validateEmail, validatePassword, validateUserName } from '@/utils/validation'
import { useUserManagement } from '../useUserManagement'

const props = defineProps<{ active: boolean }>()
const userStore = useUserInfoStore()
const {
  users,
  total,
  loading,
  saving,
  error,
  mutationError,
  message,
  query,
  pageCount,
  loadUsers,
  saveUser,
  removeUser,
} = useUserManagement()
const keyword = ref('')
const status = ref('')
const dialog = ref<HTMLDialogElement>()
const titleId = useId()
const mode = ref<'create' | 'edit' | 'delete'>('create')
const selectedUser = ref<ManagedUser>()
const formError = ref('')
const form = reactive<ManagedUserInput>({
  userName: '',
  email: '',
  password: '',
  role: 'user',
  status: 'active',
  desc: '',
})
const isSelf = computed(() => selectedUser.value?._id === userStore.data.user._id)
const roleName = (value: string) =>
  ({ admin: '管理员', user: '普通用户' })[value] || value || '未设置'
const statusName = (value: string) =>
  ({ active: '正常', disabled: '已禁用' })[value] || value || '未设置'
const formatDate = (value: string) => {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('zh-CN')
}

function search() {
  query.keyword = keyword.value.trim()
  query.status = status.value
  query.page = 1
  message.value = ''
  void loadUsers()
}
function resetFilters() {
  keyword.value = ''
  status.value = ''
  search()
}

function changePage(page: number) {
  if (loading.value || page < 1 || page > pageCount.value) return
  query.page = page
  void loadUsers()
}

function openDialog(action: typeof mode.value, user?: ManagedUser) {
  mode.value = action
  selectedUser.value = user
  mutationError.value = ''
  formError.value = ''
  Object.assign(form, {
    userName: user?.userName ?? '',
    email: user?.email ?? '',
    password: '',
    role: user?.role || 'user',
    status: user?.status || 'active',
    desc: user?.desc ?? '',
  })
  dialog.value?.showModal()
}

function closeDialog() {
  if (!saving.value) dialog.value?.close()
}

async function submit() {
  if (saving.value) return
  if (mode.value === 'delete') {
    if (selectedUser.value && (await removeUser(selectedUser.value))) dialog.value?.close()
    return
  }
  formError.value =
    validateUserName(form.userName) ||
    validateEmail(form.email) ||
    (mode.value === 'create' || form.password ? validatePassword(form.password ?? '') : '')
  if (formError.value) return
  const data: ManagedUserInput = {
    userName: form.userName,
    email: form.email.trim(),
    role: form.role,
    status: form.status,
    desc: form.desc.trim(),
  }
  if (form.password) data.password = form.password
  if (await saveUser(data, selectedUser.value)) dialog.value?.close()
}

watch(
  () => props.active,
  (active) => {
    if (!active) dialog.value?.close()
  },
)
onMounted(loadUsers)
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <section v-reveal.self class="users" aria-label="用户管理">
    <header class="users__header">
      <div>
        <h1>用户管理</h1>
        <p class="users__description">管理账号资料、角色与访问状态。</p>
      </div>
      <button class="primary-button" type="button" :disabled="saving" @click="openDialog('create')">
        <span aria-hidden="true">＋</span> 新增用户
      </button>
    </header>
    <div class="panel-summary" aria-label="用户列表概况">
      <div>
        <span>匹配用户</span><strong>{{ loading || error ? '—' : total }}<small>位</small></strong>
        <p>当前筛选结果</p>
      </div>
      <div>
        <span>本页正常</span
        ><strong
          >{{ loading || error ? '—' : users.filter((user) => user.status === 'active').length
          }}<small>位</small></strong
        >
        <p>当前页可用账号</p>
      </div>
      <div>
        <span>本页管理员</span
        ><strong
          >{{ loading || error ? '—' : users.filter((user) => user.role === 'admin').length
          }}<small>位</small></strong
        >
        <p>当前页管理角色</p>
      </div>
    </div>

    <section class="panel-data" aria-label="列表与筛选">
      <div class="panel-list-heading">
        <h2>用户列表 <span>{{ loading || error ? '—' : total }}</span></h2>
        <p>账号信息与访问权限</p>
      </div>
      <form class="users__toolbar" role="search" @submit.prevent="search">
        <input
          v-model="keyword"
          type="search"
          placeholder="搜索用户名或邮箱"
          aria-label="搜索用户名或邮箱"
        />
        <select v-model="status" aria-label="按用户状态筛选">
          <option value="">全部状态</option>
          <option value="active">正常</option>
          <option value="disabled">已禁用</option>
        </select>
        <button class="secondary-button" type="submit" :disabled="saving">搜索</button>
        <button
          class="secondary-button"
          type="button"
          :disabled="loading || saving"
          @click="loadUsers"
        >
          刷新
        </button>
        <button
          v-if="keyword || status || query.keyword || query.status"
          class="filter-reset"
          type="button"
          :disabled="loading || saving"
          @click="resetFilters"
        >
          重置
        </button>
      </form>

      <p v-if="message" class="users__notice" role="status">{{ message }}</p>

      <div
        class="users__table-wrap"
        :aria-busy="loading"
        tabindex="0"
        role="region"
        aria-label="可横向滚动的用户表格"
      >
        <table>
          <caption class="sr-only">
            用户列表
          </caption>
          <thead>
            <tr>
              <th scope="col">用户</th>
              <th scope="col">角色</th>
              <th scope="col">状态</th>
              <th scope="col">注册时间</th>
              <th scope="col">操作</th>
            </tr>
          </thead>
          <tbody v-reveal="users">
            <tr v-for="user in users" :key="user._id">
              <td>
                <div class="user-identity">
                  <span class="user-avatar" aria-hidden="true">{{
                    (user.userName || user.email || '?').slice(0, 1).toUpperCase()
                  }}</span>
                  <div>
                    <strong>{{ user.userName || '未命名用户' }}</strong>
                    <span v-if="user._id === userStore.data.user._id" class="self-badge">我</span>
                    <span class="user-email">{{ user.email }}</span>
                  </div>
                </div>
              </td>
              <td>
                <span class="role-badge" :class="{ 'role-badge--admin': user.role === 'admin' }">{{
                  roleName(user.role)
                }}</span>
              </td>
              <td>
                <span
                  class="status-badge"
                  :class="{ 'status-badge--active': user.status === 'active' }"
                  >{{ statusName(user.status) }}</span
                >
              </td>
              <td class="user-date">{{ formatDate(user.createdAt) }}</td>
              <td>
                <div class="row-actions">
                  <button
                    type="button"
                    :disabled="saving"
                    :aria-label="`编辑用户 ${user.userName}`"
                    @click="openDialog('edit', user)"
                  >
                    编辑
                  </button>
                  <button
                    class="danger-text"
                    type="button"
                    :disabled="saving || user._id === userStore.data.user._id"
                    :title="
                      user._id === userStore.data.user._id ? '不能删除当前登录账号' : undefined
                    "
                    :aria-label="`删除用户 ${user.userName}`"
                    @click="openDialog('delete', user)"
                  >
                    删除
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <AppSkeleton v-if="loading" :count="6" label="正在加载用户…" />
        <div v-else-if="error" class="users__empty" role="alert">
          <strong>暂时无法加载用户</strong>
          <p>{{ error }}</p>
          <button class="secondary-button" type="button" @click="loadUsers">重新加载</button>
        </div>
        <div v-else-if="!users.length" class="users__empty" role="status">
          <svg
            class="empty-icon"
            viewBox="0 0 48 48"
            fill="none"
            stroke="currentColor"
            stroke-width="1.4"
            aria-hidden="true"
          >
            <circle cx="24" cy="16" r="7" />
            <path d="M10 39v-3a14 14 0 0 1 28 0v3M6 7h8M10 3v8" />
          </svg>
          <strong>{{ query.keyword || query.status ? '未找到符合条件的用户' : '暂无用户' }}</strong>
          <p>
            {{
              query.keyword || query.status
                ? '试试其他关键词或筛选条件'
                : '点击「新增用户」创建第一个账号'
            }}
          </p>
        </div>
      </div>

      <footer class="users__pagination">
        <span>{{ loading ? '正在加载…' : error ? '加载失败' : `共 ${total} 位用户` }}</span>
        <div>
          <button
            class="secondary-button"
            type="button"
            :disabled="loading || saving || !!error || query.page <= 1"
            @click="changePage(query.page - 1)"
          >
            上一页
          </button>
          <span>{{ query.page }} / {{ pageCount }}</span>
          <button
            class="secondary-button"
            type="button"
            :disabled="loading || saving || !!error || query.page >= pageCount"
            @click="changePage(query.page + 1)"
          >
            下一页
          </button>
        </div>
      </footer>
    </section>

    <dialog
      v-dialog-motion
      ref="dialog"
      class="user-dialog"
      :aria-labelledby="titleId"
      @cancel.prevent="closeDialog"
    >
      <form novalidate @submit.prevent="submit">
        <header class="user-dialog__header">
          <h2 :id="titleId">
            {{ mode === 'delete' ? '删除用户' : mode === 'edit' ? '编辑用户' : '新增用户' }}
          </h2>
          <button
            type="button"
            class="dialog-close"
            aria-label="关闭用户编辑弹窗"
            :disabled="saving"
            @click="closeDialog"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </header>
        <div v-if="mode === 'delete'" class="user-dialog__body">
          <p>确定删除用户「{{ selectedUser?.userName || selectedUser?.email }}」吗？</p>
          <p class="delete-hint">删除后将无法恢复，请确认后再操作。</p>
        </div>
        <div v-else class="user-dialog__body user-form">
          <p class="editor-intro">
            {{
              mode === 'edit'
                ? '更新账号资料，保存后立即生效。'
                : '填写基本信息，为新成员创建账号。'
            }}
          </p>
          <label
            >用户名 <span class="required">*</span
            ><input
              v-model="form.userName"
              name="userName"
              autocomplete="off"
              required
              autofocus
              :disabled="saving"
          /></label>
          <label
            >邮箱 <span class="required">*</span
            ><input
              v-model="form.email"
              name="email"
              type="email"
              autocomplete="off"
              required
              :disabled="saving"
          /></label>
          <label
            >{{ mode === 'edit' ? '重置密码' : '初始密码' }}
            <span v-if="mode === 'create'" class="required">*</span
            ><input
              v-model="form.password"
              name="password"
              type="password"
              autocomplete="new-password"
              :placeholder="mode === 'edit' ? '留空则保留原密码' : '至少 4 个字符'"
              :required="mode === 'create'"
              :disabled="saving"
          /></label>
          <div class="user-form__row">
            <label
              >角色<select v-model="form.role" :disabled="saving || isSelf">
                <option value="user">普通用户</option>
                <option value="admin">管理员</option>
                <option v-if="!['user', 'admin'].includes(form.role)" :value="form.role">
                  {{ form.role }}
                </option>
              </select></label
            >
            <label
              >状态<select v-model="form.status" :disabled="saving || isSelf">
                <option value="active">正常</option>
                <option value="disabled">已禁用</option>
                <option v-if="!['active', 'disabled'].includes(form.status)" :value="form.status">
                  {{ form.status }}
                </option>
              </select></label
            >
          </div>
          <p v-if="isSelf" class="user-form__hint">当前登录账号的角色和状态不可在此修改。</p>
          <label
            >简介<textarea
              v-model="form.desc"
              name="desc"
              rows="3"
              maxlength="500"
              :disabled="saving"
            />
          </label>
        </div>
        <p v-if="formError || mutationError" class="user-dialog__error" role="alert">
          {{ formError || mutationError }}
        </p>
        <footer class="user-dialog__footer">
          <button class="secondary-button" type="button" :disabled="saving" @click="closeDialog">
            取消
          </button>
          <button
            :class="mode === 'delete' ? 'danger-button' : 'primary-button'"
            type="submit"
            :disabled="saving"
          >
            {{ saving ? '正在提交…' : mode === 'delete' ? '确认删除' : '保存' }}
          </button>
        </footer>
      </form>
    </dialog>
  </section>
</template>

<style scoped lang="scss" src="../panel-content.scss"></style>
