/* Blocking, same-origin bootstrap: apply the saved mode before styles/paint. */
(() => {
  if (/^\/admin(?:\/|$)/.test(location.pathname)) {
    const root = document.documentElement;
    delete root.dataset.nattonTheme;
    delete root.dataset.theme;
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
    return;
  }
  let theme = 'dark';
  try {
    const saved = localStorage.getItem('natton-theme');
    if (saved === 'light' || saved === 'dark') theme = saved;
  } catch { /* Storage is optional; the reference default remains dark. */ }
  const root = document.documentElement;
  root.dataset.nattonTheme = theme;
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
})();
