/* ==========================================================================
   CLIENT RUNTIME — Dot-Matrix Field, Kinetic Hero Canvas, Theme Persistence,
   Topic Filters, ⌘K Search, Code Copy & TOC Scroll-Spy (Zero Dependencies)
   ========================================================================== */

(() => {
  "use strict";

  const root = document.documentElement;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- 1. Theme Persistence & Toggle ---------- */
  function syncThemeUI() {
    const isLight = root.dataset.theme === "light";
    document.querySelectorAll("[data-theme-label]").forEach((el) => {
      el.textContent = isLight ? "Dark" : "Light";
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", isLight ? "#ebe9ed" : "#111215");
  }

  function toggleTheme() {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try {
      localStorage.setItem("site-theme", next);
    } catch {}
    syncThemeUI();
    paintGroundField();
    heroCanvases.forEach((cv) => drawHeroFrame(cv, performance.now()));
  }

  document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
    btn.addEventListener("click", toggleTheme);
  });

  /* ---------- 2. Ground Dot-Matrix & Windward Arc Field ---------- */
  const FIELD_PITCH = 8;
  const FIELD_CELL = 1.6;
  const BUCKETS = 24;

  function fieldCentre(width, height) {
    return {
      x: width * 0.86,
      y: Math.min(height * 0.36, 360),
      radius: Math.min(width * 0.2, 320),
    };
  }

  function fieldDot(x, y, width, height) {
    if (width < 768) return { alpha: 0.24, size: FIELD_CELL };
    const c = fieldCentre(width, height);
    const dx = x - c.x;
    const dy = y - c.y;
    if (dx > 6) return { alpha: 0.24, size: FIELD_CELL };
    const r = Math.hypot(dx, dy);
    const R = c.radius;
    const on = (ring, w) => Math.abs(r - R * ring) < FIELD_PITCH * w;
    if (on(1, 0.6)) return { alpha: 0.6, size: 1.4 };
    if (on(1.5, 1.1)) return { alpha: 0.9, size: 2.6 };
    if (on(2.05, 1.1)) {
      const step = Math.floor((Math.atan2(dy, dx) * R * 2.05) / FIELD_PITCH);
      return ((step % 4) + 4) % 4 === 3
        ? { alpha: 0.24, size: FIELD_CELL }
        : { alpha: 0.8, size: 2.6 };
    }
    if (r < FIELD_PITCH * 1.6) return { alpha: 1, size: 3.2 };
    if (Math.abs(dy) < 6 && r < R * 0.85 && Math.floor(r / FIELD_PITCH) % 2 === 0) {
      return { alpha: 0.55, size: 1.6 };
    }
    return { alpha: 0.24, size: FIELD_CELL };
  }

  let fieldTimer = null;
  function paintGroundField() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    const isLight = root.dataset.theme === "light";
    const ink = isLight ? "#131316" : "#f1f0ec";
    const peak = isLight ? 0.24 : 0.22;

    const buckets = Array.from({ length: BUCKETS + 1 }, () => []);
    for (let y = FIELD_PITCH / 2; y < h; y += FIELD_PITCH) {
      for (let x = FIELD_PITCH / 2; x < w; x += FIELD_PITCH) {
        const dot = fieldDot(x, y, w, h);
        buckets[Math.round(Math.min(1, dot.alpha) * BUCKETS)].push(
          x - dot.size / 2,
          y - dot.size / 2,
          dot.size
        );
      }
    }

    ctx.fillStyle = ink;
    buckets.forEach((cells, level) => {
      if (level === 0 || cells.length === 0) return;
      ctx.globalAlpha = (level / BUCKETS) * peak;
      ctx.beginPath();
      for (let i = 0; i < cells.length; i += 3) {
        ctx.rect(cells[i], cells[i + 1], cells[i + 2], cells[i + 2]);
      }
      ctx.fill();
    });

    root.style.setProperty("--bg-field", `url(${canvas.toDataURL("image/png")})`);
    root.style.setProperty("--bg-field-size", `${w}px ${h}px`);
  }

  /* ---------- 3. Kinetic Hero Canvas (Concentric Arcs + 5-Lane Signal Bus) ---------- */
  const heroCanvases = new Set();
  let pointerX = 0.5;
  let pointerY = 0.5;

  window.addEventListener(
    "pointermove",
    (e) => {
      pointerX = e.clientX / Math.max(1, window.innerWidth);
      pointerY = e.clientY / Math.max(1, window.innerHeight);
    },
    { passive: true }
  );

  function getHeroPalette() {
    const isLight = root.dataset.theme === "light";
    return isLight
      ? {
          ink: "#131316",
          lime: "#6e9400",
          sky: "#2563eb",
          moss: "#4d7c0f",
          amber: "#b45309",
          plum: "#a21caf",
          dotAlpha: 0.08,
          ringAlpha: 0.16,
          railAlpha: 0.32,
        }
      : {
          ink: "#f1f0ec",
          lime: "#cdf044",
          sky: "#9dc4ff",
          moss: "#c0e676",
          amber: "#ffd975",
          plum: "#ffa8e9",
          dotAlpha: 0.06,
          ringAlpha: 0.22,
          railAlpha: 0.42,
        };
  }

  function drawHeroFrame(cv, now) {
    const rect = cv.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (cv.width !== targetW || cv.height !== targetH) {
      cv.width = targetW;
      cv.height = targetH;
    }

    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const W = rect.width;
    const H = rect.height;
    const t = reducedMotion.matches ? 4.2 : now * 0.001;
    const pal = getHeroPalette();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const ox = (pointerX - 0.5) * 18;
    const oy = (pointerY - 0.5) * 12;
    const cx = W * 0.8 + ox;
    const cy = H * 0.48 + oy;

    const pitch = 14;
    const r1 = Math.min(W, H) * 0.36;
    const r2 = Math.min(W, H) * 0.58;
    const r3 = Math.min(W, H) * 0.82;

    for (let y = 7; y < H; y += pitch) {
      for (let x = 7; x < W; x += pitch) {
        const dist = Math.hypot(x - cx, y - cy);
        const onRing =
          Math.abs(dist - r1) < 5 || Math.abs(dist - r2) < 6 || Math.abs(dist - r3) < 6;
        if (!onRing && (x + y) % 28 !== 0) continue;
        ctx.fillStyle = onRing ? pal.lime : pal.ink;
        ctx.globalAlpha = onRing ? pal.ringAlpha : pal.dotAlpha;
        const s = onRing ? 2.2 : 1.4;
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
      }
    }

    ctx.save();
    ctx.translate(cx, cy);

    ctx.strokeStyle = pal.lime;
    ctx.globalAlpha = pal.ringAlpha * 1.4;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r2, Math.PI * 0.62 + Math.sin(t * 0.25) * 0.08, Math.PI * 1.44 + Math.sin(t * 0.25) * 0.08);
    ctx.stroke();

    ctx.strokeStyle = pal.sky;
    ctx.globalAlpha = pal.ringAlpha * 1.3;
    ctx.setLineDash([]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r1, Math.PI * 0.68 - t * 0.06, Math.PI * 1.38 - t * 0.06);
    ctx.stroke();

    ctx.fillStyle = pal.lime;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-4, -4, 8, 8);
    ctx.strokeStyle = pal.lime;
    ctx.globalAlpha = 0.28;
    ctx.strokeRect(-14, -14, 28, 28);

    const pingA = -t * 0.45;
    ctx.fillStyle = pal.sky;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(Math.cos(pingA) * r1 - 3, Math.sin(pingA) * r1 - 3, 6, 6);
    ctx.restore();

    const lanes = [pal.sky, pal.lime, pal.moss, pal.amber, pal.plum];
    const baseY = H - 34;
    lanes.forEach((col, i) => {
      const y = baseY + i * 7;
      ctx.strokeStyle = col;
      ctx.globalAlpha = pal.railAlpha * (i === 1 ? 0.95 : 0.55);
      ctx.lineWidth = i === 1 ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();

      const count = 2;
      const speed = 0.075 + i * 0.016;
      for (let p = 0; p < count; p++) {
        const u = (t * speed + i * 0.23 + p / count) % 1;
        const px = u * (W + 120) - 60;
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.92;
        ctx.fillRect(px, y - 2, i === 1 ? 34 : 22, 4);
      }
    });

    ctx.globalAlpha = 1;
  }

  function tick(now) {
    heroCanvases.forEach((cv) => drawHeroFrame(cv, now));
    if (!reducedMotion.matches && heroCanvases.size > 0) {
      requestAnimationFrame(tick);
    }
  }

  /* ---------- 4. Index Topic Filter ---------- */
  function initTopicFilters() {
    const buttons = [...document.querySelectorAll("[data-topic-filter]")];
    const cards = [...document.querySelectorAll("[data-post-card]")];
    if (buttons.length === 0 || cards.length === 0) return;

    function applyFilter(topic) {
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.topicFilter === topic)));
      cards.forEach((c) => {
        c.hidden = topic !== "All" && c.dataset.postTopic !== topic;
      });
    }

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => applyFilter(btn.dataset.topicFilter));
    });
  }

  /* ---------- 5. Code Copy Buttons ---------- */
  function initCodeCopy() {
    document.querySelectorAll("[data-copy-code]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const block = btn.closest(".code-block");
        const code = block ? block.querySelector("pre code") : null;
        if (!code) return;
        try {
          await navigator.clipboard.writeText(code.textContent || "");
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1400);
        } catch {
          btn.textContent = "Failed";
        }
      });
    });
  }

  /* ---------- 6. TOC Scroll-Spy ---------- */
  function initTocSpy() {
    const links = [...document.querySelectorAll(".toc-link[href^='#']")];
    if (links.length === 0) return;
    const targets = links
      .map((a) => document.getElementById(a.getAttribute("href").slice(1)))
      .filter(Boolean);
    if (targets.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (!visible) return;
        const id = visible.target.id;
        links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${id}`));
      },
      { rootMargin: "-90px 0px -70% 0px", threshold: 0 }
    );
    targets.forEach((t) => obs.observe(t));
  }

  /* ---------- 7. Click-to-Enlarge Image Lightbox ---------- */
  function initImageLightbox() {
    const imgs = [...document.querySelectorAll(".prose-sheet img")];
    if (imgs.length === 0) return;

    const overlay = document.createElement("div");
    overlay.className = "img-lightbox";
    overlay.hidden = true;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Enlarged image preview");
    overlay.innerHTML = `
      <div class="img-lightbox-frame">
        <div class="img-lightbox-bar">
          <span class="img-lightbox-caption" data-lb-caption></span>
          <div class="img-lightbox-actions">
            <button type="button" class="img-lightbox-btn" data-lb-prev hidden aria-label="Previous image" title="Previous image (←)">←</button>
            <button type="button" class="img-lightbox-btn" data-lb-next hidden aria-label="Next image" title="Next image (→)">→</button>
            <button type="button" class="img-lightbox-btn" data-lb-zoom-out aria-label="Zoom out" title="Zoom out (-)">−</button>
            <button type="button" class="img-lightbox-btn img-lightbox-readout" data-lb-readout aria-label="Toggle zoom" title="Reset to fit (0)">100%</button>
            <button type="button" class="img-lightbox-btn" data-lb-zoom-in aria-label="Zoom in" title="Zoom in (+)">+</button>
            <button type="button" class="img-lightbox-btn" data-lb-zoom title="Toggle native 1:1 or fit (1)">1:1</button>
            <a class="img-lightbox-btn" data-lb-raw target="_blank" rel="noopener">Raw ↗</a>
            <button type="button" class="img-lightbox-btn" data-lb-close>Close</button>
          </div>
        </div>
        <div class="img-lightbox-stage" data-lb-stage>
          <img data-lb-img alt="" draggable="false" />
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const lbImg = overlay.querySelector("[data-lb-img]");
    const lbCap = overlay.querySelector("[data-lb-caption]");
    const lbStage = overlay.querySelector("[data-lb-stage]");
    const lbRaw = overlay.querySelector("[data-lb-raw]");
    const lbZoom = overlay.querySelector("[data-lb-zoom]");
    const lbZoomIn = overlay.querySelector("[data-lb-zoom-in]");
    const lbZoomOut = overlay.querySelector("[data-lb-zoom-out]");
    const lbReadout = overlay.querySelector("[data-lb-readout]");
    const lbClose = overlay.querySelector("[data-lb-close]");
    const lbPrev = overlay.querySelector("[data-lb-prev]");
    const lbNext = overlay.querySelector("[data-lb-next]");

    let currentIdx = 0;
    let triggerEl = null;
    let loadSeq = 0;

    let natW = 0;
    let natH = 0;
    let isVector = false;
    let stageW = 0;
    let stageH = 0;

    let fitScale = 1;
    let maxScale = 4;
    let scale = 1;
    let committedScale = 1;
    let panX = 0;
    let panY = 0;
    let isFitMode = true;

    const activePointers = new Map();
    let drag = null;
    let pinch = null;
    let gestureWasPinch = false;
    let scrimDown = false;
    let commitTimer = null;
    let animTimer = null;

    function clamp(val, min, max) {
      return Math.min(max, Math.max(min, val));
    }

    function getCaption(img) {
      const fig = img.closest("figure");
      const cap = fig ? fig.querySelector("figcaption") : null;
      return (cap && cap.textContent.trim()) || img.alt || "";
    }

    function measureStage() {
      stageW = lbStage.clientWidth;
      stageH = lbStage.clientHeight;
      return stageW > 1 && stageH > 1;
    }

    function computeFitScale() {
      if (natW <= 0 || natH <= 0 || stageW <= 1 || stageH <= 1) return 1;
      const pad = Math.min(stageW, stageH) >= 480 ? 20 : 10;
      const availW = Math.max(1, stageW - pad * 2);
      const availH = Math.max(1, stageH - pad * 2);
      const contain = Math.min(availW / natW, availH / natH);
      return isVector ? contain : Math.min(1, contain);
    }

    function computeMaxScale(fit) {
      return Math.max(2, fit * 6, fit);
    }

    function getSmartZoomScale() {
      const target = fitScale * 2.5;
      if (1 >= fitScale * 1.5 && 1 <= fitScale * 3.2) {
        return Math.min(maxScale, 1);
      }
      return Math.min(maxScale, target);
    }

    function getPanBounds(targetScale = scale) {
      const renderedW = natW * targetScale;
      const renderedH = natH * targetScale;
      const margin = Math.min(stageW, stageH) >= 480 ? 16 : 8;
      const maxX = renderedW > stageW ? (renderedW - stageW) / 2 + margin : 0;
      const maxY = renderedH > stageH ? (renderedH - stageH) / 2 + margin : 0;
      return { maxX, maxY };
    }

    function clampPan() {
      const { maxX, maxY } = getPanBounds();
      panX = clamp(panX, -maxX, maxX);
      panY = clamp(panY, -maxY, maxY);
    }

    function canPan() {
      const { maxX, maxY } = getPanBounds();
      return maxX > 0.5 || maxY > 0.5;
    }

    function cancelPendingCommit() {
      clearTimeout(commitTimer);
      clearTimeout(animTimer);
      commitTimer = null;
      animTimer = null;
    }

    function commitCrispSize() {
      cancelPendingCommit();
      if (natW <= 0 || natH <= 0) return;
      const maxCommitScale = Math.max(1, 4096 / Math.max(natW, natH));
      committedScale = Math.max(0.01, Math.min(scale, maxCommitScale));
      const boxW = natW * committedScale;
      const boxH = natH * committedScale;
      const rel = scale / committedScale;
      lbStage.classList.remove("is-animating");
      lbImg.style.width = `${boxW}px`;
      lbImg.style.height = `${boxH}px`;
      lbImg.style.transform = `translate3d(calc(-50% + ${panX}px), calc(-50% + ${panY}px), 0) scale(${rel})`;
    }

    function scheduleCommit(delay = 140) {
      clearTimeout(commitTimer);
      commitTimer = setTimeout(commitCrispSize, delay);
    }

    function applyTransform({ animate = false, commit = false } = {}) {
      if (natW <= 0 || natH <= 0) return;
      if (animate && !reducedMotion.matches) {
        cancelPendingCommit();
        lbStage.classList.add("is-animating");
        const rel = scale / committedScale;
        lbImg.style.transform = `translate3d(calc(-50% + ${panX}px), calc(-50% + ${panY}px), 0) scale(${rel})`;
        animTimer = setTimeout(commitCrispSize, 210);
        return;
      }

      lbStage.classList.remove("is-animating");
      if (commit) {
        commitCrispSize();
        return;
      }
      const rel = scale / committedScale;
      lbImg.style.transform = `translate3d(calc(-50% + ${panX}px), calc(-50% + ${panY}px), 0) scale(${rel})`;
    }

    function syncControls() {
      const zoomed = !isFitMode && scale > fitScale * 1.01;
      const pannable = zoomed && canPan();
      lbStage.classList.toggle("is-zoomed", zoomed);
      lbStage.classList.toggle("is-pannable", pannable);

      const pct = Math.max(1, Math.round(scale * 100));
      lbReadout.textContent = `${pct}%`;
      lbReadout.title = zoomed ? "Reset to fit (0)" : "Zoom in";

      lbZoomOut.disabled = !zoomed;
      lbZoomIn.disabled = scale >= maxScale * 0.995;

      if (zoomed) {
        lbZoom.textContent = "Fit";
        lbZoom.title = "Fit to view (0)";
      } else if (fitScale < 0.98) {
        lbZoom.textContent = "1:1";
        lbZoom.title = "Actual size 1:1 (1)";
      } else {
        lbZoom.textContent = "2×";
        lbZoom.title = "Zoom to 200% (1)";
      }
    }

    function resetToFit(animate = false) {
      if (!measureStage() || natW <= 0 || natH <= 0) return;
      fitScale = computeFitScale();
      maxScale = computeMaxScale(fitScale);
      isFitMode = true;
      scale = fitScale;
      panX = 0;
      panY = 0;
      applyTransform({ animate, commit: !animate });
      syncControls();
    }

    function zoomTo(nextScale, { clientX, clientY, animate = false, commit = false } = {}) {
      if (!measureStage() || natW <= 0 || natH <= 0) return;
      const clamped = clamp(nextScale, fitScale, maxScale);
      if (clamped <= fitScale * 1.01) {
        resetToFit(animate);
        return;
      }

      const prevScale = scale || fitScale;
      const ratio = clamped / prevScale;
      isFitMode = false;
      scale = clamped;

      if (clientX != null && clientY != null) {
        const rect = lbStage.getBoundingClientRect();
        const cx = clientX - (rect.left + rect.width / 2);
        const cy = clientY - (rect.top + rect.height / 2);
        panX = cx - (cx - panX) * ratio;
        panY = cy - (cy - panY) * ratio;
      } else {
        panX *= ratio;
        panY *= ratio;
      }

      clampPan();
      applyTransform({ animate, commit });
      if (!animate && !commit) scheduleCommit(140);
      syncControls();
    }

    function toggleNativeOrFit() {
      if (!isFitMode && scale > fitScale * 1.01) {
        resetToFit(true);
      } else if (fitScale < 0.98) {
        zoomTo(1, { animate: true });
      } else {
        zoomTo(Math.min(maxScale, 2), { animate: true });
      }
    }

    function initImageLayout(w, h) {
      if (w <= 0 || h <= 0) return;
      natW = w;
      natH = h;
      lbImg.style.visibility = "visible";
      if (!measureStage()) return;
      fitScale = computeFitScale();
      maxScale = computeMaxScale(fitScale);
      isFitMode = true;
      scale = fitScale;
      panX = 0;
      panY = 0;
      commitCrispSize();
      syncControls();
    }

    function handleStageResize() {
      if (overlay.hidden || natW <= 0 || natH <= 0) return;
      const nextW = lbStage.clientWidth;
      const nextH = lbStage.clientHeight;
      if (nextW < 2 || nextH < 2) return;
      if (nextW === stageW && nextH === stageH) return;

      stageW = nextW;
      stageH = nextH;
      fitScale = computeFitScale();
      maxScale = computeMaxScale(fitScale);

      if (isFitMode || scale <= fitScale * 1.01) {
        isFitMode = true;
        scale = fitScale;
        panX = 0;
        panY = 0;
      } else {
        scale = clamp(scale, fitScale, maxScale);
        clampPan();
      }

      commitCrispSize();
      syncControls();
    }

    function clearPointers() {
      activePointers.clear();
      drag = null;
      pinch = null;
      gestureWasPinch = false;
      lbStage.classList.remove("is-panning");
    }

    function show(idx) {
      clearPointers();
      cancelPendingCommit();
      currentIdx = (idx + imgs.length) % imgs.length;
      const seq = ++loadSeq;
      const target = imgs[currentIdx];
      const src = target.currentSrc || target.getAttribute("src") || "";
      const caption = getCaption(target);

      isVector = /\.svg(?:[?#]|$)/i.test(src);
      natW = 0;
      natH = 0;
      lbImg.style.visibility = "hidden";
      lbImg.alt = target.alt || "";
      lbRaw.href = src;
      const counter =
        imgs.length > 1
          ? `${String(currentIdx + 1).padStart(2, "0")}/${String(imgs.length).padStart(2, "0")}`
          : "";
      lbCap.textContent = [counter, caption].filter(Boolean).join(" · ") || "Image";
      lbPrev.hidden = imgs.length <= 1;
      lbNext.hidden = imgs.length <= 1;

      lbImg.onload = () => {
        if (seq !== loadSeq) return;
        const w = lbImg.naturalWidth || Number(target.getAttribute("width")) || 1200;
        const h = lbImg.naturalHeight || Number(target.getAttribute("height")) || 800;
        initImageLayout(w, h);
      };

      lbImg.src = src;

      const knownW = (lbImg.complete && lbImg.naturalWidth) || target.naturalWidth || Number(target.getAttribute("width")) || 0;
      const knownH = (lbImg.complete && lbImg.naturalHeight) || target.naturalHeight || Number(target.getAttribute("height")) || 0;
      if (knownW > 0 && knownH > 0) {
        initImageLayout(knownW, knownH);
      }
    }

    function open(idx, el) {
      triggerEl = el;
      overlay.hidden = false;
      document.body.style.overflow = "hidden";
      show(idx);
      lbClose.focus();
      requestAnimationFrame(handleStageResize);
    }

    function close() {
      clearPointers();
      cancelPendingCommit();
      overlay.hidden = true;
      document.body.style.overflow = "";
      if (triggerEl) triggerEl.focus();
    }

    lbImg.addEventListener("dragstart", (e) => e.preventDefault());
    lbImg.addEventListener("transitionend", (e) => {
      if (e.propertyName === "transform" && lbStage.classList.contains("is-animating")) {
        commitCrispSize();
      }
    });

    lbStage.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (natW <= 0 || natH <= 0) return;

      e.preventDefault();
      try {
        lbStage.setPointerCapture(e.pointerId);
      } catch {}

      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        drag = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          startPanX: panX,
          startPanY: panY,
          moved: false,
          onImage: e.target === lbImg,
        };
        pinch = null;
        gestureWasPinch = false;
      } else if (activePointers.size === 2) {
        const pts = [...activePointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinch = {
          startDist: Math.max(1, dist),
          startMidX: (pts[0].x + pts[1].x) / 2,
          startMidY: (pts[0].y + pts[1].y) / 2,
          startScale: scale,
          startPanX: panX,
          startPanY: panY,
        };
        drag = null;
        gestureWasPinch = true;
        cancelPendingCommit();
        lbStage.classList.add("is-panning");
      }
    });

    lbStage.addEventListener("pointermove", (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2 && pinch) {
        const pts = [...activePointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const nextScale = clamp(pinch.startScale * (dist / pinch.startDist), fitScale, maxScale);
        const rect = lbStage.getBoundingClientRect();
        const cx0 = pinch.startMidX - (rect.left + rect.width / 2);
        const cy0 = pinch.startMidY - (rect.top + rect.height / 2);
        const cx1 = midX - (rect.left + rect.width / 2);
        const cy1 = midY - (rect.top + rect.height / 2);
        const ratio = nextScale / pinch.startScale;

        scale = nextScale;
        if (scale <= fitScale * 1.01) {
          isFitMode = true;
          scale = fitScale;
          panX = 0;
          panY = 0;
        } else {
          isFitMode = false;
          panX = cx1 - (cx0 - pinch.startPanX) * ratio;
          panY = cy1 - (cy0 - pinch.startPanY) * ratio;
          clampPan();
        }
        applyTransform({ animate: false, commit: false });
        syncControls();
        return;
      }

      if (activePointers.size === 1 && drag && e.pointerId === drag.pointerId) {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) > 5) {
          if (canPan()) {
            drag.moved = true;
            cancelPendingCommit();
            lbStage.classList.add("is-panning");
          } else {
            return;
          }
        }
        if (drag.moved) {
          panX = drag.startPanX + dx;
          panY = drag.startPanY + dy;
          clampPan();
          applyTransform({ animate: false, commit: false });
        }
      }
    });

    function onPointerEnd(e) {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      try {
        if (lbStage.hasPointerCapture(e.pointerId)) {
          lbStage.releasePointerCapture(e.pointerId);
        }
      } catch {}

      if (activePointers.size < 2 && pinch) {
        pinch = null;
        scheduleCommit(120);
        if (activePointers.size === 1) {
          const [remainId, pt] = [...activePointers.entries()][0];
          drag = {
            pointerId: remainId,
            startX: pt.x,
            startY: pt.y,
            startPanX: panX,
            startPanY: panY,
            moved: true,
            onImage: true,
          };
          return;
        }
      }

      if (activePointers.size === 0) {
        lbStage.classList.remove("is-panning");
        if (e.type === "pointerup" && drag && !drag.moved && !gestureWasPinch) {
          if (isFitMode) {
            if (drag.onImage) {
              zoomTo(getSmartZoomScale(), { clientX: e.clientX, clientY: e.clientY, animate: true });
            }
          } else {
            resetToFit(true);
          }
        }
        drag = null;
        gestureWasPinch = false;
      }
    }

    lbStage.addEventListener("pointerup", onPointerEnd);
    lbStage.addEventListener("pointercancel", onPointerEnd);

    lbStage.addEventListener(
      "wheel",
      (e) => {
        if (overlay.hidden || natW <= 0 || natH <= 0) return;
        e.preventDefault();
        const rawDelta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        const factor = e.ctrlKey
          ? Math.exp(-rawDelta * 0.01)
          : Math.exp(-Math.sign(rawDelta) * Math.min(Math.abs(rawDelta), 120) * 0.0028);
        zoomTo(scale * factor, { clientX: e.clientX, clientY: e.clientY, animate: false });
      },
      { passive: false }
    );

    if (typeof ResizeObserver === "function") {
      const stageObserver = new ResizeObserver(handleStageResize);
      stageObserver.observe(lbStage);
    }
    window.addEventListener("resize", handleStageResize, { passive: true });

    imgs.forEach((img, idx) => {
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-label", `Enlarge image${img.alt ? `: ${img.alt}` : ""}`);
      img.addEventListener("click", () => open(idx, img));
      img.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open(idx, img);
        }
      });
    });

    lbClose.addEventListener("click", close);
    lbPrev.addEventListener("click", () => show(currentIdx - 1));
    lbNext.addEventListener("click", () => show(currentIdx + 1));
    lbZoom.addEventListener("click", toggleNativeOrFit);
    lbZoomIn.addEventListener("click", () => zoomTo(scale * 1.4, { animate: true }));
    lbZoomOut.addEventListener("click", () => zoomTo(scale / 1.4, { animate: true }));
    lbReadout.addEventListener("click", () => {
      if (!isFitMode && scale > fitScale * 1.01) resetToFit(true);
      else zoomTo(getSmartZoomScale(), { animate: true });
    });

    overlay.addEventListener("pointerdown", (e) => {
      scrimDown = e.target === overlay;
    });
    overlay.addEventListener("click", (e) => {
      if (scrimDown && e.target === overlay) close();
      scrimDown = false;
    });

    window.addEventListener("keydown", (e) => {
      if (overlay.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomTo(scale * 1.4, { animate: true });
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        zoomTo(scale / 1.4, { animate: true });
      } else if (e.key === "0") {
        e.preventDefault();
        resetToFit(true);
      } else if (e.key === "1") {
        e.preventDefault();
        toggleNativeOrFit();
      } else if (e.key === "[" && imgs.length > 1) {
        e.preventDefault();
        show(currentIdx - 1);
      } else if (e.key === "]" && imgs.length > 1) {
        e.preventDefault();
        show(currentIdx + 1);
      } else if (
        (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") &&
        canPan()
      ) {
        e.preventDefault();
        const step = Math.max(80, Math.round(Math.min(stageW, stageH) * 0.22));
        if (e.key === "ArrowLeft") panX += step;
        else if (e.key === "ArrowRight") panX -= step;
        else if (e.key === "ArrowUp") panY += step;
        else if (e.key === "ArrowDown") panY -= step;
        clampPan();
        applyTransform({ animate: true });
      } else if (e.key === "ArrowLeft" && imgs.length > 1) {
        e.preventDefault();
        show(currentIdx - 1);
      } else if (e.key === "ArrowRight" && imgs.length > 1) {
        e.preventDefault();
        show(currentIdx + 1);
      }
    });
  }

  /* ---------- 8. Collapsible Navigation Drawer ---------- */
  let closeNavMenu = () => {};

  function initNavDrawer() {
    const toggle = document.querySelector("[data-menu-toggle]");
    const drawer = document.querySelector("[data-nav-drawer]");
    const navScrim = document.querySelector("[data-nav-scrim]");
    const header = document.querySelector("[data-site-header]");
    if (!toggle || !drawer) return;

    let isOpen = false;
    let scrimTimer = null;

    function open() {
      if (isOpen) return;
      isOpen = true;
      closeCmd();
      clearTimeout(scrimTimer);
      drawer.removeAttribute("inert");
      drawer.setAttribute("aria-hidden", "false");
      drawer.classList.add("is-open");
      toggle.setAttribute("aria-expanded", "true");
      if (navScrim) {
        navScrim.hidden = false;
        requestAnimationFrame(() => navScrim.classList.add("is-open"));
      }
    }

    function close(opts = {}) {
      if (!isOpen) return;
      isOpen = false;
      drawer.setAttribute("inert", "");
      drawer.setAttribute("aria-hidden", "true");
      drawer.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      if (navScrim) {
        navScrim.classList.remove("is-open");
        clearTimeout(scrimTimer);
        if (reducedMotion.matches) {
          navScrim.hidden = true;
        } else {
          scrimTimer = setTimeout(() => {
            if (!isOpen) navScrim.hidden = true;
          }, 240);
        }
      }
      if (opts.restoreFocus) toggle.focus();
    }

    closeNavMenu = close;

    toggle.addEventListener("click", () => {
      if (isOpen) close();
      else open();
    });

    if (navScrim) {
      navScrim.addEventListener("click", () => close());
    }

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => close());
    });

    document.addEventListener("click", (e) => {
      if (!isOpen) return;
      if (header && !header.contains(e.target)) close();
    });

    window.addEventListener("keydown", (e) => {
      if (isOpen && e.key === "Escape") {
        e.preventDefault();
        close({ restoreFocus: true });
      }
    });

    const desktopMq = window.matchMedia("(min-width: 961px)");
    const onBpChange = (e) => {
      if (e.matches) close();
    };
    if (desktopMq.addEventListener) desktopMq.addEventListener("change", onBpChange);
    else desktopMq.addListener(onBpChange);
  }

  /* ---------- 9. ⌘K Client-Side Search Palette ---------- */
  let searchData = null;
  let searchHits = [];
  let activeIndex = 0;

  const scrim = document.getElementById("cmd-scrim");
  const cmdInput = document.getElementById("cmd-input");
  const cmdList = document.getElementById("cmd-list");

  async function ensureSearchData() {
    if (searchData) return searchData;
    try {
      const res = await fetch("/search-index.json");
      searchData = await res.json();
    } catch {
      searchData = [];
    }
    return searchData;
  }

  function escapeHtml(s) {
    return String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function renderCmdHits(query) {
    if (!cmdList || !searchData) return;
    const q = (query || "").trim().toLowerCase();
    searchHits = searchData.filter((p) => {
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
    activeIndex = 0;

    if (searchHits.length === 0) {
      cmdList.innerHTML = `<div style="padding:20px;font-size:14px;opacity:0.7">No posts matching "${escapeHtml(q)}".</div>`;
      return;
    }

    cmdList.innerHTML = searchHits
      .map(
        (p, idx) => `
      <a href="${p.url}" class="cmd-hit" data-hit-idx="${idx}" aria-selected="${idx === activeIndex}">
        <span class="pixel" style="font-size:16px">${escapeHtml(p.num)}</span>
        <span>
          <strong style="display:block;font-size:15px">${escapeHtml(p.title)}</strong>
          <small>${escapeHtml(p.topic)} · ${escapeHtml(p.readTime)}</small>
        </span>
        <small>${escapeHtml(p.date)}</small>
      </a>`
      )
      .join("");
  }

  function syncCmdActive() {
    if (!cmdList) return;
    cmdList.querySelectorAll(".cmd-hit").forEach((el, idx) => {
      el.setAttribute("aria-selected", String(idx === activeIndex));
      if (idx === activeIndex) el.scrollIntoView({ block: "nearest" });
    });
  }

  async function openCmd() {
    if (!scrim) return;
    closeNavMenu();
    scrim.hidden = false;
    await ensureSearchData();
    if (cmdInput) {
      cmdInput.value = "";
      renderCmdHits("");
      cmdInput.focus();
    }
  }

  function closeCmd() {
    if (!scrim) return;
    scrim.hidden = true;
  }

  document.querySelectorAll("[data-open-cmd]").forEach((btn) => btn.addEventListener("click", openCmd));
  if (scrim) {
    scrim.addEventListener("click", (e) => {
      if (e.target === scrim) closeCmd();
    });
  }
  if (cmdInput) {
    cmdInput.addEventListener("input", () => renderCmdHits(cmdInput.value));
  }

  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (scrim && scrim.hidden) openCmd();
      else closeCmd();
      return;
    }
    if (!scrim || scrim.hidden) return;
    if (e.key === "Escape") {
      closeCmd();
    } else if (e.key === "ArrowDown" && searchHits.length > 0) {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % searchHits.length;
      syncCmdActive();
    } else if (e.key === "ArrowUp" && searchHits.length > 0) {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + searchHits.length) % searchHits.length;
      syncCmdActive();
    } else if (e.key === "Enter" && searchHits[activeIndex]) {
      e.preventDefault();
      window.location.href = searchHits[activeIndex].url;
    }
  });

  /* ---------- Boot ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    syncThemeUI();
    paintGroundField();
    window.addEventListener(
      "resize",
      () => {
        clearTimeout(fieldTimer);
        fieldTimer = setTimeout(paintGroundField, 140);
      },
      { passive: true }
    );
    document.querySelectorAll("canvas.hero-canvas").forEach((cv) => heroCanvases.add(cv));
    if (heroCanvases.size > 0) requestAnimationFrame(tick);
    initTopicFilters();
    initCodeCopy();
    initTocSpy();
    initImageLightbox();
    initNavDrawer();
  });
})();
