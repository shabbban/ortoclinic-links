(() => {
  "use strict";

  const CLINIC_TIMEZONE = "Europe/Moscow";
  const SLIDES = [
    { src: "../assets/img/plastika/case-1.webp", hasOverlayLabels: true },
    { src: "../assets/img/plastika/case-2.webp", hasOverlayLabels: false },
    { src: "../assets/img/plastika/case-3.webp", hasOverlayLabels: false },
    { src: "../assets/img/plastika/case-4.webp", hasOverlayLabels: true },
    { src: "../assets/img/plastika/case-5.webp", hasOverlayLabels: true },
    { src: "../assets/img/plastika/case-6.webp", hasOverlayLabels: false },
  ];

  // ---------------------------------------------------------------------------
  // 1. Live Clinic Status (Makhachkala, UTC+3)
  // ---------------------------------------------------------------------------
  function getMakhachkalaTime() {
    const now = new Date();
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: CLINIC_TIMEZONE,
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(now);

      const map = {};
      for (const p of parts) map[p.type] = p.value;

      const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      const day = dayMap[map.weekday] ?? now.getDay();
      const hour = Number(map.hour) % 24;
      const minute = Number(map.minute);
      return { day, minutes: hour * 60 + minute };
    } catch {
      const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
      const msk = new Date(utcMs + 3 * 3600000);
      return { day: msk.getDay(), minutes: msk.getHours() * 60 + msk.getMinutes() };
    }
  }

  function updateClinicStatus() {
    const { day, minutes } = getMakhachkalaTime();
    const statusPill = document.getElementById("clinic-status");
    const statusText = document.getElementById("clinic-status-text");
    const scheduleLive = document.getElementById("schedule-live");

    let isOpen = false;
    let label = "";

    if (day >= 1 && day <= 5) {
      if (minutes >= 8 * 60 && minutes < 18 * 60) {
        isOpen = true;
        label = "Открыто до 18:00";
      } else if (minutes < 8 * 60) {
        label = "Откроемся сегодня в 08:00";
      } else if (day === 5) {
        label = "Откроемся в субботу в 09:00";
      } else {
        label = "Откроемся завтра в 08:00";
      }
    } else if (day === 6) {
      if (minutes >= 9 * 60 && minutes < 16 * 60) {
        isOpen = true;
        label = "Открыто до 16:00";
      } else if (minutes < 9 * 60) {
        label = "Откроемся сегодня в 09:00";
      } else {
        label = "Откроемся в понедельник в 08:00";
      }
    } else {
      label = "Откроемся в понедельник в 08:00";
    }

    if (statusPill) statusPill.classList.toggle("is-closed", !isOpen);
    if (statusText) statusText.textContent = label;

    if (scheduleLive) {
      scheduleLive.textContent = label;
      scheduleLive.classList.toggle("is-closed", !isOpen);
    }

    document.querySelectorAll(".schedule-row[data-days]").forEach((row) => {
      const days = row.dataset.days.split(",").map(Number);
      row.classList.toggle("is-today", days.includes(day));
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Before / After Slider & Lightbox (swipe left/right + swipe-down close)
  // ---------------------------------------------------------------------------
  function initGallery() {
    const slidesEl = document.getElementById("gallery-slides");
    const stageEl = document.getElementById("gallery-stage");
    const counterEl = document.getElementById("gallery-counter");
    const prevBtn = document.getElementById("gallery-prev");
    const nextBtn = document.getElementById("gallery-next");
    const zoomBtn = document.getElementById("gallery-zoom");
    const labelBefore = document.getElementById("label-before");
    const labelAfter = document.getElementById("label-after");
    const dots = Array.from(document.querySelectorAll(".slider-dot"));

    const lightbox = document.getElementById("lightbox");
    const lightboxInner = document.getElementById("lightbox-inner");
    const lightboxImg = document.getElementById("lightbox-img");
    const lightboxCaption = document.getElementById("lightbox-caption");
    const lightboxPrev = document.getElementById("lightbox-prev");
    const lightboxNext = document.getElementById("lightbox-next");
    const lightboxClose = document.getElementById("lightbox-close");

    if (!slidesEl || !stageEl) return;

    const total = SLIDES.length;
    let current = 0;

    function syncUI() {
      const slide = SLIDES[current];
      slidesEl.style.transform = `translateX(-${current * 100}%)`;
      if (counterEl) counterEl.textContent = `${current + 1} / ${total}`;
      if (labelBefore) labelBefore.classList.toggle("is-hidden", !slide.hasOverlayLabels);
      if (labelAfter) labelAfter.classList.toggle("is-hidden", !slide.hasOverlayLabels);
      dots.forEach((btn, idx) => {
        const active = idx === current;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", active ? "true" : "false");
      });
      if (lightbox && lightbox.classList.contains("is-open") && lightboxImg) {
        lightboxImg.src = slide.src;
        if (lightboxCaption) lightboxCaption.textContent = `Результат ${current + 1} / ${total}`;
      }
    }

    function goTo(index) {
      current = (index + total) % total;
      syncUI();
    }

    function openLightbox() {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = SLIDES[current].src;
      if (lightboxCaption) lightboxCaption.textContent = `Результат ${current + 1} / ${total}`;
      if (lightboxInner) lightboxInner.style.transform = "";
      lightbox.classList.add("is-open");
      document.body.style.overflow = "hidden";
    }

    function closeLightbox() {
      if (!lightbox) return;
      lightbox.classList.remove("is-open");
      if (lightboxInner) lightboxInner.style.transform = "";
      document.body.style.overflow = "";
    }

    prevBtn?.addEventListener("click", () => goTo(current - 1));
    nextBtn?.addEventListener("click", () => goTo(current + 1));
    zoomBtn?.addEventListener("click", openLightbox);

    dots.forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.slide);
        if (!Number.isNaN(idx)) goTo(idx);
      });
    });

    slidesEl.querySelectorAll("img").forEach((img) => {
      img.addEventListener("click", openLightbox);
    });

    lightboxPrev?.addEventListener("click", () => goTo(current - 1));
    lightboxNext?.addEventListener("click", () => goTo(current + 1));
    lightboxClose?.addEventListener("click", closeLightbox);

    lightbox?.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (!lightbox?.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") goTo(current - 1);
      if (e.key === "ArrowRight") goTo(current + 1);
    });

    let touchStartX = 0;
    let touchStartY = 0;
    stageEl.addEventListener(
      "touchstart",
      (e) => {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );
    stageEl.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
          goTo(dx < 0 ? current + 1 : current - 1);
        }
      },
      { passive: true }
    );

    if (lightbox && lightboxInner) {
      let lbX = 0;
      let lbY = 0;
      let draggingDown = false;

      lightbox.addEventListener(
        "touchstart",
        (e) => {
          lbX = e.touches[0].clientX;
          lbY = e.touches[0].clientY;
          draggingDown = false;
        },
        { passive: true }
      );

      lightbox.addEventListener(
        "touchmove",
        (e) => {
          const dx = e.touches[0].clientX - lbX;
          const dy = e.touches[0].clientY - lbY;
          if (dy > 16 && dy > Math.abs(dx)) {
            draggingDown = true;
            lightboxInner.style.transform = `translateY(${Math.min(dy * 0.6, 160)}px)`;
          }
        },
        { passive: true }
      );

      lightbox.addEventListener(
        "touchend",
        (e) => {
          const dx = e.changedTouches[0].clientX - lbX;
          const dy = e.changedTouches[0].clientY - lbY;
          if (draggingDown && dy > 75) {
            closeLightbox();
            return;
          }
          lightboxInner.style.transform = "";
          if (!draggingDown && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            goTo(dx < 0 ? current + 1 : current - 1);
          }
        },
        { passive: true }
      );
    }

    syncUI();
  }

  // ---------------------------------------------------------------------------
  // 3. Copy Address Button ("Скопировано ✓" for 2s)
  // ---------------------------------------------------------------------------
  let copyTimer = null;

  function initCopyAddress() {
    const btn = document.getElementById("copy-address-btn");
    const label = document.getElementById("copy-address-label");
    if (!btn || !label) return;

    const defaultLabel = label.textContent;

    btn.addEventListener("click", async () => {
      const address = btn.dataset.address || "Махачкала, ул. Абдуллы Алиева, 3";
      try {
        await navigator.clipboard.writeText(address);
      } catch {
        const ta = document.createElement("textarea");
        ta.value = address;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }

      label.textContent = "Скопировано ✓";
      btn.classList.add("btn--copied");

      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        label.textContent = defaultLabel;
        btn.classList.remove("btn--copied");
      }, 2000);
    });
  }

  // ---------------------------------------------------------------------------
  // 4. Yandex Map Offline Fallback & Clean Hide on Load
  // ---------------------------------------------------------------------------
  function initMapFallback() {
    const iframe = document.getElementById("yandex-map-iframe");
    const fallback = document.getElementById("map-fallback");
    if (!iframe || !fallback) return;

    function showFallback() {
      iframe.classList.add("is-hidden");
      fallback.classList.remove("is-hidden");
    }

    function hideFallback() {
      iframe.classList.remove("is-hidden");
      fallback.classList.add("is-hidden");
    }

    if (navigator.onLine === false) {
      showFallback();
      return;
    }

    iframe.addEventListener("error", showFallback);

    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 3000) : null;

    fetch("https://yandex.ru/map-widget/v1/", {
      mode: "no-cors",
      signal: ctrl ? ctrl.signal : undefined,
    })
      .then(() => {
        if (timer) clearTimeout(timer);
        hideFallback();
      })
      .catch(() => {
        if (timer) clearTimeout(timer);
        showFallback();
      });
  }

  updateClinicStatus();
  initGallery();
  initCopyAddress();
  initMapFallback();
})();
