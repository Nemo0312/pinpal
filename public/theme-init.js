// Refuse to show the app inside another site's frame (clickjacking). Hosts that can send
// headers also block this with frame-ancestors; GitHub Pages can't, so this covers it.
if (window.top !== window.self) {
  document.documentElement.style.display = 'none';
  try {
    window.top.location = window.self.location.href;
  } catch {
    // A cross-origin parent can block the redirect; the page stays hidden either way.
  }
}

// Applies the saved theme before the first paint, so dark mode doesn't flash white.
// The storage key (THEME_STORAGE_KEY in src/lib/theme.ts) comes from the script tag in index.html.
(function () {
  try {
    var key = document.currentScript.getAttribute('data-storage-key');
    var choice = localStorage.getItem(key) || 'system';
    var dark =
      choice === 'dark' ||
      (choice === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  } catch {
    // Storage blocked: the app still follows the device once it loads.
  }
})();
