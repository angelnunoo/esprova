document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", () => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const createElement = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };

  /* ---------- Titular escalonado ---------- */
  const splitHeadline = (heading) => {
    let index = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
          return;
        }
        if (child.nodeType !== Node.TEXT_NODE) return;
        const fragment = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (!part.trim()) {
            fragment.append(" ");
            return;
          }
          const word = createElement("span", "word", part);
          word.style.setProperty("--i", index++);
          fragment.append(word);
        });
        child.replaceWith(fragment);
      });
    };
    walk(heading);
    heading.classList.add("split");
  };
  if (!reducedMotion) $$("[data-split]").forEach(splitHeadline);

  /* ---------- Cabecera, progreso de lectura, sección activa y línea de proceso ---------- */
  const header = $(".site-header");
  const progress = createElement("div", "scroll-progress");
  progress.setAttribute("aria-hidden", "true");
  document.body.prepend(progress);

  const sections = $$('.main-nav a[href^="#"]')
    .map((link) => ({ link, target: document.getElementById(link.hash.slice(1)) }))
    .filter((entry) => entry.target);
  const processList = $(".process-list");
  const processSteps = processList ? $$("li", processList) : [];
  let lastScroll = window.scrollY;
  let ticking = false;

  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    const viewport = window.innerHeight;
    const max = document.documentElement.scrollHeight - viewport;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;

    if (header) {
      header.classList.toggle("is-scrolled", y > 12);
      if (Math.abs(y - lastScroll) > 6) {
        header.classList.toggle("is-hidden", y > lastScroll && y > 220);
        lastScroll = y;
      }
    }

    let current = null;
    let currentTop = -Infinity;
    sections.forEach((entry) => {
      const top = entry.target.getBoundingClientRect().top;
      const tiedWithHash = top === currentTop && entry.link.hash === window.location.hash;
      if (top <= viewport * 0.4 && (top > currentTop || tiedWithHash)) {
        current = entry;
        currentTop = top;
      }
    });
    sections.forEach((entry) => {
      if (entry === current) entry.link.setAttribute("aria-current", "location");
      else entry.link.removeAttribute("aria-current");
    });

    if (processList && !reducedMotion) {
      const rect = processList.getBoundingClientRect();
      const amount = max - y < 4 ? 1 : Math.min(Math.max((viewport * 0.85 - rect.top) / (viewport * 0.45), 0), 1);
      processList.style.setProperty("--progress", amount.toFixed(3));
      processSteps.forEach((step, i) => {
        step.classList.toggle("is-reached", amount >= i / processSteps.length + 0.02);
      });
    } else {
      processSteps.forEach((step) => step.classList.add("is-reached"));
    }
  };
  const requestScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(onScroll);
  };
  window.addEventListener("scroll", requestScroll, { passive: true });
  window.addEventListener("resize", requestScroll);
  window.addEventListener("hashchange", requestScroll);
  onScroll();

  /* ---------- Aparición al hacer scroll y contador de precio ---------- */
  if (!reducedMotion && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        target.classList.add("is-visible");
        const delay = parseFloat(target.style.getPropertyValue("--delay")) || 0;
        window.setTimeout(() => target.classList.remove("reveal", "is-visible"), delay + 1000);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    $$("[data-reveal]").forEach((element) => {
      const siblings = $$(":scope > [data-reveal]", element.parentElement);
      element.style.setProperty("--delay", `${(siblings.indexOf(element) % 4) * 90}ms`);
      element.classList.add("reveal");
      observer.observe(element);
    });

    $$("[data-count]").forEach((element) => {
      const end = Number(element.dataset.count);
      const finalText = element.textContent;
      const visual = createElement("span", "", finalText);
      visual.setAttribute("aria-hidden", "true");
      element.replaceChildren(visual, createElement("span", "sr-only", finalText));
      const counter = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        counter.disconnect();
        let start;
        const step = (now) => {
          start ??= now;
          const t = Math.min((now - start) / 1400, 1);
          visual.textContent = `${Math.round(end * (1 - (1 - t) ** 3))} €`;
          if (t < 1) window.requestAnimationFrame(step);
        };
        window.requestAnimationFrame(step);
      }, { threshold: 0.8 });
      counter.observe(element);
    });
  }

  /* ---------- Portada: inclinación del escenario y escaparate guiado por el scroll ---------- */
  const stage = $("[data-tilt]");
  const showcase = $(".showcase");
  if (!reducedMotion && (stage || showcase)) {
    const showSteps = showcase ? $$(".show-step", showcase) : [];
    const shots = [];
    const dots = [];
    if (showSteps.length) {
      const device = createElement("li", "show-device");
      device.setAttribute("aria-hidden", "true");
      const phone = createElement("div", "device-phone");
      const rail = createElement("div", "device-dots");
      showSteps.forEach((step) => {
        const shot = $(".scr", step).cloneNode(true);
        const dot = createElement("i");
        phone.append(shot);
        rail.append(dot);
        shots.push(shot);
        dots.push(dot);
      });
      device.append(phone, rail);
      showcase.append(device);
      showcase.classList.add("is-live");
    }

    let queued = false;
    const paint = () => {
      queued = false;
      const viewport = window.innerHeight;
      if (stage) {
        const top = stage.getBoundingClientRect().top;
        const tilt = Math.min(Math.max((top - viewport * 0.2) / (viewport * 0.7), 0), 1);
        stage.style.setProperty("--tilt", tilt.toFixed(3));
      }
      if (!showSteps.length) return;
      let active = 0;
      let best = Infinity;
      showSteps.forEach((step, i) => {
        const rect = step.getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height / 2 - viewport / 2);
        if (distance < best) {
          best = distance;
          active = i;
        }
      });
      showSteps.forEach((step, i) => {
        step.classList.toggle("is-active", i === active);
        shots[i].classList.toggle("is-active", i === active);
        shots[i].classList.toggle("is-past", i < active);
        dots[i].classList.toggle("is-active", i === active);
      });
      showcase.dataset.theme = active < 2 ? "bar" : "barber";
    };
    const queue = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(paint);
    };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    paint();
  }

  /* ---------- Efectos de puntero (solo ratón o trackpad) ---------- */
  if (finePointer && !reducedMotion) {
    $$("[data-spot]").forEach((card) => {
      card.classList.add("spot");
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        card.style.setProperty("--my", `${event.clientY - rect.top}px`);
      });
    });

    $$("[data-magnetic]").forEach((button) => {
      button.addEventListener("pointermove", (event) => {
        const rect = button.getBoundingClientRect();
        const x = (event.clientX - rect.left - rect.width / 2) * 0.14;
        const y = (event.clientY - rect.top - rect.height / 2) * 0.22;
        button.style.translate = `${x}px ${y}px`;
      });
      button.addEventListener("pointerleave", () => { button.style.translate = ""; });
    });

    $$("[data-parallax]").forEach((area) => {
      area.addEventListener("pointermove", (event) => {
        const rect = area.getBoundingClientRect();
        area.style.setProperty("--px", ((event.clientX - rect.left) / rect.width - 0.5).toFixed(3));
        area.style.setProperty("--py", ((event.clientY - rect.top) / rect.height - 0.5).toFixed(3));
      });
      area.addEventListener("pointerleave", () => {
        area.style.setProperty("--px", 0);
        area.style.setProperty("--py", 0);
      });
    });
  }

  /* ---------- Botón para pausar las animaciones continuas ---------- */
  if (!reducedMotion) {
    const toggle = createElement("button", "motion-toggle");
    toggle.type = "button";
    const setPaused = (paused) => {
      document.documentElement.classList.toggle("motion-paused", paused);
      toggle.textContent = paused ? "▶" : "❚❚";
      toggle.setAttribute("aria-label", paused ? "Reanudar animaciones" : "Pausar animaciones");
      toggle.title = toggle.getAttribute("aria-label");
    };
    setPaused(false);
    toggle.addEventListener("click", () => {
      setPaused(!document.documentElement.classList.contains("motion-paused"));
    });
    document.body.append(toggle);
  }

  /* ---------- Abierto ahora (según el horario publicado en la página) ---------- */
  const hoursList = $(".hours-list");
  const statusSlots = $$("[data-open-status]");
  if (hoursList && statusSlots.length) {
    const rows = $$("[data-days]", hoursList);
    const schedule = {};
    rows.forEach((row) => {
      row.dataset.days.split(",").forEach((day) => {
        schedule[day] = { row, open: row.dataset.open, close: row.dataset.close };
      });
    });
    const toMinutes = (time) => {
      const [hours, minutes] = time.split(":").map(Number);
      return hours * 60 + minutes;
    };
    const dayNames = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Madrid", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    });

    const updateStatus = () => {
      const parts = Object.fromEntries(formatter.formatToParts(new Date()).map((p) => [p.type, p.value]));
      const day = weekdays.indexOf(parts.weekday);
      const now = Number(parts.hour) * 60 + Number(parts.minute);
      const today = schedule[day];
      const isOpen = Boolean(today?.open) && now >= toMinutes(today.open) && now < toMinutes(today.close);
      let text = "";
      if (isOpen) {
        text = `Abierto ahora · hasta las ${today.close}`;
      } else {
        for (let offset = 0; offset <= 7; offset += 1) {
          const nextDay = (day + offset) % 7;
          const next = schedule[nextDay];
          if (!next?.open || (offset === 0 && now >= toMinutes(next.open))) continue;
          const when = offset === 0 ? "hoy" : offset === 1 ? "mañana" : `el ${dayNames[nextDay]}`;
          text = `Cerrado ahora · abre ${when} a las ${next.open}`;
          break;
        }
      }
      rows.forEach((row) => row.classList.toggle("is-today", row === today?.row));
      statusSlots.forEach((slot) => {
        slot.textContent = text;
        slot.classList.toggle("is-open", isOpen);
        slot.hidden = false;
      });
    };
    updateStatus();
    window.setInterval(updateStatus, 60000);
  }

  /* ---------- Filtros de la carta ---------- */
  const filterButtons = $$("[data-filter]");
  const menuItems = $$(".menu-item[data-category]");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      filterButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });

      const before = new Map();
      menuItems.forEach((item) => {
        if (!item.hidden) before.set(item, item.getBoundingClientRect());
        item.classList.remove("reveal", "is-visible");
        item.getAnimations?.().forEach((animation) => animation.cancel());
      });
      menuItems.forEach((item) => {
        item.hidden = filter !== "all" && item.dataset.category !== filter;
      });
      if (reducedMotion || !Element.prototype.animate) return;

      let entering = 0;
      menuItems.filter((item) => !item.hidden).forEach((item) => {
        const old = before.get(item);
        if (old) {
          const rect = item.getBoundingClientRect();
          item.animate(
            [{ transform: `translate(${old.left - rect.left}px, ${old.top - rect.top}px)` }, { transform: "none" }],
            { duration: 450, easing: "cubic-bezier(.2,.8,.2,1)" },
          );
        } else {
          item.animate(
            [{ opacity: 0, transform: "translateY(18px) scale(.96)" }, { opacity: 1, transform: "none" }],
            { duration: 420, delay: entering++ * 70, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" },
          );
        }
      });
    });
  });

  /* ---------- Solicitud de cita simulada ---------- */
  const bookingForm = $("#booking-form");
  if (!bookingForm) return;

  const dateInput = bookingForm.querySelector("#booking-date");
  const message = bookingForm.querySelector("#booking-message");
  const summary = bookingForm.querySelector("#booking-summary");
  const serviceInput = bookingForm.querySelector("#booking-service");
  const timeInput = bookingForm.querySelector("#booking-time");
  const allTimeSlots = Array.from(timeInput.options).slice(1).map((option) => option.value);

  const localDateString = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  dateInput.min = localDateString(new Date());

  const getClosedDayMessage = (dateValue) => {
    if (!dateValue) return "";
    const [year, month, day] = dateValue.split("-").map(Number);
    const dayOfWeek = new Date(year, month - 1, day).getDay();
    if (dayOfWeek === 0 || dayOfWeek === 1) {
      return "Estudio Nueve cierra los domingos y lunes. Elige otro día.";
    }
    return "";
  };

  const updateTimeSlots = (dateValue) => {
    const [year, month, day] = dateValue.split("-").map(Number);
    const isSaturday = dateValue && new Date(year, month - 1, day).getDay() === 6;
    const availableSlots = isSaturday ? allTimeSlots.filter((time) => time <= "13:00") : allTimeSlots;
    const selectedTime = timeInput.value;
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Elige una hora";
    timeInput.replaceChildren(placeholder);
    availableSlots.forEach((time) => {
      const option = document.createElement("option");
      option.value = time;
      option.textContent = time;
      timeInput.append(option);
    });
    if (availableSlots.includes(selectedTime)) timeInput.value = selectedTime;
  };

  /* Indicador de pasos: servicio, fecha y hora */
  const steps = createElement("ol", "booking-steps");
  steps.setAttribute("aria-label", "Progreso de la solicitud");
  const stepItems = ["Servicio", "Fecha", "Hora"].map((label) => {
    const item = createElement("li");
    item.append(createElement("span", "", label), createElement("span", "sr-only"));
    steps.append(item);
    return item;
  });
  bookingForm.prepend(steps);

  const updateSteps = () => {
    const date = dateInput.value;
    const done = [
      Boolean(serviceInput.value),
      Boolean(date) && date >= localDateString(new Date()) && !getClosedDayMessage(date),
      Boolean(timeInput.value),
    ];
    const current = done.indexOf(false);
    stepItems.forEach((item, i) => {
      item.classList.toggle("is-done", done[i]);
      item.classList.toggle("is-current", i === current);
      item.lastChild.textContent = done[i] ? ": completado" : ": pendiente";
    });
    steps.style.setProperty("--done", done.filter(Boolean).length / done.length);
  };

  const showError = (text) => {
    message.textContent = text;
    message.classList.add("is-error");
    summary.hidden = true;
    if (!reducedMotion && message.animate) {
      message.animate(
        [0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 380 },
      );
    }
  };

  [serviceInput, timeInput].forEach((input) => {
    input.addEventListener("change", () => {
      summary.hidden = true;
      updateSteps();
    });
  });

  dateInput.addEventListener("change", () => {
    summary.hidden = true;
    updateTimeSlots(dateInput.value);
    const closedMessage = getClosedDayMessage(dateInput.value);
    const isPast = dateInput.value && dateInput.value < localDateString(new Date());
    message.textContent = isPast ? "Elige una fecha de hoy o posterior." : closedMessage;
    message.classList.toggle("is-error", Boolean(message.textContent));
    updateSteps();
  });

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const today = localDateString(new Date());
    if (!serviceInput.value || !dateInput.value || !timeInput.value) {
      showError("Completa servicio, fecha y hora para ver el resumen.");
      return;
    }
    if (dateInput.value < today) {
      showError("La fecha no puede estar en el pasado.");
      return;
    }
    const closedMessage = getClosedDayMessage(dateInput.value);
    if (closedMessage) {
      showError(closedMessage);
      return;
    }
    const now = new Date();
    const nowTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    if (dateInput.value === today && timeInput.value <= nowTime) {
      showError("Esa hora ya ha pasado. Elige una hora posterior.");
      return;
    }

    const [year, month, day] = dateInput.value.split("-").map(Number);
    const formattedDate = new Intl.DateTimeFormat("es-ES", {
      dateStyle: "long",
    }).format(new Date(year, month - 1, day));
    message.textContent = "";
    message.classList.remove("is-error");
    summary.replaceChildren();
    const stamp = createElement("span", "summary-stamp", "Demo");
    stamp.setAttribute("aria-hidden", "true");
    const lines = [
      createElement("h3", "", "Resumen de ejemplo"),
      createElement("p", "", `Servicio: ${serviceInput.value}`),
      createElement("p", "", `Fecha: ${formattedDate}`),
      createElement("p", "", `Hora: ${timeInput.value}`),
      createElement("p", "", "Solicitud simulada: no se ha enviado ni confirmado ninguna reserva."),
    ];
    lines.forEach((element, i) => element.style.setProperty("--i", i));
    summary.append(stamp, ...lines);
    summary.hidden = false;
    summary.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
  });

  /* Atajo: elegir un servicio desde la lista de tarifas */
  $$("[data-service]").forEach((row) => {
    const pick = createElement("button", "pick-service", "Elegir");
    pick.type = "button";
    pick.setAttribute("aria-label", `Elegir ${row.dataset.service}`);
    pick.addEventListener("click", () => {
      const option = Array.from(serviceInput.options).find((o) => o.value.startsWith(`${row.dataset.service} —`));
      if (!option) return;
      serviceInput.value = option.value;
      serviceInput.dispatchEvent(new Event("change"));
      $("#cita").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
      serviceInput.focus({ preventScroll: true });
    });
    row.append(pick);
  });

  updateSteps();
});
