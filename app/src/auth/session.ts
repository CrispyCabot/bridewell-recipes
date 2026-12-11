const KEY = 'br.session';

export const sessionToken = () => window.localStorage.getItem(KEY);
export const saveSessionToken = (token: string) => window.localStorage.setItem(KEY, token);
export const clearSessionToken = () => window.localStorage.removeItem(KEY);
