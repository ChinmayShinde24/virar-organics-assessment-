const TOKEN_KEY = "vo_auth_token";

const readStorage = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
};

const writeStorage = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors (private mode / blocked storage)
  }
};

export const getAuthToken = () => readStorage();

export const setAuthToken = (token) => {
  writeStorage(token ? String(token) : "");
};

export const clearAuthToken = () => writeStorage("");
