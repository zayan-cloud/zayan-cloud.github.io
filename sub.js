// Small scroll touches for the Tracer and robotics pages. Without this file the pages are complete and still.
if (window.gsap && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  gsap.registerPlugin(ScrollTrigger);
  document.querySelectorAll(".trail li").forEach((li) => {
    gsap.fromTo(li, { "--d": 0 }, { "--d": 1, ease: "none", scrollTrigger: { trigger: li, start: "top 68%", end: "bottom 62%", scrub: 0.3 } });
  });
  // Opening a step changes the heights, so measure again.
  document.querySelectorAll(".trail details").forEach((d) => d.addEventListener("toggle", () => ScrollTrigger.refresh()));
  if (document.querySelector(".on-team .open")) {
    gsap.from(".on-team .open h1", { opacity: 0, y: 24, delay: 0.25, duration: 0.9, ease: "power3.out", clearProps: "opacity,transform" });
    gsap.fromTo(".on-team .open img", { scale: 1 }, { scale: 1.1, ease: "none", scrollTrigger: { trigger: ".open", start: "top top", end: "bottom top", scrub: true } });
  }
}
