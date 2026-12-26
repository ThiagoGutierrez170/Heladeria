// Validar la forma original antes de que URL simplifique rutas o delimitadores vacíos.
const apiUrlFormat = /^https?:\/\/[^/\\@?#\s]+(?:\/api)?\/?$/;

export function apiBaseUrl(value, production) {
  if (value === undefined || value === '') return '/api';
  try {
    const url = new URL(value);
    if (apiUrlFormat.test(value) && (!production || url.protocol === 'https:')) {
      return url.origin + '/api';
    }
  } catch {
    // El diagnóstico de configuración no debe incluir la URL recibida.
  }
  throw new Error('VITE_API_URL debe ser un origen válido con prefijo /api opcional.');
}
