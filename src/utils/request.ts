import axios from "axios";
import { useUserInfoStore } from "@/stores/userInfo";

const service = axios.create({
  baseURL: "/api",
  timeout: 10000 * 60, // 请求超时时间（10分钟）
});

// 请求拦截器
service.interceptors.request.use(
  (config) => {
    // 在请求发送之前做一些处理
    const userData = localStorage.getItem("userInfo");
    const token = userData ? JSON.parse(userData).data.token : "";
    if (token) {
      // 让每个请求携带token-- ['X-Token']为自定义key 请根据实际情况自行修改
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// 响应拦截器
service.interceptors.response.use(
  (response) => {
    const res = response.data;
    if (res.data.code === 200) {
      return res;
    } else {
      if (res.data.code === 401) useUserInfoStore().removeUserInfo();
      return Promise.reject(new Error(res.data.message || "Unknown error"));
    }
  },
  (error) => {
    if (error.response?.status === 401) useUserInfoStore().removeUserInfo();
    const payload = error.response?.data as
      | { data?: { message?: string }; message?: string }
      | undefined;
    const fallback = [502, 503, 504].includes(error.response?.status)
      ? "服务暂时无法连接，请稍后重试"
      : error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT'
        ? "连接超时，请检查网络后重试"
        : !error.response
          ? "网络连接异常，请检查网络后重试"
          : error.message || "请求失败，请稍后重试";
    const msg = payload?.data?.message ?? payload?.message ?? fallback;
    const retryAfter = Number(error.response?.headers?.["retry-after"]);
    return Promise.reject(Object.assign(new Error(msg), {
      retryAfter: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    }));
  },
);

export default service;
