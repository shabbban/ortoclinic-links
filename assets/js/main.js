(() => {
  "use strict";

  const MOSCOW_TZ = "Europe/Moscow";
  const WEEKDAYS = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
  const DAY_SHORT_NEXT = {
    0: "в понедельник в 08:00",
    1: "завтра в 08:00",
    2: "завтра в 08:00",
    3: "завтра в 08:00",
    4: "завтра в 08:00",
    5: "в субботу в 09:00",
    6: "в понедельник в 08:00",
  };

  function getMakhachkalaTime() {
    const now = new Date();
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: MOSCOW_TZ,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);

    const map = {};
    for (const part of parts) {
      map[part.type] = part.value;
    }

    const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const dayIndex = dayMap[map.weekday] ?? now.getDay();
    const hour = Number(map.hour === "24" ? 0 : map.hour);
    const minute = Number(map.minute);

    return { dayIndex, minutesNow: hour * 60 + minute };
  }

  function initClinicStatus() {
    const statusPill = document.getElementById("clinic-status");
    const statusText = document.getElementById("status-text");
    const scheduleLive = document.getElementById("schedule-live");
    const rows = document.querySelectorAll(".schedule-row[data-days]");

    const { dayIndex, minutesNow } = getMakhachkalaTime();

    rows.forEach((row) => {
      const days = row.dataset.days.split(",").map(Number);
      row.classList.toggle("is-today", days.includes(dayIndex));
    });

    let isOpen = false;
    let closeLabel = "";
    let reopenLabel = "";

    if (dayIndex >= 1 && dayIndex <= 5) {
      const openM = 8 * 60;
      const closeM = 18 * 60;
      if (minutesNow >= openM && minutesNow < closeM) {
        isOpen = true;
        closeLabel = "Открыто до 18:00";
      } else if (minutesNow < openM) {
        reopenLabel = "Откроемся сегодня в 08:00";
      } else {
        reopenLabel = "Откроемся " + DAY_SHORT_NEXT[dayIndex];
      }
    } else if (dayIndex === 6) {
      const openM = 9 * 60;
      const closeM = 16 * 60;
      if (minutesNow >= openM && minutesNow < closeM) {
        isOpen = true;
        closeLabel = "Открыто до 16:00";
      } else if (minutesNow < openM) {
        reopenLabel = "Откроемся сегодня в 09:00";
      } else {
        reopenLabel = "Откроемся в понедельник в 08:00";
      }
    } else {
      reopenLabel = "Откроемся в понедельник в 08:00";
    }

    const displayLabel = isOpen ? closeLabel : reopenLabel;
    if (statusText) statusText.textContent = displayLabel;
    if (statusPill) statusPill.classList.toggle("is-closed", !isOpen);

    if (scheduleLive) {
      scheduleLive.textContent = isOpen ? closeLabel : "Сейчас закрыто";
      scheduleLive.classList.toggle("is-closed", !isOpen);
    }
  }

  function initSliderAndLightbox() {
    const viewport = document.getElementById("slider-viewport");
    const track = document.getElementById("slider-track");
    const dotsWrap = document.getElementById("slider-dots");
    const counterEl = document.getElementById("slider-counter");
    const prevBtn = document.getElementById("slider-prev");
    const nextBtn = document.getElementById("slider-next");
    const zoomBtn = document.getElementById("slider-zoom-btn");
    const facadeZoomBtn = document.getElementById("facade-zoom-btn");

    const lightbox = document.getElementById("lightbox");
    const lightboxImg = document.getElementById("lightbox-img");
    const lightboxCaption = document.getElementById("lightbox-caption");
    const lightboxClose = document.getElementById("lightbox-close");

    if (!track || !viewport) return;

    const slides = Array.from(track.querySelectorAll(".slide-item"));
    const total = slides.length;
    let index = 0;

    // Build tactile dot pills
    const dots = [];
    if (dotsWrap) {
      dotsWrap.innerHTML = "";
      slides.forEach((_, i) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "slider-dot" + (i === 0 ? " is-active" : "");
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-label", `Показать фото ${i + 1} из ${total}`);
        dot.setAttribute("aria-selected", i === 0 ? "true" : "false");
        dot.addEventListener("click", () => goTo(i));
        dotsWrap.appendChild(dot);
        dots.push(dot);
      });
    }

    function updateUI() {
      track.style.transform = `translate3d(-${index * 100}%, 0, 0)`;
      if (counterEl) counterEl.textContent = `${index + 1} / ${total}`;
      dots.forEach((dot, i) => {
        const active = i === index;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-selected", active ? "true" : "false");
      });
    }

    function goTo(target) {
      index = (target + total) % total;
      updateUI();
    }

    if (prevBtn) prevBtn.addEventListener("click", () => goTo(index - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => goTo(index + 1));

    // Horizontal touch swipe for slider
    let startX = 0;
    let startY = 0;
    let tracking = false;

    viewport.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tracking = true;
      },
      { passive: true }
    );

    viewport.addEventListener(
      "touchend",
      (e) => {
        if (!tracking || e.changedTouches.length !== 1) return;
        tracking = false;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          goTo(dx < 0 ? index + 1 : index - 1);
        }
      },
      { passive: true }
    );

    // Lightbox helpers
    function openLightbox(src, alt, caption) {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = src;
      lightboxImg.alt = alt;
      lightboxImg.style.transform = "";
      lightboxImg.style.opacity = "";
      if (lightboxCaption) lightboxCaption.textContent = caption || alt;
      lightbox.classList.add("is-open");
      document.body.style.overflow = "hidden";
    }

    function closeLightbox() {
      if (!lightbox) return;
      lightbox.classList.remove("is-open");
      document.body.style.overflow = "";
    }

    function openCurrentSlide() {
      const img = slides[index]?.querySelector("img");
      if (!img) return;
      openLightbox(img.src, img.alt, `Пластика лица и тела — результат ${index + 1} из ${total}`);
    }

    if (zoomBtn) zoomBtn.addEventListener("click", openCurrentSlide);

    slides.forEach((slide) => {
      const img = slide.querySelector("img");
      if (img) {
        img.style.cursor = "zoom-in";
        img.addEventListener("click", openCurrentSlide);
      }
    });

    if (facadeZoomBtn) {
      facadeZoomBtn.addEventListener("click", () => {
        const facadeImg = facadeZoomBtn.querySelector("img");
        if (facadeImg) {
          openLightbox(facadeImg.src, facadeImg.alt, "Медицинский центр «ОртоКлиник», ул. Абдуллы Алиева, 3");
        }
      });
    }

    if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
    if (lightbox) {
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) closeLightbox();
      });

      // Swipe down inside lightbox to close
      let lbStartY = 0;
      let lbDeltaY = 0;
      let lbActive = false;

      lightbox.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches.length !== 1) return;
          lbStartY = e.touches[0].clientY;
          lbDeltaY = 0;
          lbActive = true;
        },
        { passive: true }
      );

      lightbox.addEventListener(
        "touchmove",
        (e) => {
          if (!lbActive || e.touches.length !== 1) return;
          lbDeltaY = e.touches[0].clientY - lbStartY;
          if (lbDeltaY > 0 && lightboxImg) {
            lightboxImg.style.transform = `translateY(${Math.min(lbDeltaY, 160)}px)`;
            lightboxImg.style.opacity = String(Math.max(0.45, 1 - lbDeltaY / 280));
          }
        },
        { passive: true }
      );

      lightbox.addEventListener(
        "touchend",
        () => {
          if (!lbActive) return;
          lbActive = false;
          if (lbDeltaY > 75) {
            closeLightbox();
          } else if (lightboxImg) {
            lightboxImg.style.transform = "";
            lightboxImg.style.opacity = "";
          }
        },
        { passive: true }
      );
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeLightbox();
      if (lightbox && lightbox.classList.contains("is-open")) {
        if (e.key === "ArrowLeft") goTo(index - 1);
        if (e.key === "ArrowRight") goTo(index + 1);
      }
    });

    updateUI();
  }

  function initCopyAddress() {
    const btn = document.getElementById("copy-address-btn");
    const label = document.getElementById("copy-address-label");
    if (!btn || !label) return;

    let timer = null;
    btn.addEventListener("click", async () => {
      const address = btn.dataset.address || "г. Махачкала, ул. Абдуллы Алиева, 3";
      try {
        await navigator.clipboard.writeText(address);
      } catch {
        const helper = document.createElement("textarea");
        helper.value = address;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }

      btn.classList.add("is-copied");
      label.textContent = "Скопировано ✓";
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.classList.remove("is-copied");
        label.textContent = "Скопировать адрес";
      }, 2000);
    });
  }

  function initYandexMapFallback() {
    const fallback = document.getElementById("map-fallback");
    const frame = document.getElementById("yandex-map-frame");
    if (!fallback || !frame || !frame.dataset.src) return;

    fetch("https://yandex.ru/favicon.ico", { mode: "no-cors", cache: "no-store" })
      .then(() => {
        frame.addEventListener("load", () => {
          frame.classList.add("is-ready");
          fallback.classList.add("is-hidden");
        }, { once: true });
        frame.src = frame.dataset.src;
        setTimeout(() => {
          frame.classList.add("is-ready");
          fallback.classList.add("is-hidden");
        }, 1800);
      })
      .catch(() => {
        fallback.classList.remove("is-hidden");
      });
  }

  function initFloatingDock() {
    const dock = document.getElementById("floating-dock");
    if (!dock) return;

    const links = Array.from(dock.querySelectorAll(".dock-item[data-target]"));
    const sections = links
      .map((link) => document.getElementById(link.dataset.target))
      .filter(Boolean);

    function setActive(id) {
      links.forEach((link) => {
        const active = link.dataset.target === id;
        link.classList.toggle("is-active", active);
        if (active) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }

    links.forEach((link) => {
      link.addEventListener("click", (e) => {
        const targetId = link.dataset.target;
        setActive(targetId);
        if (targetId === "home") {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
          history.replaceState(null, "", "#home");
        }
      });
    });

    if ("IntersectionObserver" in window && sections.length) {
      const visibleRatios = new Map();
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            visibleRatios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
          });

          // If user scrolled to bottom of page, activate last section
          if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 48) {
            setActive(sections[sections.length - 1].id);
            return;
          }

          let bestId = null;
          let bestRatio = 0;
          for (const [id, ratio] of visibleRatios.entries()) {
            if (ratio > bestRatio) {
              bestRatio = ratio;
              bestId = id;
            }
          }
          if (bestId) setActive(bestId);
        },
        {
          rootMargin: "-18% 0px -38% 0px",
          threshold: [0.1, 0.25, 0.5, 0.75],
        }
      );

      sections.forEach((sec) => observer.observe(sec));
    }

    // Also update bottom-scroll snap cleanly
    window.addEventListener(
      "scroll",
      () => {
        if (window.scrollY < 40) {
          setActive("home");
        } else if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 36) {
          setActive("contacts");
        }
      },
      { passive: true }
    );
  }

  document.addEventListener("DOMContentLoaded", () => {
    initClinicStatus();
    initSliderAndLightbox();
    initCopyAddress();
    initYandexMapFallback();
    initFloatingDock();
  });
})();
