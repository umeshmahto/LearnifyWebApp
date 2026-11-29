import axios from 'axios';
import { getRuntimeConfig, joinApiUrl, saveRuntimeConfig } from '../config/runtimeConfig';

const initialConfig = getRuntimeConfig();
const createClient = (baseURL) => axios.create({
  baseURL,
  timeout: initialConfig.timeoutMs,
  headers: { Accept: 'application/json' },
});

export const api = createClient(initialConfig.apiBaseUrl);
export const authApi = createClient(joinApiUrl(initialConfig.apiBaseUrl, initialConfig.authServicePath));
export const masterApi = createClient(joinApiUrl(initialConfig.apiBaseUrl, initialConfig.masterServicePath));
export const studentApi = createClient(joinApiUrl(initialConfig.apiBaseUrl, initialConfig.studentServicePath));

const clients = [api, authApi, masterApi, studentApi];
clients.forEach((client) => {
  client.interceptors.request.use((request) => {
    const token = localStorage.getItem('token');
    const isPublicEndpoint = request.skipAuth || request.url === '/api/login' || request.url?.includes('/student/initiate-registration');
    request.skipSessionHandling = Boolean(isPublicEndpoint);
    delete request.skipAuth;
    if (token && !isPublicEndpoint && !request.headers.Authorization) {
      request.headers.Authorization = `Bearer ${token}`;
    }
    return request;
  });

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      const requestUrl = error.config?.url || '';
      if (error.response?.status === 401 && requestUrl !== '/api/login' && !error.config?.skipSessionHandling) {
        localStorage.removeItem('token');
        window.dispatchEvent(new Event('learnify:session-expired'));
      }
      return Promise.reject(error);
    },
  );
});

export function applyApiConfig(config, persist = true) {
  const nextConfig = persist ? saveRuntimeConfig(config) : config;
  const baseUrl = nextConfig.apiBaseUrl;

  api.defaults.baseURL = baseUrl;
  authApi.defaults.baseURL = joinApiUrl(baseUrl, nextConfig.authServicePath);
  masterApi.defaults.baseURL = joinApiUrl(baseUrl, nextConfig.masterServicePath);
  studentApi.defaults.baseURL = joinApiUrl(baseUrl, nextConfig.studentServicePath);

  clients.forEach((client) => {
    client.defaults.timeout = Number(nextConfig.timeoutMs) || 20000;
  });

  return nextConfig;
}

export async function checkApiConnection(config, signal) {
  const url = joinApiUrl(config.apiBaseUrl, config.healthCheckPath);
  return axios.get(url, {
    timeout: Number(config.timeoutMs) || 20000,
    signal,
    headers: { Accept: 'application/json' },
  });
}
