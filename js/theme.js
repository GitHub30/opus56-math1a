// 画面の色を、最初に描く前に決める（ちらつき防止）
window.applyTheme = (theme) => {
  const dark = theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#181d20' : '#ffffff');
};
try {
  window.applyTheme((JSON.parse(localStorage.getItem('math1a-route')) || {}).theme);
} catch {
  window.applyTheme('auto');
}
