const prefersReduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Pause-aware rAF helper: runs only when target is intersecting AND !document.hidden.
 */
function createVisibleLoop(target, drawFrame) {
  let inView = true;
  let rafId = 0;

  const stop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const step = (now) => {
    rafId = 0;
    if (!inView || document.hidden || prefersReduced()) return;
    drawFrame(now);
    if (inView && !document.hidden && !prefersReduced()) {
      rafId = requestAnimationFrame(step);
    }
  };

  const start = () => {
    if (prefersReduced()) {
      drawFrame(performance.now());
      return;
    }
    if (inView && !document.hidden && !rafId) {
      rafId = requestAnimationFrame(step);
    }
  };

  if ("IntersectionObserver" in window && target) {
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (!inView) stop();
        else start();
      },
      { threshold: 0.05 }
    );
    io.observe(target);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  start();
}

/**
 * Reveal below-the-fold [data-tm-reveal] elements cleanly with stagger.
 */
function initMotionReveals() {
  const nodes = Array.from(document.querySelectorAll("[data-tm-reveal]"));
  if (!nodes.length) return;

  if (prefersReduced() || !("IntersectionObserver" in window)) {
    nodes.forEach((el) => el.classList.add("is-revealed"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          io.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
  );

  nodes.forEach((el) => io.observe(el));
}

/**
 * Toggle .is-live on [data-trio-weave] dividers only while visible and active.
 */
function initWeaveDividers() {
  const dividers = Array.from(document.querySelectorAll("[data-trio-weave]"));
  if (!dividers.length || prefersReduced() || !("IntersectionObserver" in window)) {
    return;
  }

  const updateVisibility = (el, inView) => {
    el.classList.toggle("is-live", inView && !document.hidden);
  };

  const visibleSet = new Set();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visibleSet.add(entry.target);
        else visibleSet.delete(entry.target);
        updateVisibility(entry.target, entry.isIntersecting);
      });
    },
    { threshold: 0.05 }
  );

  dividers.forEach((d) => io.observe(d));
  document.addEventListener("visibilitychange", () => {
    dividers.forEach((d) => updateVisibility(d, visibleSet.has(d)));
  });
}

/**
 * /cap/ Hero: Monotonic QPC clock, 1 kHz HID pulse waveform canvas, and sequential chain seal pulse.
 */
function initCaptureStage() {
  const stage = document.querySelector("[data-cap-stage]");
  if (!stage) return;

  const qpcOut = stage.querySelector("[data-tm-qpc]");
  const canvas = stage.querySelector("[data-cap-hid-canvas]");
  const links = Array.from(stage.querySelectorAll("[data-cap-link]"));
  const baseUs = 5148020000;
  const t0 = performance.now();

  const toggleLive = () => {
    const rect = stage.getBoundingClientRect();
    const onScreen = rect.bottom > 0 && rect.top < (window.innerHeight || 900);
    stage.classList.toggle("is-live", onScreen && !document.hidden && !prefersReduced());
  };

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      stage.classList.toggle(
        "is-live",
        entry.isIntersecting && !document.hidden && !prefersReduced()
      );
    }).observe(stage);
  } else {
    toggleLive();
  }
  document.addEventListener("visibilitychange", toggleLive);

  const ctx = canvas ? canvas.getContext("2d") : null;
  let lastLinkIdx = -1;

  createVisibleLoop(stage, (now) => {
    const elapsedMs = now - t0;
    if (qpcOut && !prefersReduced()) {
      const us = baseUs + Math.round(elapsedMs * 1000);
      qpcOut.textContent = `${String(us).replace(/\B(?=(\d{3})+(?!\d))/g, ",")} us`;
    }

    if (links.length && !prefersReduced()) {
      const idx = Math.floor(elapsedMs / 1100) % links.length;
      if (idx !== lastLinkIdx) {
        lastLinkIdx = idx;
        links.forEach((el, i) => el.classList.toggle("is-pulsing", i === idx));
      }
    }

    if (ctx && canvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, canvas.clientWidth) * dpr;
      const h = Math.max(40, canvas.clientHeight) * dpr;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.clearRect(0, 0, w, h);

      const t = prefersReduced() ? 1.2 : elapsedMs / 1000;
      const cols = 42;
      const step = w / cols;
      for (let i = 0; i < cols; i++) {
        const phase = i * 0.42 - t * 4.5;
        const amp = 0.25 + 0.65 * Math.abs(Math.sin(phase) * Math.cos(phase * 0.5));
        const barH = Math.max(4 * dpr, amp * (h * 0.72));
        const x = i * step + step * 0.25;
        const y = (h - barH) * 0.5;
        ctx.fillStyle = i % 7 === 0 ? "#f0f4ff" : "#2ef2ff";
        ctx.globalAlpha = 0.35 + amp * 0.6;
        ctx.fillRect(x, y, Math.max(2 * dpr, step * 0.45), barH);
      }
      ctx.globalAlpha = 1;
    }
  });
}

/**
 * /watch/ Hero: Interactive timeline scrubber & blooming clip fan.
 */
function initWatchStage() {
  const stage = document.querySelector("[data-watch-stage]");
  if (!stage) return;

  const markers = Array.from(stage.querySelectorAll("[data-watch-marker]"));
  const playhead = stage.querySelector("[data-watch-playhead]");
  const rail = stage.querySelector("[data-watch-rail]");
  const timeOut = stage.querySelector("[data-watch-time]");

  const MOMENTS = [
    { label: "t = 04.0 s · SCRUBBED", ratio: 0.2 },
    { label: "t = 12.0 s · SCRUBBED", ratio: 0.5 },
    { label: "t = 28.0 s · SCRUBBED", ratio: 0.82 },
  ];

  let active = 1;
  let userPinned = false;

  const applyMoment = (idx) => {
    active = idx;
    const cfg = MOMENTS[idx] || MOMENTS[1];
    stage.dataset.moment = String(idx);
    markers.forEach((btn, i) => {
      btn.setAttribute("aria-pressed", i === idx ? "true" : "false");
    });
    if (timeOut) timeOut.textContent = cfg.label;
    if (playhead && rail) {
      const maxX = Math.max(40, rail.clientWidth - 16);
      const x = Math.round(maxX * cfg.ratio);
      playhead.style.transform = `translate3d(${x}px, 0, 0)`;
    }
  };

  markers.forEach((btn, i) => {
    btn.addEventListener("click", () => {
      userPinned = true;
      applyMoment(i);
    });
  });

  window.addEventListener("resize", () => applyMoment(active), { passive: true });
  applyMoment(1);

  if (!prefersReduced()) {
    let lastSwitch = performance.now();
    createVisibleLoop(stage, (now) => {
      if (userPinned) return;
      if (now - lastSwitch >= 3200) {
        lastSwitch = now;
        applyMoment((active + 1) % MOMENTS.length);
      }
    });
  }
}

/**
 * Optional GSAP ScrollTrigger subtle transform-only choreography on scroll sections.
 */
function initScrollChoreography() {
  if (prefersReduced() || !window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  const converge = document.querySelector("[data-cap-converge]");
  if (converge) {
    const strands = converge.querySelectorAll(".cap-strand-row");
    if (strands.length) {
      gsap.from(strands, {
        y: (i) => (i === 0 ? -10 : i === 2 ? 10 : 0),
        duration: 0.65,
        ease: "power2.out",
        stagger: 0.08,
        clearProps: "transform",
        scrollTrigger: { trigger: converge, start: "top 84%", once: true },
      });
    }
  }

  const tar = document.querySelector("[data-watch-tar]");
  if (tar) {
    const layers = tar.querySelectorAll(".tar-layer");
    if (layers.length) {
      gsap.from(layers, {
        y: 12,
        duration: 0.55,
        ease: "power2.out",
        stagger: 0.06,
        clearProps: "transform",
        scrollTrigger: { trigger: tar, start: "top 85%", once: true },
      });
    }
  }
}

export function initTrioMotion() {
  if (prefersReduced()) {
    document.documentElement.classList.add("rm");
  }
  initMotionReveals();
  initWeaveDividers();
  initCaptureStage();
  initWatchStage();
  initScrollChoreography();
}

initTrioMotion();
