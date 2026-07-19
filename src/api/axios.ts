import axios from 'axios';

// Basic device fingerprint generation
export const getFingerprint = () => {
  if (typeof window === 'undefined') return 'Server-Side';
  
  let fp = localStorage.getItem('pvl_device_fingerprint');
  if (!fp) {
    try {
      const ua = navigator.userAgent || 'UnknownUA';
      const screenWidth = window.screen?.width || 0;
      const screenHeight = window.screen?.height || 0;
      const colorDepth = window.screen?.colorDepth || 0;
      const language = navigator.language || 'en';
      const rawString = `${ua}|${screenWidth}x${screenHeight}|${colorDepth}|${language}`;
      // Safe base64 encoding
      fp = `FP-${btoa(encodeURIComponent(rawString)).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16)}`;
    } catch (e) {
      fp = `FP-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    }
    localStorage.setItem('pvl_device_fingerprint', fp);
  }
  return fp;
};

const api = axios.create({
  baseURL: '/',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const fp = getFingerprint();
  const cachedIp = typeof window !== 'undefined' ? localStorage.getItem('pvl_client_ip') : null;
  
  config.headers['X-Device-Fingerprint'] = fp;
  if (cachedIp) {
    config.headers['X-Client-IP'] = cachedIp;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Intercept window.fetch globally to inject security tracking headers with high-resiliency fallback
if (typeof window !== 'undefined') {
  try {
    const originalFetch = window.fetch;
    if (originalFetch) {
      const wrappedFetch = async function (this: any, input: RequestInfo | URL, init?: RequestInit) {
        try {
          const fp = getFingerprint();
          const cachedIp = localStorage.getItem('pvl_client_ip');
          
          const newInit: RequestInit = init ? { ...init } : {};
          const headers = new Headers(newInit.headers || {});
          
          headers.set('X-Device-Fingerprint', fp);
          if (cachedIp) {
            headers.set('X-Client-IP', cachedIp);
          }
          
          newInit.headers = headers;
          return originalFetch.call(this || window, input, newInit);
        } catch (e) {
          // Absolute fallback if header creation or assignment fails
          return originalFetch.call(this || window, input, init);
        }
      };

      try {
        // Direct assignment attempt
        window.fetch = wrappedFetch;
      } catch (directAssignError) {
        // Fallback: Object.defineProperty attempt
        Object.defineProperty(window, 'fetch', {
          value: wrappedFetch,
          writable: true,
          configurable: true,
          enumerable: true
        });
      }
    }
  } catch (err) {
    console.warn('[Security Tracking] Unable to override global window.fetch due to iframe/sandbox constraints. Falling back to default headers.', err);
  }
}

export default api;
