(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  const intro = document.querySelector(".intro");
  const sticky = document.getElementById("sticky");
  const reveal = document.getElementById("reveal");
  const dot = document.querySelector(".cursor-dot");
  const glow = document.querySelector(".cursor-glow");

  const mouse = { x: innerWidth / 2, y: innerHeight / 2, seen: false };
  const glowPos = { x: mouse.x, y: mouse.y };
  const lens = { x: innerWidth * 0.62, y: innerHeight * 0.5, r: 0 };
  let progress = 0;

  addEventListener("pointermove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.seen = true;
  }, { passive: true });

  document.addEventListener("pointerover", (e) => {
    dot.classList.toggle("is-hover", !!e.target.closest("[data-cursor='hover']"));
  });

  function onScroll() {
    const rect = intro.getBoundingClientRect();
    progress = clamp(-rect.top / (rect.height - innerHeight));

    // thin bar first (ref #2), then it opens up to the full screen (ref #3 → #4)
    const b = clamp(progress / 0.62);
    const height = b < 0.18 ? (b / 0.18) * 0.035 : 0.035 + ((b - 0.18) / 0.82) * 0.965;
    sticky.style.setProperty("--inset", `${(1 - height) * 50}%`);
    sticky.style.setProperty("--inner", clamp((progress - 0.58) / 0.3).toFixed(3));
    sticky.style.setProperty("--p", progress.toFixed(3));
    document.body.classList.toggle("is-dark", progress > 0.45);
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add("is-in");
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal-up").forEach((el) => io.observe(el));

  if (reduce) {
    reveal.style.setProperty("--r", "0px");
    return;
  }

  const baseR = () => Math.max(120, Math.min(innerWidth, innerHeight) * 0.2);

  function tick(t) {
    if (!coarse) {
      dot.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
      glowPos.x += (mouse.x - glowPos.x) * 0.12;
      glowPos.y += (mouse.y - glowPos.y) * 0.12;
      glow.style.transform = `translate3d(${glowPos.x}px, ${glowPos.y}px, 0)`;
    }

    // lens target: the cursor, or a slow drift on touch screens / before the mouse moves
    let tx, ty;
    if (coarse || !mouse.seen) {
      const s = t / 1000;
      tx = innerWidth * (0.5 + 0.28 * Math.sin(s * 0.6));
      ty = innerHeight * (0.5 + 0.16 * Math.sin(s * 0.9 + 1));
    } else {
      tx = mouse.x;
      ty = mouse.y;
    }
    const heroVisible = progress < 0.1;
    const tr = heroVisible ? baseR() * (1 - progress * 6) : 0;
    lens.x += (tx - lens.x) * 0.16;
    lens.y += (ty - lens.y) * 0.16;
    lens.r += (tr - lens.r) * 0.1;
    reveal.style.setProperty("--x", `${lens.x}px`);
    reveal.style.setProperty("--y", `${lens.y}px`);
    reveal.style.setProperty("--r", `${Math.max(0, lens.r).toFixed(1)}px`);

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
