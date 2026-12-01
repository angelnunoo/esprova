document.addEventListener("DOMContentLoaded", () => {
  const filterButtons = document.querySelectorAll("[data-filter]");
  const menuItems = document.querySelectorAll(".menu-item[data-category]");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      filterButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      menuItems.forEach((item) => {
        item.hidden = filter !== "all" && item.dataset.category !== filter;
      });
    });
  });

  const bookingForm = document.querySelector("#booking-form");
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

  dateInput.addEventListener("change", () => {
    summary.hidden = true;
    updateTimeSlots(dateInput.value);
    const closedMessage = getClosedDayMessage(dateInput.value);
    const isPast = dateInput.value && dateInput.value < localDateString(new Date());
    message.textContent = isPast ? "Elige una fecha de hoy o posterior." : closedMessage;
    message.classList.toggle("is-error", Boolean(message.textContent));
  });

  bookingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const today = localDateString(new Date());
    if (!serviceInput.value || !dateInput.value || !timeInput.value) {
      message.textContent = "Completa servicio, fecha y hora para ver el resumen.";
      message.classList.add("is-error");
      summary.hidden = true;
      return;
    }
    if (dateInput.value < today) {
      message.textContent = "La fecha no puede estar en el pasado.";
      message.classList.add("is-error");
      summary.hidden = true;
      return;
    }
    const closedMessage = getClosedDayMessage(dateInput.value);
    if (closedMessage) {
      message.textContent = closedMessage;
      message.classList.add("is-error");
      summary.hidden = true;
      return;
    }

    const [year, month, day] = dateInput.value.split("-").map(Number);
    const formattedDate = new Intl.DateTimeFormat("es-ES", {
      dateStyle: "long",
    }).format(new Date(year, month - 1, day));
    message.textContent = "";
    message.classList.remove("is-error");
    summary.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = "Resumen de ejemplo";
    const serviceLine = document.createElement("p");
    serviceLine.textContent = `Servicio: ${serviceInput.value}`;
    const dateLine = document.createElement("p");
    dateLine.textContent = `Fecha: ${formattedDate}`;
    const timeLine = document.createElement("p");
    timeLine.textContent = `Hora: ${timeInput.value}`;
    const note = document.createElement("p");
    note.textContent = "Solicitud simulada: no se ha enviado ni confirmado ninguna reserva.";
    summary.append(heading, serviceLine, dateLine, timeLine, note);
    summary.hidden = false;
  });
});
