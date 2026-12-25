// GSAP plugins from the npm package. Since GSAP 3.13 every plugin, including
// ScrollSmoother and SplitText, ships free in the public package.
export { ScrollTrigger } from "gsap/ScrollTrigger";
export { ScrollSmoother } from "gsap/ScrollSmoother";
export { ScrollToPlugin } from "gsap/ScrollToPlugin";
export { SplitText } from "gsap/SplitText";

// Chroma (not GSAP). Only the legacy Footer1 uses it.
export { default as chroma } from "../../public/assets/gsap-plugins/chroma.min.js";
