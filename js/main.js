/* =========================================================
   PYCS — interaction & animation engine
   Vanilla JS. No external dependencies.
   ========================================================= */
(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

  /* ---------- Year ---------- */
  $$(".year").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Mobile navigation ---------- */
  const toggle = $("#menu-toggle");
  const nav = $("#primary-nav");
  const header = $("#site-header");

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    $$(".nav-item.has-drop > .nav-link", nav).forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (window.matchMedia("(max-width: 860px)").matches) {
          e.preventDefault();
          const item = btn.closest(".nav-item");
          const wasOpen = item.classList.contains("open");
          $$(".nav-item.has-drop", nav).forEach((i) => {
            i.classList.remove("open");
            $(".nav-link", i).setAttribute("aria-expanded", "false");
          });
          if (!wasOpen) {
            item.classList.add("open");
            btn.setAttribute("aria-expanded", "true");
          }
        }
      });
    });

    document.addEventListener("click", (e) => {
      if (!nav.contains(e.target) && !toggle.contains(e.target)) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        $$(".nav-item.has-drop", nav).forEach((i) => i.classList.remove("open"));
      }
    });

    $$("a", nav).forEach((link) => {
      link.addEventListener("click", () => {
        if (window.matchMedia("(max-width: 860px)").matches) {
          nav.classList.remove("open");
          toggle.setAttribute("aria-expanded", "false");
        }
      });
    });
  }

  /* ---------- Header state, scroll progress, back to top ---------- */
  const progress = $("#scroll-progress");
  const toTop = $("#to-top");
  let ticking = false;

  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
    if (header) header.classList.toggle("scrolled", y > 24);
    if (toTop) toTop.classList.toggle("show", y > 600);
    ticking = false;
  }
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        window.requestAnimationFrame(onScroll);
        ticking = true;
      }
    },
    { passive: true }
  );
  onScroll();

  if (toTop) toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }));

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -50px 0px" }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("visible"));
  }

  /* ---------- Animated counters ---------- */
  const counters = $$(".count");
  if (counters.length) {
    const runCount = (el) => {
      const target = parseInt(el.dataset.target, 10) || 0;
      if (reduced) { el.textContent = target; return; }
      const from = Math.max(0, target - 9);
      const dur = 1700;
      const start = performance.now();
      el.classList.add("counting");
      const step = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(from + (target - from) * eased);
        if (p < 1) requestAnimationFrame(step);
        else el.classList.remove("counting");
      };
      requestAnimationFrame(step);
    };
    if ("IntersectionObserver" in window) {
      const cio = new IntersectionObserver(
        (entries) => entries.forEach((e) => {
          if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); }
        }),
        { threshold: 0.6 }
      );
      counters.forEach((c) => cio.observe(c));
    } else {
      counters.forEach(runCount);
    }
  }

  /* ---------- Living canvas network (hero) ---------- */
  const canvas = $("#hero-canvas");
  if (canvas && !reduced) {
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, dots = [], raf = null, visible = true;

    function resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(80, Math.max(28, Math.floor((w * h) / 16000)));
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22,
        r: Math.random() * 1.6 + 0.8,
      }));
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        d.x += d.vx; d.y += d.vy;
        if (d.x < 0 || d.x > w) d.vx *= -1;
        if (d.y < 0 || d.y > h) d.vy *= -1;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(14,124,134,0.5)";
        ctx.fill();
      }
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const dx = dots[i].x - dots[j].x, dy = dots[i].y - dots[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(dots[i].x, dots[i].y);
            ctx.lineTo(dots[j].x, dots[j].y);
            ctx.strokeStyle = "rgba(14,124,134," + (0.2 * (1 - dist / 150)).toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      if (visible) raf = requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);
    frame();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          visible = e.isIntersecting;
          if (visible && !raf) frame();
          if (!visible && raf) { cancelAnimationFrame(raf); raf = null; }
        });
      }, { threshold: 0.01 }).observe(canvas);
    }
  }

  /* ---------- Living mesh behind People / Process / Technology ---------- */
  const mesh = $("#pillars-canvas");
  if (mesh && !reduced) {
    const mctx = mesh.getContext("2d");
    let mw = 0, mh = 0, motes = [], mraf = null, mvisible = true;

    function resizeMesh() {
      const r = mesh.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      mw = r.width; mh = r.height;
      mesh.width = mw * dpr; mesh.height = mh * dpr;
      mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      motes = Array.from({ length: Math.min(34, Math.max(14, Math.floor((mw * mh) / 26000))) }, () => ({
        x: Math.random() * mw, y: Math.random() * mh,
        v: 0.12 + Math.random() * 0.22, r: 1 + Math.random() * 1.6,
        p: Math.random() * Math.PI * 2,
      }));
    }

    function drawMesh() {
      mctx.clearRect(0, 0, mw, mh);
      const t = performance.now() / 1000;

      for (let lane = 0; lane < 3; lane++) {
        const baseY = mh * (0.3 + lane * 0.2);
        mctx.beginPath();
        for (let x = 0; x <= mw; x += 8) {
          const y = baseY + Math.sin(x / 110 + t * 0.7 + lane * 1.4) * 13 + Math.sin(x / 55 - t * 0.5 + lane) * 5;
          if (x === 0) mctx.moveTo(x, y); else mctx.lineTo(x, y);
        }
        const grad = mctx.createLinearGradient(0, 0, mw, 0);
        grad.addColorStop(0, "rgba(14,124,134,0)");
        grad.addColorStop(0.3, lane === 1 ? "rgba(224,160,60,0.3)" : "rgba(14,124,134,0.28)");
        grad.addColorStop(0.7, "rgba(14,124,134,0.24)");
        grad.addColorStop(1, "rgba(14,124,134,0)");
        mctx.strokeStyle = grad;
        mctx.lineWidth = lane === 1 ? 2 : 1.4;
        mctx.stroke();

        const px = ((t * 62 + (lane * mw) / 3) % (mw + 200)) - 100;
        const py = baseY + Math.sin(px / 110 + t * 0.7 + lane * 1.4) * 13;
        const glow = mctx.createRadialGradient(px, py, 0, px, py, 28);
        glow.addColorStop(0, lane === 1 ? "rgba(224,160,60,0.4)" : "rgba(14,124,134,0.4)");
        glow.addColorStop(1, "rgba(14,124,134,0)");
        mctx.fillStyle = glow;
        mctx.beginPath(); mctx.arc(px, py, 28, 0, Math.PI * 2); mctx.fill();
      }

      motes.forEach((n) => {
        n.y -= n.v;
        if (n.y < -10) { n.y = mh + 10; n.x = Math.random() * mw; }
        const a = 0.18 + 0.14 * (1 + Math.sin(t + n.p));
        mctx.beginPath(); mctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        mctx.fillStyle = "rgba(14,124,134," + a.toFixed(3) + ")"; mctx.fill();
      });

      if (mvisible) mraf = requestAnimationFrame(drawMesh);
    }

    resizeMesh();
    window.addEventListener("resize", resizeMesh);
    drawMesh();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          mvisible = e.isIntersecting;
          if (mvisible && !mraf) drawMesh();
          if (!mvisible && mraf) { cancelAnimationFrame(mraf); mraf = null; }
        });
      }, { threshold: 0.01 }).observe(mesh);
    }
  }

  /* ---------- Magnetic buttons ---------- */
  if (!reduced && window.matchMedia("(hover: hover)").matches) {
    $$(".magnetic").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22;
        const y = (e.clientY - r.top - r.height / 2) * 0.28;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener("mouseleave", () => { btn.style.transform = ""; });
    });
  }

  /* ---------- 3D tilt ---------- */
  if (!reduced && window.matchMedia("(hover: hover)").matches) {
    $$(".tilt").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -8;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 8;
        el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      });
      el.addEventListener("mouseleave", () => { el.style.transform = ""; });
    });
  }

  /* ---------- Company film: play only when visible ---------- */
  const video = $("#company-video");
  const film = video ? video.closest(".film-frame") : null;
  if (video && film) {
    const playBtn = $("#film-toggle");
    const soundBtn = $("#film-sound");
    const bar = $("#film-progress-bar");
    let userPaused = false;

    const play = () => {
      if (userPaused) return;
      const p = video.play();
      if (p && p.catch) p.catch(() => {});
    };
    const pause = () => video.pause();

    video.addEventListener("play", () => {
      film.classList.add("playing");
      film.classList.remove("is-paused");
      if (playBtn) playBtn.setAttribute("aria-label", "Pause video");
    });
    video.addEventListener("pause", () => {
      film.classList.remove("playing");
      if (playBtn) playBtn.setAttribute("aria-label", "Play video");
    });
    video.addEventListener("timeupdate", () => {
      if (bar && video.duration) bar.style.width = (video.currentTime / video.duration) * 100 + "%";
    });
    video.addEventListener("error", () => {
      film.classList.add("video-error");
      const cap = $(".film-caption span", film);
      if (cap) cap.textContent = "Company film — press play to watch";
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((e) => (e.intersectionRatio >= 0.35 ? play() : pause()));
      }, { threshold: [0, 0.35, 0.6] }).observe(film);
    } else {
      video.autoplay = true;
    }

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        if (video.paused) { userPaused = false; film.classList.remove("is-paused"); play(); }
        else { userPaused = true; film.classList.add("is-paused"); pause(); }
      });
      // Clicking anywhere on the film toggles playback
      video.addEventListener("click", () => playBtn.click());
    }
    if (soundBtn) {
      soundBtn.addEventListener("click", () => {
        video.muted = !video.muted;
        const on = !video.muted;
        soundBtn.classList.toggle("is-on", on);
        soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
        soundBtn.setAttribute("aria-label", on ? "Mute video" : "Turn sound on");
        soundBtn.setAttribute("title", on ? "Mute video" : "Turn sound on");
        if (!userPaused && video.paused) play();
      });
    }
  }

  /* ---------- Service accordion with live visual ---------- */
  const accordionItems = $$(".accordion-item");
  const serviceVisual = $("#service-visual");
  if (accordionItems.length) {
    accordionItems.forEach((item) => {
      const trigger = $(".accordion-trigger", item);
      if (!trigger) return;
      trigger.addEventListener("click", () => {
        const wasOpen = item.classList.contains("open");
        accordionItems.forEach((other) => other.classList.remove("open"));
        if (!wasOpen) item.classList.add("open");
        const visual = item.dataset.visual;
        if (serviceVisual && visual) {
          serviceVisual.style.opacity = "0";
          window.setTimeout(() => {
            serviceVisual.src = visual;
            serviceVisual.alt = item.dataset.alt || "";
            serviceVisual.style.opacity = "1";
          }, 180);
        }
      });
    });
  }

  /* ---------- Service pills: open matching accordion ---------- */
  const pills = $$(".service-pill");
  if (pills.length && accordionItems.length) {
    const syncVisual = (item) => {
      if (!serviceVisual || !item.dataset.visual) return;
      serviceVisual.style.opacity = "0";
      window.setTimeout(() => {
        serviceVisual.src = item.dataset.visual;
        serviceVisual.alt = item.dataset.alt || "";
        serviceVisual.style.opacity = "1";
      }, 180);
    };
    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        pills.forEach((p) => p.classList.remove("is-active"));
        pill.classList.add("is-active");
        const target = document.getElementById(pill.dataset.target);
        if (!target) return;
        const item = target.closest(".accordion-item") || target;
        accordionItems.forEach((o) => o.classList.remove("open"));
        item.classList.add("open");
        syncVisual(item);
        item.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      });
    });
    accordionItems.forEach((item) => {
      const trigger = $(".accordion-trigger", item);
      if (!trigger) return;
      trigger.addEventListener("click", () => {
        pills.forEach((p) => p.classList.toggle("is-active", p.dataset.target === item.id));
      });
    });
  }

  /* ---------- Contact form (client-side validation + email handoff) ---------- */
  const form = $("#contact-form");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const status = $(".form-status", form);
      let ok = true;
      $$("[required]", form).forEach((field) => {
        const wrap = field.closest(".field");
        const valid = field.checkValidity() && field.value.trim() !== "";
        if (wrap) wrap.classList.toggle("error", !valid);
        if (!valid) ok = false;
      });
      if (!ok) {
        if (status) { status.className = "form-status error"; status.textContent = "Please fill in all required fields correctly."; }
        return;
      }
      const data = new FormData(form);
      const subject = "Website enquiry — " + (data.get("name") || "PYCS");
      const body =
        "Name: " + data.get("name") + "\n" +
        "Email: " + data.get("email") + "\n" +
        "Company: " + (data.get("company") || "-") + "\n" +
        "Interest: " + (data.get("interest") || "-") + "\n\n" +
        (data.get("message") || "");
      if (status) {
        status.className = "form-status success";
        status.textContent = "Thank you! Opening your email app to send this enquiry…";
      }
      window.location.href =
        "mailto:info@pushpyash.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    });
    $$("input, select, textarea", form).forEach((f) =>
      f.addEventListener("input", () => {
        const w = f.closest(".field");
        if (w) w.classList.remove("error");
      })
    );
  }
})();
