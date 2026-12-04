// The Spring service returns {code, message, data} even for business errors.
const modeKey = 'gatherhub.connection.mode';
const baseKey = 'gatherhub.connection.url';
const defaultBase = location.port === '8080' ? location.origin + '/api' : 'http://localhost:8080/api';

// Keep a tab on its chosen dataset even if another tab changes its default.
let mode = localStorage.getItem(modeKey) === 'live' ? 'live' : 'demo';
let baseUrl = localStorage.getItem(baseKey) || defaultBase;
export const getMode = () => mode;
export const getBase = () => baseUrl;
const tokenKey = base => 'gatherhub.auth.token:' + base;
export function clearAuth() {
  if (mode === 'live') sessionStorage.removeItem(tokenKey(baseUrl));
}

export function setMode(value) {
  if (!['live', 'demo'].includes(value)) throw new Error('请选择有效的数据模式。');
  localStorage.setItem(modeKey, value);
  mode = value;
}

export function setBase(value) {
  const url = new URL(value?.trim() || defaultBase, defaultBase);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('请输入有效的 HTTP 或 HTTPS 接口地址。');
  }
  const base = url.origin + (url.pathname.replace(/\/+$/, '') || '/api');
  localStorage.setItem(baseKey, base);
  baseUrl = base;
}

export async function api(path, {method = 'GET', body} = {}) {
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error('接口路径无效。');
  if (getMode() === 'demo') {
    const {demoRequest} = await import('./demo.js');
    return demoRequest(method, path, body);
  }
  const base = getBase();
  const token = sessionStorage.getItem(tokenKey(base));
  const headers = {Accept: 'application/json'};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(base + path, {
      method, headers, body: JSON.stringify(body), signal: controller.signal, cache: 'no-store'
    });
    let result;
    try {
      result = await response.json();
    } catch (error) {
      if (controller.signal.aborted) throw error;
      throw new Error('接口未返回 JSON（HTTP ' + response.status + '），请核对 API 地址。');
    }
    if (!response.ok || Number(result?.code) !== 200) {
      const error = new Error(result?.message || '接口请求失败（HTTP ' + response.status + '）。');
      error.status = response.status;
      throw error;
    }
    if (path === '/auth/login' && result.data?.token) {
      sessionStorage.setItem(tokenKey(base), result.data.token);
    }
    return result.data;
  } catch (error) {
    if (controller.signal.aborted || error instanceof TypeError) {
      throw new Error(method === 'GET' ? '无法连接后端，请检查 API 地址和服务状态。' : '未收到后端确认，请先刷新查看是否已保存。');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

