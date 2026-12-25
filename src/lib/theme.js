/**
 * Theme helpers shared by the pre-paint script, the ThemeProvider and the tests.
 *
 * Light is the default. Dark is used only when the visitor has chosen it,
 * even if their operating system prefers dark.
 */
export const THEME_KEY = "ojt-theme";
export const THEMES = ["light", "dark"];
export const DEFAULT_THEME = "light";

/** Returns a valid theme for a value read from storage. */
export function resolveInitialTheme(stored) {
  return THEMES.includes(stored) ? stored : DEFAULT_THEME;
}

/**
 * Inline script that runs before the page paints. It applies the saved theme
 * so a returning dark-mode visitor never sees a flash of the light theme.
 * `body.dark` is kept for the template styles that still key off that class.
 */
export const themeInitScript = `(function () {
  var theme = "${DEFAULT_THEME}";
  try {
    var stored = window.localStorage.getItem("${THEME_KEY}");
    if (${JSON.stringify(THEMES)}.indexOf(stored) !== -1) theme = stored;
  } catch (error) {}
  var root = document.documentElement;
  // Lets CSS hide scroll-reveal content only when JavaScript can reveal it again.
  if (root.classList) root.classList.add("ojt-js");
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
  if (document.body) document.body.classList.toggle("dark", theme === "dark");
})();`;
