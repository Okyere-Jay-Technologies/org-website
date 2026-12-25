/** Locks page scrolling while a modal surface (mobile menu) is open. */
let locks = 0;

export function lockScroll() {
  locks += 1;
  if (locks > 1) return;
  const width = window.innerWidth - document.documentElement.clientWidth;
  document.documentElement.classList.add("ojt-scroll-locked");
  if (width > 0) document.body.style.paddingRight = `${width}px`;
  window.dispatchEvent(new CustomEvent("ojt:scroll-lock", { detail: true }));
}

export function unlockScroll() {
  if (locks === 0) return;
  locks -= 1;
  if (locks > 0) return;
  document.documentElement.classList.remove("ojt-scroll-locked");
  document.body.style.paddingRight = "";
  window.dispatchEvent(new CustomEvent("ojt:scroll-lock", { detail: false }));
}
