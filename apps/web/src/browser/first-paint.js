// Copied into the head of every page, to run before anything is drawn.
(function () {
  var page = document.documentElement;
  try {
    // Without a choice, the stylesheet follows the system.
    var theme = localStorage.getItem('khidki.theme');
    if (theme === 'light' || theme === 'dark') page.dataset.theme = theme;
  } catch {
    // Storage is blocked, so there is no choice to follow.
  }
  // The window light follows the clock in India: slanted at either end of the day, steep at noon.
  var hour = (Date.now() / 3600000 + 5.5) % 24;
  var day = hour >= 6 && hour < 19;
  var fromNoon = Math.abs(hour - 12.5) / 6.5;
  page.style.setProperty('--slant', day ? Math.round(-14 - 16 * fromNoon) : -26);
  page.style.setProperty('--daylight', day ? 0.85 + 0.15 * fromNoon : 0.8);
})();
