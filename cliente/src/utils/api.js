import axios from 'axios';
import { apiBaseUrl } from './apiBaseUrl.js';

const api = axios.create({
  baseURL: apiBaseUrl(import.meta.env.VITE_API_URL, import.meta.env.PROD),
});

export default api;
