// Draws the red line. It is measured from the page, so it fits any screen size.
(() => {
  const $ = (s) => document.querySelector(s), NS = "http://www.w3.org/2000/svg";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "line"); svg.setAttribute("aria-hidden", "true");
  const make = (tag, cls) => { const e = document.createElementNS(NS, tag); if (cls) e.setAttribute("class", cls); svg.append(e); return e; };
  const gap = make("path", "gap");
  const lines = [make("path"), make("path"), make("path")].map((el) => ({ el, len: 0, keys: [] }));
  const nodes = [...document.querySelectorAll(".step")].map((step) => ({ step, el: make("circle"), y: 0 }));
  document.body.append(svg);

  const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left + scrollX, r: r.right + scrollX, t: r.top + scrollY, b: r.bottom + scrollY, h: r.height }; };

  // Straight runs with rounded corners. keys link "how far down the page" to "how much is drawn".
  function build(line, pts) {
    let d = `M${pts[0].x} ${pts[0].y}`;
    const keys = []; let at = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], n = pts[i + 1];
      const L = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      if (n) {
        const M = Math.abs(n.x - b.x) + Math.abs(n.y - b.y), r = Math.min(26, L / 2, M / 2);
        const ux = Math.sign(b.x - a.x), uy = Math.sign(b.y - a.y), vx = Math.sign(n.x - b.x), vy = Math.sign(n.y - b.y);
        d += `L${b.x - ux * r} ${b.y - uy * r}Q${b.x} ${b.y} ${b.x + vx * r} ${b.y + vy * r}`;
      } else d += `L${b.x} ${b.y}`;
      const s = 70; // a sideways run is drawn over this much scrolling
      if (a.y === b.y) { const q = i === 1 ? 24 : s; keys.push([a.y - q, at], [a.y + q, at + L]); }
      else { keys.push([a.y + (i > 1 ? s : 0), at], [b.y - (n ? s : 0), at + L]); }
      at += L;
    }
    line.el.setAttribute("d", d);
    line.len = line.el.getTotalLength();
    line.keys = keys.map(([y, l]) => [y, (l / at) * line.len]);
    line.el.style.strokeDasharray = `${line.len} ${line.len + 40}`;
  }
  function lengthAt(line, y) {
    const k = line.keys;
    if (y <= k[0][0]) return 0;
    for (let i = 1; i < k.length; i++) if (y < k[i][0]) {
      const [y0, l0] = k[i - 1], [y1, l1] = k[i];
      return y1 === y0 ? l1 : l0 + (l1 - l0) * Math.max(0, (y - y0) / (y1 - y0));
    }
    return line.len;
  }

  let ends = 0;
  function measure() {
    const W = document.documentElement.clientWidth, body = document.body;
    svg.style.display = "none";
    const H = body.scrollHeight; svg.style.display = "";
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    const rail = W - railGap();
    const holder = $("#shot"), was = holder.style.transform;
    holder.style.transform = "none"; const shot = box(holder); holder.style.transform = was;
    // Where the fingertip lands after the photo is cropped to fit.
    const scale = Math.max((shot.r - shot.l) / 1600, shot.h / 1071);
    const fy = shot.t + (shot.h - 1071 * scale) / 2 + 649 * scale;
    nodes.finger = fy - shot.t;
    const first = box(nodes[0].step), nx = first.l + 10;
    nodes.forEach((n) => { n.y = box(n.step).t + 15; n.el.setAttribute("cx", nx); n.el.setAttribute("cy", n.y); n.el.setAttribute("r", 7); });
    const last = nodes[nodes.length - 1], mid = (e) => (e.t + e.b) / 2, t1 = mid(box($("#turn1"))), t2 = mid(box($("#turn2")));
    const us = box($("#us")), mail = box($("#mail")), my = (mail.t + mail.b) / 2;
    build(lines[0], [{ x: shot.r - 2, y: fy }, { x: rail, y: fy }, { x: rail, y: t1 }, { x: nx, y: t1 }, { x: nx, y: last.y - 9 }]);
    const paper = box($(".p4")), stacked = paper.l < first.r;
    const again = Math.min(stacked ? paper.b : last.y + 190, t2 - 60);
    build(lines[1], [{ x: nx, y: again }, { x: nx, y: t2 }, { x: rail, y: t2 }, { x: rail, y: my }, { x: mail.r + 14, y: my }]);
    build(lines[2], [{ x: rail, y: (us.t + us.b) / 2 }, { x: us.r + 5, y: (us.t + us.b) / 2 }]);
    gap.setAttribute("d", `M${nx} ${last.y + 18}L${nx} ${again - 10}`);
    ends = again;
  }
  function railGap() {
    const probe = document.createElement("i");
    probe.style.cssText = "position:absolute;visibility:hidden;width:var(--rail)";
    document.body.append(probe); const w = probe.offsetWidth; probe.remove(); return Math.round(w);
  }

  const tip = { y: -1 };
  function draw() {
    for (const l of lines) l.el.style.strokeDashoffset = l.len - lengthAt(l, tip.y);
    for (const l of lines) l.el.style.visibility = lengthAt(l, tip.y) > 0 ? "" : "hidden";
    for (const n of nodes) n.el.classList.toggle("on", tip.y >= n.y - 4);
    gap.classList.toggle("on", tip.y >= ends - 60);
  }
  const goal = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    // Near the bottom the tip runs ahead, so the line always reaches the email.
    const late = Math.max(0, (scrollY - max + innerHeight * 0.4) / (innerHeight * 0.4));
    // The first stretch, past the ask, is always drawn.
    return Math.max(lines[0].keys[1][0] + 90, scrollY + innerHeight * (0.62 + 0.38 * late));
  };

  measure();
  if (still || !window.gsap) {
    tip.y = Infinity; draw();
    addEventListener("resize", () => { measure(); draw(); });
    document.fonts?.ready.then(() => { measure(); draw(); });
    new ResizeObserver(() => { measure(); draw(); }).observe(document.body);
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  // Opening: the photo settles, then the line leaves the fingertip.
  const from = lines[0].keys[0][0];
  tip.y = from; draw();
  let ready = scrollY > innerHeight * 0.3;
  const follow = gsap.quickTo(tip, "y", { duration: 0.45, ease: "power3.out", onUpdate: draw });
  const start = () => { ready = true; follow(goal()); };
  if (ready) start();
  else {
    // Light comes up on the photo, the line leaves the finger, and the words land as it passes them.
    const spot = "100% " + (nodes.finger / $("#shot").offsetHeight) * 100 + "%";
    gsap.from("#shot img", { scale: 1.1, transformOrigin: spot, duration: 1.7, ease: "power3.out", clearProps: "transform" });
    gsap.from("#shot", { opacity: 0.15, duration: 0.9, ease: "power1.out", clearProps: "opacity" });
    gsap.from(".ask", { clipPath: "inset(0 100% -10% 0)", delay: 0.6, duration: 0.8, ease: "power2.inOut", clearProps: "clipPath" });
    gsap.from(".offer > *", { opacity: 0, y: 14, delay: 1, stagger: 0.09, duration: 0.6, ease: "power2.out", clearProps: "opacity,transform" });
    gsap.to(tip, { y: () => goal(), delay: 0.45, duration: 1.15, ease: "power2.inOut", onUpdate: draw, onComplete: start, overwrite: false, id: "opening" });
  }
  addEventListener("scroll", () => {
    if (!ready) { gsap.getById("opening")?.kill(); start(); } else follow(goal());
  }, { passive: true });

  // The photo pushes in around his fingertip as you leave, so the line stays attached.
  gsap.fromTo("#shot", { scale: 1 }, { scale: 1.14, ease: "none", transformOrigin: () => "100% " + nodes.finger + "px", scrollTrigger: { trigger: ".open", start: "top top", end: "bottom top", scrub: true, invalidateOnRefresh: true } });

  // Team photo opens up as it arrives.
  gsap.fromTo(".team .frame img", { scale: 1.12 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".team .frame", start: "top bottom", end: "center center", scrub: true } });

  // 348 teams become 58.
  const out = gsap.utils.shuffle([...document.querySelectorAll("#dots circle:not(.in)")]), kept = document.querySelectorAll("#dots .in");
  const small = matchMedia("(max-width: 46rem)").matches;
  gsap.timeline({ scrollTrigger: { trigger: "#dots", start: small ? "top 82%" : "top 70%", end: small ? "top 42%" : "bottom 75%", scrub: 0.4 } })
    .fromTo(out, { fill: "oklch(0.86 0.006 27)" }, { fill: "oklch(0.36 0.014 27)", duration: 0.15, stagger: { amount: 0.8 }, ease: "none" }, 0)
    .fromTo(out, { attr: { r: 3 } }, { attr: { r: 1.6 }, duration: 0.15, stagger: { amount: 0.8 }, ease: "none" }, 0)
    .fromTo(kept, { fill: "oklch(0.86 0.006 27)" }, { fill: "oklch(0.63 0.21 27)", duration: 0.2, ease: "none" }, 0.75)
    .fromTo("#us", { attr: { "stroke-width": 0 } }, { attr: { "stroke-width": 1.1 }, duration: 0.1 }, 0.9);

  let wait;
  const redo = () => { clearTimeout(wait); wait = setTimeout(() => { measure(); ScrollTrigger.refresh(); if (ready) { tip.y = goal(); follow(goal()); } draw(); }, 80); };
  new ResizeObserver(redo).observe(document.body);
  document.fonts?.ready.then(redo);
})();
