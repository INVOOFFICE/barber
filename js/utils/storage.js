const namespace = "gvora:";

export const storage = {
  get(key, fallback = null) {
    try {
      const value = window.localStorage.getItem(`${namespace}${key}`);
      return value ? JSON.parse(value) : fallback;
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    try {
      window.localStorage.setItem(`${namespace}${key}`, JSON.stringify(value));
    } catch {
      // Storage is optional; private browsing can block it.
    }
  },
};
