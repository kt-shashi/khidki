export type Theme = 'light' | 'dark';

export const THEME_KEY = 'khidki.theme';

/** Applies a stored choice. Without one, the stylesheet follows the system. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem('${THEME_KEY}');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch{}`;
