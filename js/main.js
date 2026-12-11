(function () {
  "use strict";

  const config = window.PORTFOLIO_CONFIG;
  if (!config) {
    console.error("PORTFOLIO_CONFIG was not found. Make sure js/config.js loads before js/main.js.");
    return;
  }

  const themes = ["light", "dark", "colorful"];
  const themeNames = { light: "Minimalist Light", dark: "Modern Dark", colorful: "Creative Colorful" };
  const iconFor = { Instagram: "◎", LinkedIn: "in", GitHub: "⌘" };
  const safeUrl = (url) => typeof url === "string" && url.trim() ? url : "#contact";

  function setText(selector, value) {
    if (value !== undefined && value !== null) {
      document.querySelectorAll(selector).forEach((element) => { element.textContent = value; });
    }
  }

  function populateProfile() {
    Object.keys(config.profile).forEach((key) => setText(`[data-profile="${key}"]`, config.profile[key]));
    const photo = document.querySelector("[data-image='profile']");
    if (photo && config.profile.photo) {
      photo.src = config.profile.photo;
      photo.alt = `Profile photo for ${config.profile.name}`;
    }
    const cv = document.querySelector("[data-link='cv']");
    if (cv && config.profile.cv) cv.href = config.profile.cv;
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = `${config.profile.name} — ${config.profile.profession}.`;
    document.title = `Portfolio — ${config.profile.shortName}`;
  }

  function renderSkills() {
    const technical = document.getElementById("technical-skills");
    const soft = document.getElementById("soft-skills");
    if (technical) {
      technical.innerHTML = (config.skills.technical || []).map((skill) => `
        <div class="skill-item reveal reveal--left">
          <div class="skill-label"><span>${skill.name}</span><span>${skill.level}%</span></div>
          <div class="skill-track" role="progressbar" aria-label="${skill.name}" aria-valuenow="${skill.level}" aria-valuemin="0" aria-valuemax="100">
            <span style="--skill-level:${skill.level}%"></span>
          </div>
        </div>`).join("");
    }
    if (soft) soft.innerHTML = (config.skills.soft || []).map((skill) => `<span class="soft-skill reveal reveal--up">${skill}<span aria-hidden="true">↗</span></span>`).join("");
  }

  function renderServices() {
    const grid = document.getElementById("service-grid");
    if (!grid) return;
    grid.innerHTML = (config.services || []).map((service) => `
      <article class="service-card reveal reveal--zoom">
        <span class="service-mark">${service.mark || "✳"}</span>
        <h3>${service.name}</h3>
        <p>${service.description}</p>
        <span class="service-arrow" aria-hidden="true">↗</span>
      </article>`).join("");
  }

  function renderProjects() {
    const grid = document.getElementById("project-grid");
    if (!grid) return;
    grid.innerHTML = (config.projects || []).map((project, index) => `
      <article class="project-card reveal reveal--up">
        <a class="project-image-link" href="${safeUrl(project.demoUrl)}" target="_blank" rel="noreferrer" aria-label="View ${project.name}">
          <img class="project-image" src="${project.image}" alt="${project.imageAlt || project.name}" loading="lazy">
          <span class="project-image-arrow" aria-hidden="true">↗</span>
        </a>
        <div class="project-meta"><span>${project.category}</span><span>0${index + 1}</span></div>
        <h3>${project.name}</h3>
        <p>${project.description}</p>
        <div class="tag-list">${(project.technologies || []).map((tag) => `<span>${tag}</span>`).join("")}</div>
        <a class="project-link" href="${safeUrl(project.demoUrl)}" target="_blank" rel="noreferrer">View Project <span aria-hidden="true">↗</span></a>
      </article>`).join("");
    setupProjectCarousel(grid);
  }

  function setupProjectCarousel(track) {
    const previous = document.querySelector(".carousel-previous");
    const next = document.querySelector(".carousel-next");
    const section = track.closest("#projects");
    const cards = Array.from(track.querySelectorAll(".project-card"));
    if (!previous || !next || !section || !cards.length) return;

    const copies = [];
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const hoverPreference = window.matchMedia("(hover: hover) and (pointer: fine)");
    const speed = 24;
    let loopDistance = 0;
    let hovered = false;
    let interacting = false;
    let frameId = 0;
    let lastTimestamp = 0;
    let resumeTimer = 0;

    const measureLoop = () => {
      loopDistance = copies[0].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    };
    const appendCopyGroup = () => cards.forEach((card) => {
      const copy = card.cloneNode(true);
      copy.classList.remove("reveal", "is-visible");
      copy.setAttribute("aria-hidden", "true");
      copy.setAttribute("inert", "");
      copy.querySelectorAll("a, button, [tabindex]").forEach((item) => { item.tabIndex = -1; });
      track.appendChild(copy);
      copies.push(copy);
    });
    const normalizeScroll = () => {
      if (loopDistance > 0 && track.scrollLeft >= loopDistance) {
        track.scrollLeft -= loopDistance;
      }
    };
    const isPaused = () => hovered || interacting || motionPreference.matches;
    const animate = (timestamp) => {
      frameId = 0;
      if (isPaused() || loopDistance <= 0) {
        lastTimestamp = 0;
        return;
      }
      if (lastTimestamp) {
        const elapsed = Math.min(timestamp - lastTimestamp, 40);
        track.scrollLeft += elapsed * speed / 1000;
        normalizeScroll();
      }
      lastTimestamp = timestamp;
      frameId = window.requestAnimationFrame(animate);
    };
    const updateAnimation = () => {
      track.classList.toggle("is-paused", isPaused());
      if (isPaused()) {
        lastTimestamp = 0;
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }
      } else if (!frameId) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    appendCopyGroup();
    measureLoop();
    while (track.scrollWidth - track.clientWidth < loopDistance) {
      appendCopyGroup();
    }
    const handleResize = () => {
      const progress = loopDistance > 0 ? (track.scrollLeft % loopDistance) / loopDistance : 0;
      measureLoop();
      while (track.scrollWidth - track.clientWidth < loopDistance) {
        appendCopyGroup();
      }
      track.scrollLeft = progress * loopDistance;
    };
    window.addEventListener("resize", handleResize);
    track.addEventListener("scroll", normalizeScroll, { passive: true });

    if (hoverPreference.matches) {
      section.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
        hovered = true;
        updateAnimation();
      });
      section.addEventListener("pointerleave", (event) => {
        if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
        hovered = false;
        updateAnimation();
      });
    }

    track.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "touch") return;
      interacting = true;
      window.clearTimeout(resumeTimer);
      updateAnimation();
    });
    const resumeAfterTouch = () => {
      if (!interacting) return;
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        interacting = false;
        updateAnimation();
      }, 180);
    };
    window.addEventListener("pointerup", resumeAfterTouch);
    window.addEventListener("pointercancel", resumeAfterTouch);
    if (motionPreference.addEventListener) {
      motionPreference.addEventListener("change", updateAnimation);
    } else {
      motionPreference.addListener(updateAnimation);
    }

    const move = (direction) => {
      const card = track.querySelector(".project-card");
      if (!card) return;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      if (direction < 0 && track.scrollLeft <= 1) track.scrollLeft = Math.max(0, loopDistance - 1);
      track.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: motionPreference.matches ? "auto" : "smooth" });
    };
    const moveAndResume = (direction) => {
      move(direction);
      if (!hovered) {
        interacting = true;
        updateAnimation();
        window.clearTimeout(resumeTimer);
        resumeTimer = window.setTimeout(() => {
          interacting = false;
          updateAnimation();
        }, 500);
      }
    };
    previous.disabled = false;
    next.disabled = false;
    previous.addEventListener("click", () => moveAndResume(-1));
    next.addEventListener("click", () => moveAndResume(1));
    updateAnimation();
  }

  function renderTimeline(items, targetId) {
    const target = document.getElementById(targetId);
    if (!target) return;
    target.innerHTML = (items || []).map((item) => `
      <article class="timeline-item reveal ${targetId === "education-list" ? "reveal--left" : "reveal--right"}">
        <span class="timeline-dot" aria-hidden="true"></span>
        <div class="timeline-topline"><span>${item.period}</span></div>
        <h3>${item.title}</h3>
        <p class="timeline-institution">${item.institution}</p>
        <p class="timeline-detail">${item.detail}</p>
      </article>`).join("");
  }

  function renderCertificates() {
    const grid = document.getElementById("certificate-grid");
    if (!grid) return;
    grid.innerHTML = (config.certificates || []).map((item) => `
      <article class="certificate-card reveal reveal--zoom">
        <div class="certificate-mark" aria-hidden="true">${item.mark || "✳"}</div>
        <div><p class="certificate-year">${item.year}</p><h3>${item.name}</h3><p>${item.issuer}</p></div>
        <span class="certificate-arrow" aria-hidden="true">↗</span>
      </article>`).join("");
  }

  function renderSocialLinks() {
    const socials = config.contact.social || [];
    document.querySelectorAll("[data-social]").forEach((container) => {
      container.innerHTML = socials.map((item) => `<a href="${safeUrl(item.url)}" target="_blank" rel="noreferrer" aria-label="${item.label}">${iconFor[item.name] || item.name}</a>`).join("");
    });
    const contactLinks = document.getElementById("contact-links");
    if (contactLinks) {
      const phone = config.contact.phone || "Your Phone Number";
      const phoneDigits = phone.replace(/\D/g, "");
      const links = [
        { label: "Email", value: config.contact.email, href: `mailto:${config.contact.email}` },
        { label: "Phone / WhatsApp", value: phone, href: phoneDigits.length >= 7 ? `https://wa.me/${phoneDigits}` : "#contact" },
        ...socials.map((item) => ({ label: item.label, value: item.label, href: safeUrl(item.url) }))
      ];
      contactLinks.innerHTML = links.map((item) => `<a class="reveal reveal--up" href="${item.href}" ${item.href.startsWith("http") ? 'target="_blank" rel="noreferrer"' : ""}><span>${item.label}</span><span>${item.value} <b aria-hidden="true">↗</b></span></a>`).join("");
    }
    const emailButton = document.querySelector("[data-link='email']");
    if (emailButton && config.contact.email) emailButton.href = `mailto:${config.contact.email}`;
    const github = socials.find((item) => item.name === "GitHub");
    const githubLink = document.querySelector("[data-link='github']");
    if (githubLink && github) githubLink.href = safeUrl(github.url);
  }

  function setupTheme() {
    const button = document.querySelector(".theme-toggle");
    const label = document.querySelector(".theme-label");
    let activeTheme = themes.includes(config.theme) ? config.theme : "light";
    try {
      const savedTheme = localStorage.getItem("portfolio-theme");
      if (themes.includes(savedTheme)) activeTheme = savedTheme;
    } catch (error) {
      console.warn("Preferensi tema tidak dapat disimpan di browser ini.", error);
    }
    function applyTheme(theme) {
      activeTheme = theme;
      document.documentElement.dataset.theme = theme;
      if (label) label.textContent = themeNames[theme];
      document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#151714" : theme === "colorful" ? "#fff8ef" : "#f7f7f4";
    }
    applyTheme(activeTheme);
    if (button) button.addEventListener("click", () => {
      const next = themes[(themes.indexOf(activeTheme) + 1) % themes.length];
      applyTheme(next);
      try {
        localStorage.setItem("portfolio-theme", next);
      } catch (error) {
        console.warn("Preferensi tema tidak dapat disimpan di browser ini.", error);
      }
    });
  }

  function setupNavigation() {
    const toggle = document.querySelector(".menu-toggle");
    const menu = document.querySelector(".nav-menu");
    const links = document.querySelectorAll(".nav-link");
    function closeMenu() {
      if (!toggle || !menu) return;
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation menu");
      menu.classList.remove("is-open");
      document.body.classList.remove("menu-open");
    }
    if (toggle && menu) {
      toggle.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
        menu.classList.toggle("is-open", open);
        document.body.classList.toggle("menu-open", open);
      });
      links.forEach((link) => link.addEventListener("click", closeMenu));
      document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeMenu(); });
    }
    const sections = document.querySelectorAll("main section[id]");
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`));
        });
      }, { rootMargin: "-35% 0px -55% 0px" });
      sections.forEach((section) => observer.observe(section));
    }
  }

  function setupWelcomeDialog() {
    const dialog = document.querySelector(".welcome-dialog");
    if (!dialog || typeof dialog.showModal !== "function") return;
    dialog.querySelectorAll("[data-welcome-close]").forEach((control) => {
      control.addEventListener("click", () => dialog.close());
    });
    dialog.showModal();
  }

  function setupTypewriter() {
    const title = document.querySelector(".hero-title");
    const output = document.querySelector("[data-typewriter]");
    const sizer = document.querySelector("[data-typewriter-sizer]");
    if (!title || !output || !sizer || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const phrases = [
      `Hello, I'm ${config.profile.name}.`,
      `I'm a ${config.profile.profession}.`,
      "I'm a Creative Designer.",
      "I Build Digital Experiences."
    ];
    sizer.textContent = phrases.reduce((longest, phrase) => phrase.length > longest.length ? phrase : longest, "");
    title.classList.add("is-typing");

    let phraseIndex = 0;
    let characterIndex = 0;
    let deleting = false;
    const typeNextCharacter = () => {
      const phrase = phrases[phraseIndex];
      output.textContent = phrase.slice(0, characterIndex);
      let delay = deleting ? 38 : 72;

      if (!deleting && characterIndex === phrase.length) {
        deleting = true;
        delay = 1500;
      } else if (deleting && characterIndex === 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        delay = 400;
      } else {
        characterIndex += deleting ? -1 : 1;
      }

      window.setTimeout(typeNextCharacter, delay);
    };
    typeNextCharacter();
  }

  function setupMotion() {
    const revealItems = document.querySelectorAll(".reveal");
    document.querySelectorAll(".reveal-stagger").forEach((group) => {
      Array.from(group.children).forEach((item, index) => {
        item.style.setProperty("--reveal-delay", `${Math.min(index, 6) * 85}ms`);
      });
    });
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      revealItems.forEach((item) => item.classList.add("is-visible"));
    } else {
      const observer = new IntersectionObserver((entries, currentObserver) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("is-visible", entry.isIntersecting);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });
      revealItems.forEach((item) => observer.observe(item));
    }
  }

  function setupBackToTop() {
    const button = document.querySelector(".back-to-top");
    if (!button) return;
    const updateVisibility = () => button.classList.toggle("is-visible", window.scrollY > 500);
    window.addEventListener("scroll", updateVisibility, { passive: true });
    updateVisibility();
    button.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  populateProfile();
  renderSkills();
  renderServices();
  renderProjects();
  renderTimeline(config.education, "education-list");
  renderTimeline(config.experience, "experience-list");
  renderCertificates();
  renderSocialLinks();
  setupTheme();
  setupNavigation();
  setupWelcomeDialog();
  setupTypewriter();
  setupBackToTop();
  const year = document.getElementById("current-year");
  if (year) year.textContent = new Date().getFullYear();
  setupMotion();
}());
