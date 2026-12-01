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
let activeAuthTransitions = 0;

function getAuthTransitionMode(request) {
  const requestPath = `${request.baseURL || ''}/${request.url || ''}`
    .split('?')[0]
    .replace(/\\/g, '/')
    .replace(/\/+$/, '')
    .toLowerCase();

  if (/\/(?:log-out|logout)$/.test(requestPath)) return 'logout';
  if (/\/(?:login|google-login)$/.test(requestPath) || /\/student\/google-register$/.test(requestPath)) return 'login';
  return '';
}

function dispatchAuthTransition(active, mode) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('learnify:auth-transition', {
    detail: { active, mode, count: activeAuthTransitions },
  }));
}

function startAuthTransition(request, mode) {
  if (!mode || request.__learnifyAuthTransition) return;
  request.__learnifyAuthTransition = { mode, finishing: false };
  activeAuthTransitions += 1;
  dispatchAuthTransition(true, mode);
}

function finishAuthTransition(request) {
  const transition = request?.__learnifyAuthTransition;
  if (!transition || transition.finishing) return;
  transition.finishing = true;

  // A short tail keeps the overlay visible while React Router mounts the next screen.
  window.setTimeout(() => {
    if (!request.__learnifyAuthTransition) return;
    delete request.__learnifyAuthTransition;
    activeAuthTransitions = Math.max(0, activeAuthTransitions - 1);
    dispatchAuthTransition(activeAuthTransitions > 0, transition.mode);
  }, 320);
}

clients.forEach((client) => {
  client.interceptors.request.use((request) => {
    startAuthTransition(request, getAuthTransitionMode(request));
    const token = localStorage.getItem('token');
    const requestPath = String(request.url || '').split('?')[0].replace(/\/+$/, '').toLowerCase();
    const isAuthEndpoint = /\/(?:login|google-login|google-register)$/.test(requestPath) || requestPath === '/login' || requestPath === '/api/login';
    const isPublicEndpoint = request.skipAuth || isAuthEndpoint || requestPath.endsWith('/student/initiate-registration');
    request.skipSessionHandling = Boolean(isPublicEndpoint);
    delete request.skipAuth;
    if (token && !isPublicEndpoint && !request.headers.Authorization) {
      request.headers.Authorization = `Bearer ${token}`;
    }
    return request;
  });

  client.interceptors.response.use(
    (response) => {
      finishAuthTransition(response.config);
      return response;
    },
    (error) => {
      finishAuthTransition(error.config);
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
