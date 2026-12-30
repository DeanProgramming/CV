(() => {
  "use strict";

  const SHOW_NAV_AT = 260;
  const HIDE_NAV_AT = 150;

  function initProjectVideos() {
    const videos = document.querySelectorAll("video.lazy-video");
    if (!videos.length || navigator.connection?.saveData) {
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const visible = new Set();

    function updateVideo(video) {
      if (!visible.has(video) || reducedMotion.matches || document.hidden) {
        video.pause();
        return;
      }

      const source = video.querySelector("source[data-src]");
      if (!source) {
        return;
      }

      if (!source.hasAttribute("src")) {
        source.src = source.dataset.src;
        video.load();
      }

      video.muted = true;
      video.play().catch(() => {
        // Keep the poster if autoplay is blocked or the video leaves the viewport.
      });
    }

    function refreshVideos() {
      visible.forEach(updateVideo);
    }

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const { target, isIntersecting } of entries) {
            if (isIntersecting) {
              visible.add(target);
            } else {
              visible.delete(target);
            }
            updateVideo(target);
          }
        },
        { rootMargin: "220px 0px", threshold: 0.12 }
      );

      videos.forEach((video) => observer.observe(video));
    } else {
      videos.forEach((video) => visible.add(video));
      refreshVideos();
    }

    reducedMotion.addEventListener?.("change", refreshVideos);
    document.addEventListener("visibilitychange", refreshVideos);
  }

  function initNavigation() {
    const root = document.documentElement;
    const compactNav = document.getElementById("compact-nav");
    const progress = document.getElementById("scroll-progress");
    const links = document.querySelectorAll(".site-nav [data-spy], #compact-nav [data-spy]");
    const sections = document.querySelectorAll("main > section[id], main > footer[id]");

    let activeId;
    let framePending = false;

    function setActiveSection(id) {
      if (id === activeId) {
        return;
      }

      activeId = id;
      for (const link of links) {
        const current = link.dataset.spy === id;
        link.classList.toggle("active", current);
        link.closest("li")?.classList.toggle("current", current);

        if (current) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      }
    }

    function updateCompactNav(scrollTop) {
      if (!compactNav) {
        return;
      }

      const shown = document.body.classList.contains("show-compact-nav");
      const show = shown ? scrollTop >= HIDE_NAV_AT : scrollTop > SHOW_NAV_AT;
      if (show === shown) {
        return;
      }

      document.body.classList.toggle("show-compact-nav", show);
      compactNav.setAttribute("aria-hidden", String(!show));
      compactNav.inert = !show;
    }

    function update() {
      framePending = false;
      const scrollTop = Math.max(0, window.scrollY);
      const range = root.scrollHeight - root.clientHeight;
      const offset = getComputedStyle(root).getPropertyValue("--scroll-offset");
      const marker = (Number.parseFloat(offset) || 0) + 8;

      // Read current positions so expanding a case study never leaves stale offsets.
      let currentId = sections[0]?.id;
      for (const section of sections) {
        if (section.getBoundingClientRect().top > marker) {
          break;
        }
        currentId = section.id;
      }

      if (progress) {
        const fraction = range > 0 ? Math.min(scrollTop / range, 1) : 0;
        progress.style.width = `${(fraction * 100).toFixed(2)}%`;
      }

      updateCompactNav(scrollTop);
      setActiveSection(currentId);
    }

    function requestUpdate() {
      if (!framePending) {
        framePending = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    window.addEventListener("pageshow", requestUpdate);
    window.addEventListener("load", requestUpdate);

    // Native details elements handle mouse, touch and keyboard input.
    document.querySelectorAll("details").forEach((details) => {
      details.addEventListener("toggle", requestUpdate);
    });

    document.fonts?.ready.then(requestUpdate);
    requestUpdate();
  }

  const year = document.getElementById("year");
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  initProjectVideos();
  initNavigation();
})();
