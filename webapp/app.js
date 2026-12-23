const telegram = window.Telegram?.WebApp;
const calendarDays = document.querySelector("#calendar-days");
const monthLabel = document.querySelector("#month-label");
const selectedDateLabel = document.querySelector("#selected-date-label");
const timeSlots = document.querySelector("#time-slots");
const workoutInput = document.querySelector("#workout-input");
const charCount = document.querySelector("#char-count");
const errorMessage = document.querySelector("#form-error");
const saveButton = document.querySelector("#save-button");

const today = new Date();
today.setHours(0, 0, 0, 0);
let visibleMonth = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedDate = new Date(today);
let selectedTime = "18:00";

const monthFormatter = new Intl.DateTimeFormat("uk-UA", { month: "long", year: "numeric" });
const fullDateFormatter = new Intl.DateTimeFormat("uk-UA", { weekday: "long", day: "numeric", month: "long" });
const shortWeekdayFormatter = new Intl.DateTimeFormat("uk-UA", { weekday: "short" });

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function renderCalendar() {
  monthLabel.textContent = monthFormatter.format(visibleMonth);
  calendarDays.replaceChildren();
  const firstDay = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate();
  const totalCells = Math.ceil((offset + daysInMonth) / 7) * 7;

  for (let cell = 0; cell < totalCells; cell += 1) {
    const number = cell - offset + 1;
    if (number < 1 || number > daysInMonth) {
      const empty = document.createElement("span");
      empty.className = "day empty";
      empty.setAttribute("aria-hidden", "true");
      calendarDays.append(empty);
      continue;
    }

    const day = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), number);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "day";
    button.textContent = String(number);
    button.setAttribute("aria-label", fullDateFormatter.format(day));
    button.setAttribute("aria-pressed", String(sameDay(day, selectedDate)));
    if (sameDay(day, today)) button.classList.add("today");
    if (sameDay(day, selectedDate)) button.classList.add("selected");
    if (day < today) button.disabled = true;
    button.addEventListener("click", () => {
      selectedDate = day;
      errorMessage.textContent = "";
      renderCalendar();
    });
    calendarDays.append(button);
  }

  selectedDateLabel.textContent = `${shortWeekdayFormatter.format(selectedDate)}, ${selectedDate.getDate()} ${new Intl.DateTimeFormat("uk-UA", { month: "long" }).format(selectedDate)}`;
  document.querySelector("#prev-month").disabled = visibleMonth.getFullYear() === today.getFullYear() && visibleMonth.getMonth() === today.getMonth();
}

function renderTimes() {
  timeSlots.replaceChildren();
  for (let hour = 6; hour <= 22; hour += 1) {
    const time = `${String(hour).padStart(2, "0")}:00`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = `time-slot${time === selectedTime ? " selected" : ""}`;
    button.textContent = time;
    button.setAttribute("aria-pressed", String(time === selectedTime));
    button.addEventListener("click", () => {
      selectedTime = time;
      errorMessage.textContent = "";
      renderTimes();
    });
    timeSlots.append(button);
  }
}

function saveWorkout() {
  const workout = workoutInput.value.trim();
  if (!workout) {
    errorMessage.textContent = "Вибери групу м’язів або впиши вправу.";
    workoutInput.focus();
    return;
  }

  const payload = JSON.stringify({ date: dateKey(selectedDate), time: selectedTime, workout });
  if (telegram) {
    telegram.HapticFeedback?.notificationOccurred("success");
    telegram.sendData(payload);
    return;
  }

  errorMessage.textContent = "Готово! Щоб надіслати план боту, відкрий Mini App у Telegram.";
  errorMessage.style.color = "var(--accent)";
}

document.querySelector("#prev-month").addEventListener("click", () => {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1);
  renderCalendar();
});
document.querySelector("#next-month").addEventListener("click", () => {
  visibleMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1);
  renderCalendar();
});
document.querySelectorAll(".focus-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".focus-chip").forEach((item) => item.classList.remove("active"));
    chip.classList.add("active");
    workoutInput.value = chip.dataset.focus;
    charCount.textContent = `${workoutInput.value.length}/100`;
    errorMessage.textContent = "";
  });
});
workoutInput.addEventListener("input", () => {
  charCount.textContent = `${workoutInput.value.length}/100`;
  document.querySelectorAll(".focus-chip").forEach((chip) => chip.classList.toggle("active", chip.dataset.focus === workoutInput.value.trim()));
  errorMessage.textContent = "";
});
saveButton.addEventListener("click", saveWorkout);

renderCalendar();
renderTimes();
if (telegram) {
  telegram.ready();
  telegram.expand();
  telegram.MainButton.setText("Зберегти тренування");
  telegram.MainButton.onClick(saveWorkout);
  telegram.MainButton.show();
}
