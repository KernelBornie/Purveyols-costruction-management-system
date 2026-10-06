import axios from 'axios';

// Basic device fingerprint generation with defensive error recovery
export const getFingerprint = () => {
  if (typeof window === 'undefined') return 'Server-Side';
  
  try {
    let fp = localStorage.getItem('pvl_device_fingerprint');
    if (!fp) {
      try {
        const ua = navigator.userAgent || 'UnknownUA';
        const screenWidth = window.screen?.width || 0;
        const screenHeight = window.screen?.height || 0;
        const colorDepth = window.screen?.colorDepth || 0;
        const language = navigator.language || 'en';
        const rawString = `${ua}|${screenWidth}x${screenHeight}|${colorDepth}|${language}`;
        fp = `FP-${btoa(encodeURIComponent(rawString)).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16)}`;
      } catch (e) {
        fp = `FP-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
      }
      try {
        localStorage.setItem('pvl_device_fingerprint', fp);
      } catch {}
    }
    return fp;
  } catch (err) {
    return 'FP-DEFAULT-DEVICE';
  }
};

// Use modern fetch adapter to prevent XMLHttpRequest iframe sandbox failures
const api = axios.create({
  adapter: typeof fetch !== 'undefined' ? 'fetch' : undefined,
  baseURL: '',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  try {
    const fp = getFingerprint();
    let cachedIp: string | null = null;
    try {
      cachedIp = typeof window !== 'undefined' ? localStorage.getItem('pvl_client_ip') : null;
    } catch {}
    
    if (config.headers) {
      if (typeof (config.headers as any).set === 'function') {
        (config.headers as any).set('X-Device-Fingerprint', fp);
        if (cachedIp) {
          (config.headers as any).set('X-Client-IP', cachedIp);
        }
      } else {
        config.headers['X-Device-Fingerprint'] = fp;
        if (cachedIp) {
          config.headers['X-Client-IP'] = cachedIp;
        }
      }
    }
  } catch (e) {
    console.warn('Request interceptor warning:', e);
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
          let cachedIp: string | null = null;
          try {
            cachedIp = localStorage.getItem('pvl_client_ip');
          } catch {}
          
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
        window.fetch = wrappedFetch;
      } catch (directAssignError) {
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
