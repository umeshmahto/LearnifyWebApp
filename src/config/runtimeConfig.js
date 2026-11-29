const STORAGE_KEY = 'learnify:runtime-config';

const trimTrailingSlash = (value = '') => String(value).trim().replace(/\/+$/, '');
const normalizePath = (value = '') => {
  const path = String(value).trim();
  if (!path) return '';
  return `/${path.replace(/^\/+|\/+$/g, '')}`;
};

export const environmentConfig = {
  apiBaseUrl: trimTrailingSlash(import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'),
  authServicePath: normalizePath(import.meta.env.VITE_AUTH_SERVICE_PATH || '/authservice/api'),
  masterServicePath: normalizePath(import.meta.env.VITE_MASTER_SERVICE_PATH || '/masterservice/api'),
  studentServicePath: normalizePath(import.meta.env.VITE_STUDENT_SERVICE_PATH || '/studentservice/api'),
  timeoutMs: Number(import.meta.env.VITE_API_TIMEOUT_MS || 20000),
  healthCheckPath: normalizePath(import.meta.env.VITE_HEALTH_CHECK_PATH || '/actuator/health'),
};

export function getRuntimeConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      ...environmentConfig,
      ...saved,
      apiBaseUrl: trimTrailingSlash(saved.apiBaseUrl ?? environmentConfig.apiBaseUrl),
      authServicePath: normalizePath(saved.authServicePath ?? environmentConfig.authServicePath),
      masterServicePath: normalizePath(saved.masterServicePath ?? environmentConfig.masterServicePath),
      studentServicePath: normalizePath(saved.studentServicePath ?? environmentConfig.studentServicePath),
      healthCheckPath: normalizePath(saved.healthCheckPath ?? environmentConfig.healthCheckPath),
      timeoutMs: Number(saved.timeoutMs ?? environmentConfig.timeoutMs),
    };
  } catch {
    return { ...environmentConfig };
  }
}

export function saveRuntimeConfig(config) {
  const nextConfig = {
    ...getRuntimeConfig(),
    ...config,
    apiBaseUrl: trimTrailingSlash(config.apiBaseUrl),
    authServicePath: normalizePath(config.authServicePath),
    masterServicePath: normalizePath(config.masterServicePath),
    studentServicePath: normalizePath(config.studentServicePath),
    healthCheckPath: normalizePath(config.healthCheckPath),
    timeoutMs: Number(config.timeoutMs),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextConfig));
  return nextConfig;
}

export function resetRuntimeConfig() {
  localStorage.removeItem(STORAGE_KEY);
  return { ...environmentConfig };
}

export function joinApiUrl(baseUrl, path = '') {
  return `${trimTrailingSlash(baseUrl)}${normalizePath(path)}`;
}

export { STORAGE_KEY };
