// Applies the saved theme before the first paint, so dark mode doesn't flash white.
// Kept in sync with THEME_STORAGE_KEY in src/lib/theme.ts.
(function () {
  try {
    var choice = localStorage.getItem('rowspams-planner-theme') || 'system';
    var dark =
      choice === 'dark' ||
      (choice === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  } catch {
    // Storage blocked: the app still follows the device once it loads.
  }
})();
