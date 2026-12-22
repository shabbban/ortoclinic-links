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
    const items = links
      .map((link) => ({
        id: link.dataset.target,
        link,
        section: document.getElementById(link.dataset.target),
      }))
      .filter((item) => item.section);

    if (!items.length) return;

    let currentActiveId = "home";
    let isProgrammaticScroll = false;
    let holdClickedUntilUserScroll = false;
    let settledY = window.scrollY;
    let scrollUnlockTimer = null;
    let rafPending = false;

    function setActive(id) {
      if (!id || id === currentActiveId) return;
      currentActiveId = id;
      items.forEach((item) => {
        const active = item.id === id;
        item.link.classList.toggle("is-active", active);
        if (active) {
          item.link.setAttribute("aria-current", "location");
        } else {
          item.link.removeAttribute("aria-current");
        }
      });
    }

    function finishProgrammaticScroll() {
      clearTimeout(scrollUnlockTimer);
      isProgrammaticScroll = false;
      settledY = window.scrollY;
    }

    function computeActiveFromScroll() {
      const scrollY = window.scrollY;
      const winH = window.innerHeight;
      const maxScrollY = Math.max(0, document.documentElement.scrollHeight - winH);

      if (scrollY <= 28) {
        return "home";
      }

      if (maxScrollY > 0 && scrollY >= maxScrollY - 8) {
        return items[items.length - 1].id;
      }

      const readingLine = Math.min(winH * 0.36, 280);
      let activeId = items[0].id;

      for (const item of items) {
        const rectTop = item.section.getBoundingClientRect().top;
        if (rectTop <= readingLine) {
          activeId = item.id;
        }
      }
      return activeId;
    }

    function handleScroll() {
      if (isProgrammaticScroll) {
        clearTimeout(scrollUnlockTimer);
        scrollUnlockTimer = setTimeout(finishProgrammaticScroll, 180);
        return;
      }

      if (holdClickedUntilUserScroll) {
        if (Math.abs(window.scrollY - settledY) < 28) {
          return;
        }
        holdClickedUntilUserScroll = false;
      }

      setActive(computeActiveFromScroll());
    }

    items.forEach(({ id, link, section }) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        setActive(id);
        isProgrammaticScroll = true;
        holdClickedUntilUserScroll = true;
        clearTimeout(scrollUnlockTimer);

      const targetY = computeTargetScrollY(id, section);
      history.replaceState(null, "", "#" + id);

      if (Math.abs(window.scrollY - targetY) < 2) {
        finishProgrammaticScroll();
        return;
      }

      scrollUnlockTimer = setTimeout(finishProgrammaticScroll, 1200);
      window.scrollTo({ top: targetY, behavior: "smooth" });
    });
  });

  function computeTargetScrollY(id, section) {
    const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (id === "home") return 0;
    return Math.max(
      0,
      Math.min(section.getBoundingClientRect().top + window.scrollY - 18, maxScrollY)
    );
  }

  if ("onscrollend" in window) {
    window.addEventListener("scrollend", () => {
      if (isProgrammaticScroll) finishProgrammaticScroll();
    });
  }

  ["wheel", "touchmove"].forEach((evt) => {
    window.addEventListener(
      evt,
      () => {
        if (isProgrammaticScroll) finishProgrammaticScroll();
      },
      { passive: true }
    );
  });

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    const hashId = window.location.hash.replace("#", "");
    if (items.some((item) => item.id === hashId)) {
      setActive(hashId);
      holdClickedUntilUserScroll = true;
      settledY = window.scrollY;
    } else {
      setActive(computeActiveFromScroll());
    }
  }

  function initDoctorsControls() {
    const INITIAL_LIMIT = 4;
    const sectionEl = document.getElementById("doctors");
    const filterButtons = Array.from(document.querySelectorAll(".filter-pill[data-filter]"));
    const doctorCards = Array.from(document.querySelectorAll("#doctors-grid .doctor-card"));
    const toggleBtn = document.getElementById("doctors-toggle-btn");
    const toggleLabel = document.getElementById("doctors-toggle-label");

    let activeFilter = "all";
    let isExpanded = false;

    function renderDoctors() {
      const matching = doctorCards.filter(
        (card) => activeFilter === "all" || card.dataset.category === activeFilter
      );
      const limit = isExpanded ? matching.length : INITIAL_LIMIT;
      const visibleSet = new Set(matching.slice(0, limit));

      doctorCards.forEach((card) => {
        card.classList.toggle("is-hidden", !visibleSet.has(card));
      });

      if (toggleBtn && toggleLabel) {
        const hasMore = matching.length > INITIAL_LIMIT;
        toggleBtn.classList.toggle("is-hidden", !hasMore);
        toggleBtn.setAttribute("aria-expanded", isExpanded ? "true" : "false");
        toggleLabel.textContent = isExpanded
          ? "Свернуть список ↑"
          : `Посмотреть всех (${matching.length})`;
      }
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter;
        isExpanded = false;
        filterButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", active ? "true" : "false");
        });
        renderDoctors();
      });
    });

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        const collapsing = isExpanded;
        isExpanded = !isExpanded;
        renderDoctors();
        if (collapsing && sectionEl && sectionEl.getBoundingClientRect().top < 0) {
          sectionEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    renderDoctors();

    const openBtn = document.getElementById("open-arabova-btn");
    const modal = document.getElementById("doctor-modal");
    const closeBtn = document.getElementById("doc-modal-close");
    if (!openBtn || !modal) return;

    function openModal() {
      modal.classList.add("is-open");
      document.body.style.overflow = "hidden";
    }

    function closeModal() {
      modal.classList.remove("is-open");
      document.body.style.overflow = "";
    }

    openBtn.addEventListener("click", openModal);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("is-open")) {
        closeModal();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initClinicStatus();
    initDoctorsControls();
    initSliderAndLightbox();
    initCopyAddress();
    initYandexMapFallback();
    initFloatingDock();
  });
})();
