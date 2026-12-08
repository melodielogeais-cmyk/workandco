(() => {
  const section = document.querySelector(".cinema-scroll");
  const root = document.documentElement;
  const header = document.getElementById("top-bar");
  const panelLieu = document.querySelector(".panel-lieu");
  const panelCommu = document.querySelector(".panel-communaute");
  const heroSub = document.querySelector(".hero-sub");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const sightsTrack = document.querySelector(".sights-track");
  const sightsControls = document.querySelector(".sights-controls");
  const originalCards = Array.from(document.querySelectorAll(".sight-card"));

  let targetMouseX = 0, targetMouseY = 0, mouseX = 0, mouseY = 0;
  let targetScroll = 0, smoothScroll = 0, initialized = false, rafPending = false;
  let sightCards = [];
  const originalCount = originalCards.length;
  let activeSight = originalCount;

  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const smoothstep = (e0, e1, v) => { const x = clamp((v - e0) / (e1 - e0)); return x * x * (3 - 2 * x); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const segmentInOut = (s, a, b, c, d) => {
    const enter = smoothstep(a, b, s), exit = smoothstep(c, d, s);
    return { enter, exit, active: enter * (1 - exit) };
  };
  const getScrollDistance = () => clamp(-section.getBoundingClientRect().top, 0, section.offsetHeight - window.innerHeight);
  const setVar = (name, value) => root.style.setProperty(name, String(value));

  function update() {
    rafPending = false;
    targetScroll = getScrollDistance();
    if (!initialized || reduceMotion.matches) { smoothScroll = targetScroll; initialized = true; }
    else smoothScroll = lerp(smoothScroll, targetScroll, 0.14);
    if (Math.abs(smoothScroll - targetScroll) < 0.08) smoothScroll = targetScroll;

    mouseX = lerp(mouseX, targetMouseX, 0.12);
    mouseY = lerp(mouseY, targetMouseY, 0.12);

    const s = smoothScroll;
    // 1. Les quais et le titre
    const introExit = smoothstep(90, 650, s);
    const progress = clamp(s / 1500);
    // 2. La porte arrive au premier plan, puis s'ouvre
    const doorIn = smoothstep(450, 1000, s);
    const doorOpen = smoothstep(1000, 1450, s);
    const doorZoom = Math.pow(smoothstep(1250, 1850, s), 1.6);
    const doorGone = smoothstep(1850, 1950, s);
    // 3. L'intérieur, puis la communauté, puis les formules
    const inside = smoothstep(1850, 1950, s);
    const forward = smoothstep(1850, 2700, s);
    // La porte zoome jusqu'à ce que son ouverture couvre l'écran. L'intérieur vu par la porte est placé
    // pour tomber exactement sur l'image plein écran à la fin du zoom : on entre dans la salle sans à-coup.
    const h = Math.max(620, window.innerHeight), w = window.innerWidth;
    const boxH = 1.12 * h, boxW = boxH * (1371 / 1147);
    const boxLeft = w / 2 - boxW / 2, boxTop = 1.04 * h - boxH;
    const ox = w / 2, oy = boxTop + 0.64 * boxH;
    const zEnd = Math.max((w / 2) / (0.2399 * boxW), oy / ((0.64 - 0.4185) * boxH)) * 1.06;
    const Z = 1 + doorZoom * (zEnd - 1);
    const rx = -0.03 * w, ry = -0.03 * h, rw = 1.06 * w, rh = 1.06 * h;
    setVar("--di-left", `${(ox + (rx - ox) / zEnd - boxLeft).toFixed(2)}px`);
    setVar("--di-top", `${(oy + (ry - oy) / zEnd - boxTop).toFixed(2)}px`);
    setVar("--di-width", `${(rw / zEnd).toFixed(2)}px`);
    setVar("--di-height", `${(rh / zEnd).toFixed(2)}px`);
    const lieu = segmentInOut(s, 1980, 2250, 2550, 2750);
    const commu = segmentInOut(s, 2850, 3100, 3400, 3600);
    const blurInside = smoothstep(2750, 3100, s);
    const sightsEnter = Math.pow(smoothstep(3600, 4200, s), 1.55);
    const controlsEnter = smoothstep(4000, 4300, s);

    setVar("--mx", (reduceMotion.matches ? 0 : mouseX).toFixed(4));
    setVar("--my", (reduceMotion.matches ? 0 : mouseY).toFixed(4));

    setVar("--back-scale", (1 + progress * 0.14 + doorIn * 0.1).toFixed(4));
    setVar("--back-y", `${progress * -40}px`);
    setVar("--back-blur", `${(doorIn * 10).toFixed(2)}px`);
    setVar("--back-bright", (1 - doorIn * 0.35).toFixed(3));
    setVar("--sky-blur", `${(doorIn * 12).toFixed(2)}px`);
    setVar("--sky-bright", (1 - doorIn * 0.35).toFixed(3));

    setVar("--title-y", `${introExit * -210}px`);
    setVar("--title-scale", (1 - introExit * 0.08).toFixed(4));
    setVar("--title-opacity", (1 - introExit).toFixed(3));

    setVar("--bridge-y", `${progress * -74 + doorIn * 260}px`);
    setVar("--bridge-scale", (1.02 + progress * 0.23 + doorIn * 0.3).toFixed(4));
    setVar("--bridge-blur", `${(doorIn * 6).toFixed(2)}px`);

    setVar("--door-opacity", (smoothstep(450, 700, s) * (1 - doorGone)).toFixed(3));
    setVar("--door-y", `${(1 - doorIn) * 70}vh`);
    setVar("--door-scale", (0.62 + doorIn * 0.38).toFixed(4));
    setVar("--leaf-angle", `${(doorOpen * 80).toFixed(2)}deg`);
    setVar("--door-zoom", Z.toFixed(4));
    setVar("--inside-door-bright", (0.35 + doorOpen * 0.65).toFixed(3));
    setVar("--glow", (doorIn * (1 - doorOpen) * 0.9).toFixed(3));

    setVar("--inside-opacity", inside.toFixed(3));
    setVar("--inside-scale", (1 + forward * 0.08 + blurInside * 0.04).toFixed(4));
    setVar("--inside-blur", `${(blurInside * 12).toFixed(2)}px`);
    setVar("--inside-bright", (1 - blurInside * 0.3).toFixed(3));
    setVar("--shade", clamp(lieu.active + blurInside).toFixed(3));

    setVar("--intro-y", `${introExit * 90}px`);
    setVar("--intro-opacity", (1 - introExit).toFixed(3));
    setVar("--p2-opacity", (lieu.active * (1 - lieu.exit)).toFixed(3));
    setVar("--p2-y", `${-lieu.exit * 86 + (1 - lieu.enter) * 58}px`);
    setVar("--p3-opacity", (commu.active * (1 - commu.exit)).toFixed(3));
    panelLieu.classList.toggle("live", lieu.active * (1 - lieu.exit) > 0.5);
    panelCommu.classList.toggle("live", commu.active * (1 - commu.exit) > 0.5);
    heroSub.classList.toggle("live", introExit < 0.5);
    setVar("--p3-y", `${-commu.exit * 86 + (1 - commu.enter) * 58}px`);

    setVar("--sights-x", `${(1 - sightsEnter) * 420}vw`);
    setVar("--sights-vis", sightsEnter > 0.01 ? "visible" : "hidden");
    setVar("--ctrl-opacity", controlsEnter.toFixed(3));
    sightsControls.classList.toggle("is-ready", controlsEnter > 0.98);

    header.classList.toggle("solid", section.getBoundingClientRect().bottom < window.innerHeight * 0.5);

    if (Math.abs(smoothScroll - targetScroll) > 0.08 || Math.abs(mouseX - targetMouseX) > 0.001 || Math.abs(mouseY - targetMouseY) > 0.001) requestTick();
  }

  function requestTick() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(update);
  }

  // Carrousel des formules, en boucle (3 copies des cartes)
  function updateSightSlider() {
    if (!sightCards.length) return;
    const cardWidth = sightCards[0].offsetWidth;
    const gap = parseFloat(getComputedStyle(sightsTrack).columnGap || "0") || 0;
    setVar("--sights-shift", `${-(cardWidth + gap) * activeSight}px`);
    sightCards.forEach((card, i) => card.classList.toggle("is-active", i === activeSight));
  }
  function jumpSightSlider(i) {
    sightsTrack.classList.add("is-jumping");
    activeSight = i;
    updateSightSlider();
    requestAnimationFrame(() => requestAnimationFrame(() => sightsTrack.classList.remove("is-jumping")));
  }
  function normalizeSightSlider() {
    if (activeSight >= originalCount * 2) jumpSightSlider(activeSight - originalCount);
    else if (activeSight < originalCount) jumpSightSlider(activeSight + originalCount);
  }
  function setupSightSlider() {
    sightsTrack.replaceChildren();
    for (let setIndex = 0; setIndex < 3; setIndex++) {
      originalCards.forEach((card, cardIndex) => {
        const clone = card.cloneNode(true);
        clone.dataset.sightIndex = setIndex * originalCount + cardIndex;
        if (setIndex !== 1) clone.setAttribute("aria-hidden", "true");
        sightsTrack.appendChild(clone);
      });
    }
    sightCards = Array.from(sightsTrack.children);
    activeSight = originalCount;
    sightCards.forEach((card) => {
      const select = () => { activeSight = Number(card.dataset.sightIndex); updateSightSlider(); };
      card.addEventListener("click", select);
      card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(); } });
    });
    sightsTrack.addEventListener("transitionend", (e) => { if (e.target === sightsTrack) normalizeSightSlider(); });
    updateSightSlider();
  }

  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", () => { updateSightSlider(); requestTick(); });
  window.addEventListener("pointermove", (e) => {
    targetMouseX = e.clientX / window.innerWidth - 0.5;
    targetMouseY = e.clientY / window.innerHeight - 0.5;
    requestTick();
  }, { passive: true });
  document.querySelector(".sight-prev").addEventListener("click", () => { activeSight -= 1; updateSightSlider(); });
  document.querySelector(".sight-next").addEventListener("click", () => { activeSight += 1; updateSightSlider(); });

  setupSightSlider();
  requestTick();

  // Formulaire de journée d'essai
  const situation = document.getElementById("situation");
  const tailleField = document.getElementById("taille-field");
  situation.addEventListener("change", () => { tailleField.hidden = situation.value !== "entreprise"; });
  const form = document.getElementById("trial-form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const ids = ["prenom", "nom", "email", "tel", "espace", "date", "situation"];
    const missing = ids.filter((id) => !document.getElementById(id).value.trim());
    const err = document.getElementById("form-error");
    if (missing.length) { err.hidden = false; document.getElementById(missing[0]).focus(); return; }
    err.hidden = true;
    const esc = (v) => v.replace(/[<>&"]/g, "");
    const prenom = esc(document.getElementById("prenom").value.trim());
    const espace = esc(document.getElementById("espace").value);
    const d = new Date(document.getElementById("date").value + "T09:00");
    const jour = isNaN(d) ? "bientôt" : d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    const equipe = situation.value === "entreprise" ? "<p>Comme vous venez en équipe, nous vous appellerons pour préparer votre visite.</p>" : "";
    form.innerHTML = `<div class="done" role="status"><h3>À ${jour}, ${prenom} !</h3><p>On vous attend à 9h à notre espace de ${espace}. L'e-mail de confirmation avec l'accès et le code Wi-Fi est en route.</p>${equipe}<p class="fine">Confirmation d'exemple : sur cette maquette, aucune donnée n'est envoyée.</p></div>`;
  });

  document.getElementById("guide-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = document.getElementById("guide-email").value.trim();
    const msg = document.getElementById("guide-msg");
    const dl = document.getElementById("guide-download");
    msg.hidden = false;
    if (/.+@.+\..+/.test(v)) {
      msg.textContent = "Merci ! Votre guide est prêt. Il vous sera aussi envoyé par e-mail (exemple : rien n'est envoyé sur cette maquette).";
      dl.hidden = false;
      dl.click();
    } else {
      msg.textContent = "Entrez une adresse e-mail valide pour recevoir le guide.";
      dl.hidden = true;
    }
  });
})();
