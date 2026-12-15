(() => {
  const RULE_FADE = 80;
  const rule = document.querySelector(".rule");

  document.getElementById("year").textContent = new Date().getFullYear();

  // start the load animation once fonts are in and the page has painted.
  // the timeout is a fallback in case a font hangs
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.documentElement.classList.add("ready");
    }));
  };
  document.fonts.ready.then(start);
  setTimeout(start, 1500);

  // GitHub Pages serves folders as /about/, links say /about
  const here = location.pathname.replace(/\/+$/, "") || "/";
  document.querySelectorAll(".tab").forEach((tab) => {
    if (tab.getAttribute("href") === here) tab.setAttribute("aria-current", "page");
  });

  const updateRule = () => {
    const progress = Math.min(1, Math.max(0, window.scrollY / RULE_FADE));
    rule.style.setProperty("--scrolled", progress);
  };

  window.addEventListener("scroll", updateRule, { passive: true });
  updateRule();

  setUpMenu();
  setUpMinimap();

  // contact page: copy the email and say so for a moment
  document.querySelectorAll(".copy").forEach((button) => {
    const label = button.textContent;
    let timer = 0;
    button.addEventListener("click", async () => {
      try {
        await copyText(button.dataset.copy);
        button.textContent = "Copied To Clipboard";
      } catch {
        button.textContent = "Couldn't copy";
      }
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = label; }, 2000);
    });
  });
})();

// the clipboard API only works on https and localhost, so anywhere else
// (like a phone on the local network) it falls back to the older copy command
async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {}
  }

  const focused = document.activeElement;
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  // 16px stops iOS zooming in when it gets selected
  field.style.cssText = "position: fixed; top: 0; left: 0; opacity: 0; font-size: 16px;";
  document.body.append(field);
  field.select();
  field.setSelectionRange(0, text.length);
  const copied = document.execCommand("copy");
  field.remove();
  focused?.focus();
  if (!copied) throw new Error("copy failed");
}

// on phones the tabs don't fit in one row, so they hide behind a Menu button.
// the CSS decides when the button shows; this opens and closes it
function setUpMenu() {
  // the slide takes longer the taller the list is, within these limits
  const MIN_DURATION = 240;
  const MAX_DURATION = 480;
  const CLOSE_DELAY = 120;

  const header = document.querySelector(".header");
  const nav = header.querySelector(".nav");
  const list = nav.querySelector(".list");
  const items = list.querySelectorAll("li");

  list.id = "nav-list";
  items.forEach((item, i) => {
    item.style.setProperty("--n", i + 1);
    item.style.setProperty("--total", items.length);
  });

  const button = document.createElement("button");
  button.className = "menu-toggle";
  button.type = "button";
  button.setAttribute("aria-controls", list.id);
  button.setAttribute("aria-expanded", "false");
  button.innerHTML = '<span>Menu</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
  const label = button.firstElementChild;
  nav.prepend(button);

  const scrim = document.createElement("div");
  scrim.className = "menu-scrim";
  scrim.setAttribute("aria-hidden", "true");
  header.append(scrim);

  let open = false;
  let openWidth = 0;

  const setOpen = (next) => {
    if (next === open) return;
    open = next;
    button.setAttribute("aria-expanded", open);
    label.textContent = open ? "Close" : "Menu";

    if (open) {
      // full height, or down to the bottom of the screen and it scrolls
      const natural = list.scrollHeight;
      const available = window.innerHeight - header.getBoundingClientRect().bottom;
      const duration = Math.round(Math.min(MAX_DURATION, Math.max(MIN_DURATION, natural / 2)));
      header.style.setProperty("--panel-height", `${Math.min(natural, available)}px`);
      header.style.setProperty("--panel-duration", `${duration}ms`);
      header.style.setProperty("--panel-delay", "0ms");
      header.toggleAttribute("data-menu-tall", natural > available);
      header.dataset.menu = "open";
      openWidth = window.innerWidth;
    } else {
      header.style.setProperty("--panel-height", "0px");
      header.style.setProperty("--panel-delay", `${CLOSE_DELAY}ms`);
      header.dataset.menu = "closing";
    }
  };

  button.addEventListener("click", () => setOpen(!open));
  scrim.addEventListener("click", () => setOpen(false));

  // tabbing out of the menu closes it
  nav.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) {
      setOpen(false);
      button.focus();
    }
  });

  window.addEventListener("scroll", () => setOpen(false), { passive: true });

  // phones fire resize when the address bar hides, so only a width change closes it
  window.addEventListener("resize", () => {
    if (open && window.innerWidth !== openWidth) setOpen(false);
  });
}

// lists the page's sections in .minimap. the highlight slides from one label
// to the next as you read through a section, and the labels grow and shrink with it
function setUpMinimap() {
  const nav = document.querySelector(".minimap");
  const targets = Array.from(document.querySelectorAll(".doc-content .section[id]"));
  if (!nav || !targets.length) return;

  const clamp = (value) => Math.min(1, Math.max(0, value));
  const lerp = (from, to, t) => from + (to - from) * t;

  const track = document.createElement("div");
  track.className = "minimap-track";
  const highlight = document.createElement("div");
  highlight.className = "minimap-highlight";
  highlight.setAttribute("aria-hidden", "true");
  const list = document.createElement("ol");
  list.className = "minimap-list";

  const items = targets.map((section, i) => {
    const item = document.createElement("li");
    item.className = "minimap-item";
    item.style.setProperty("--e", i === 0 ? 1 : 0);
    const link = document.createElement("a");
    link.className = "minimap-link";
    link.href = `#${section.id}`;
    link.textContent = section.querySelector("h2")?.textContent ?? section.id;
    item.append(link);
    list.append(item);
    return item;
  });

  track.append(highlight, list);
  nav.append(track);

  let frame = 0;
  let current = -1;

  // which section is being read, and how far through it you are (0 to 1)
  const progress = () => {
    const readLine = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const stops = targets.map((el) => el.getBoundingClientRect().top + scrollY - readLine);

    // sections near the bottom may never reach the read line, so spread them
    // over the last stretch of scrolling and each one still gets a turn
    const firstUnreachable = stops.findIndex((stop) => stop > maxScroll);
    if (firstUnreachable > 0) {
      const from = stops[firstUnreachable - 1];
      const count = stops.length - firstUnreachable;
      for (let k = firstUnreachable; k < stops.length; k++) {
        stops[k] = lerp(from, maxScroll, (k - firstUnreachable + 1) / count);
      }
    }

    let index = 0;
    for (let k = 0; k < stops.length; k++) if (scrollY >= stops[k] - 1) index = k;
    if (index === stops.length - 1) return { index, t: 0 };
    return { index, t: clamp((scrollY - stops[index]) / (stops[index + 1] - stops[index])) };
  };

  const update = () => {
    frame = 0;
    const { index, t } = progress();

    items.forEach((item, k) => {
      const emphasis = k === index ? 1 - t : k === index + 1 ? t : 0;
      item.style.setProperty("--e", emphasis.toFixed(4));
    });

    // measured after the sizes change so the highlight lines up with the new labels.
    // the list is a column on wide screens and a row on narrow ones, so move on both axes
    const a = items[index];
    const b = items[index + 1] ?? a;
    const x = lerp(a.offsetLeft, b.offsetLeft, t);
    highlight.style.transform = `translate(${x}px, ${lerp(a.offsetTop, b.offsetTop, t)}px)`;
    highlight.style.width = `${lerp(a.offsetWidth, b.offsetWidth, t)}px`;
    highlight.style.height = `${lerp(a.offsetHeight, b.offsetHeight, t)}px`;
    highlight.style.opacity = "1";

    const active = t > 0.5 ? index + 1 : index;
    if (active !== current) {
      items[current]?.firstElementChild.removeAttribute("aria-current");
      items[active]?.firstElementChild.setAttribute("aria-current", "location");
      current = active;
    }

    // in the row, keep the highlight roughly centered when the labels don't all fit
    if (nav.scrollWidth > nav.clientWidth) {
      const width = parseFloat(highlight.style.width);
      nav.scrollLeft = track.offsetLeft + x + width / 2 - nav.clientWidth / 2;
    }
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  update();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  // fonts or late content can move the sections
  new ResizeObserver(schedule).observe(document.body);
}
