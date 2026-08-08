/**
 * @typedef {Object} User
 * @property {number} id
 * @property {string} email
 * @property {string} username
 */

/**
 * @typedef {Object} AppState
 * @property {User | null} user
 * @property {string | null} token
 */

const STORAGE_KEY = "finpulse_token";

/** @type {AppState} */
let state = {
  user: null,
  token: localStorage.getItem(STORAGE_KEY),
};

/** @type {Set<(next: AppState) => void>} */
const listeners = new Set();

/**
 * @returns {AppState}
 */
export function getState() {
  return state;
}

/**
 * @param {Partial<AppState>} next
 */
export function setState(next) {
  state = { ...state, ...next };

  if (next.token !== undefined) {
    if (next.token) {
      localStorage.setItem(STORAGE_KEY, next.token);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  listeners.forEach((listener) => listener(state));
}

/**
 * @param {(next: AppState) => void} listener
 * @returns {() => void}
 */
export function subscribe(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
