// 1. Data: Games per platform & fixed daily time slots
const gamesByPlatform = {
  PC: [
    "GTA V",
    "VALORANT",
    "Control Resonant"
  ],
  PlayStation: [
    "Spider-Man 2",
    "GTA VI",
    "Red Dead Redemption 2"
  ],
  Xbox: [
    "Forza Horizon 5",
    "Halo Infinite",
    "Gears 5"
  ]
};

// Dynamic background images with a subtle dark overlay so the white card pops cleanly
const gameBackgrounds = {
  "GTA V": "linear-gradient(rgba(17,24,39,0.45), rgba(17,24,39,0.45)), url('Images/gta5.jpg')",
  "VALORANT": "linear-gradient(rgba(17,24,39,0.45), rgba(17,24,39,0.45)), url('Images/valorant.jpg')",
  "Red Dead Redemption 2": "linear-gradient(rgba(17,24,39,0.45), rgba(17,24,39,0.45)), url('Images/rdr2.jpg')",
  "Spider-Man 2": "linear-gradient(rgba(17,24,39,0.45), rgba(17,24,39,0.45)), url('Images/spiderman2.jpg')",
  "GTA VI": "linear-gradient(rgba(17,24,39,0.45), rgba(17,24,39,0.45)), url('Images/gta6.jpg')",
  "Control Resonant": "linear-gradient(rgba(17,24,39,0.45), rgba(17,24,39,0.45)), url('Images/controlresonant.jpg')",
  "Forza Horizon 5": "linear-gradient(rgba(17,24,39,0.45), rgba(17,24,39,0.45)), url('Images/forzahorizon5.jpg')",
  "Halo Infinite": "linear-gradient(rgba(17,24,39,0.45), rgba(17,24,39,0.45)), url('Images/haloinfinite.jpg')",
  "Gears 5": "linear-gradient(rgba(17,24,39,0.45), rgba(17,24,39,0.45)), url('Images/gears5.jpg')"
};

const availableTimeSlots = [
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "01:00 PM",
  "02:00 PM",
  "03:00 PM",
  "04:00 PM",
  "05:00 PM",
  "06:00 PM",
  "07:00 PM",
  "08:00 PM"
];

// 2. Grab HTML elements
const bookingForm = document.getElementById("bookingForm");
const platformSelect = document.getElementById("platform");
const gameSelect = document.getElementById("game");
const dateInput = document.getElementById("date");
const timeSlotInput = document.getElementById("timeSlot");
const timeSlotsGrid = document.getElementById("timeSlotsGrid");
const hoursSelect = document.getElementById("hours");
const messageEl = document.getElementById("message");
const bookingListEl = document.getElementById("bookingList");
const playtimeStatsEl = document.getElementById("playtimeStats");
const totalHoursBadge = document.getElementById("totalHoursBadge");
const clearAllBtn = document.getElementById("clearAllBtn");

// Default date = today
const today = new Date().toISOString().split("T")[0];
dateInput.min = today;
dateInput.value = today;

// 3. Load saved bookings from localStorage
let bookings = JSON.parse(localStorage.getItem("gamingHubBookings")) || [];

// Helper: Calculate the exact Date/Time when a booking ends
// Helper: Check if a specific date + time slot has already started/passed
function isSlotInPast(dateStr, timeSlotStr) {
  const [time, modifier] = timeSlotStr.split(" ");
  let [hours24, minutes] = time.split(":").map(Number);

  if (modifier === "PM" && hours24 !== 12) hours24 += 12;
  if (modifier === "AM" && hours24 === 12) hours24 = 0;

  const [year, month, day] = dateStr.split("-").map(Number);
  const slotStartTime = new Date(year, month - 1, day, hours24, minutes);

  return new Date() >= slotStartTime;
}
function getBookingEndTime(booking) {
  // Convert "10:00 AM" / "02:00 PM" into 24-hour format
  const [time, modifier] = booking.timeSlot.split(" ");
  let [hours24, minutes] = time.split(":").map(Number);

  if (modifier === "PM" && hours24 !== 12) hours24 += 12;
  if (modifier === "AM" && hours24 === 12) hours24 = 0;

  // Build start Date using local time: YYYY-MM-DD + hour
  const [year, month, day] = booking.date.split("-").map(Number);
  const startTime = new Date(year, month - 1, day, hours24, minutes);

  // Add the booked duration in hours (1 hour = 60 * 60 * 1000 ms)
  return new Date(startTime.getTime() + booking.hours * 60 * 60 * 1000);
}

// Helper: Check if a booking has already finished
function isSessionCompleted(booking) {
  return new Date() >= getBookingEndTime(booking);
}

function saveBookings() {
  localStorage.setItem("gamingHubBookings", JSON.stringify(bookings));
}

function showMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = `message ${type}`;
}

// 4. Render BookMyShow-style Time Slot Buttons
function renderTimeSlots() {
  const platform = platformSelect.value;
  const date = dateInput.value;

  timeSlotsGrid.innerHTML = "";
  timeSlotInput.value = ""; // Reset selection whenever platform or date changes

  if (!platform || !date) {
    timeSlotsGrid.innerHTML =
      '<p class="empty-text" style="grid-column: 1 / -1;">Select a platform and date to view available slots.</p>';
    return;
  }

  availableTimeSlots.forEach(function (slot) {
    const isTaken = bookings.some(function (b) {
      return b.platform === platform && b.date === date && b.timeSlot === slot;
    });
    const isPast = isSlotInPast(date, slot);
    const isUnavailable = isTaken || isPast;

    const wrapper = document.createElement("div");
    if (isTaken) {
      wrapper.className = "slot-btn-wrapper taken";
    } else if (isPast) {
      wrapper.className = "slot-btn-wrapper past";
    } else {
      wrapper.className = "slot-btn-wrapper";
    }

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "slot-btn";
    btn.textContent = slot;

    if (isUnavailable) {
      btn.disabled = true;
      btn.title = isTaken ? "Slot is already taken" : "Slot time has passed";
    } else {
      btn.addEventListener("click", function () {
        document.querySelectorAll(".slot-btn").forEach(function (el) {
          el.classList.remove("selected");
        });
        btn.classList.add("selected");
        timeSlotInput.value = slot;
        messageEl.textContent = "";
      });
    }

    wrapper.appendChild(btn);
    timeSlotsGrid.appendChild(wrapper);
  });
}

// 5. Update Game dropdown & Time Slots when Platform changes
platformSelect.addEventListener("change", function () {
  resetBackground();

  const selectedPlatform = platformSelect.value;
  gameSelect.innerHTML = "";

  if (!selectedPlatform) {
    gameSelect.disabled = true;
    gameSelect.innerHTML = '<option value="">-- Select a platform first --</option>';
  } else {
    gameSelect.disabled = false;
    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "-- Select Game --";
    gameSelect.appendChild(defaultOption);

    gamesByPlatform[selectedPlatform].forEach(function (game) {
      const option = document.createElement("option");
      option.value = game;
      option.textContent = game;
      gameSelect.appendChild(option);
    });
  }

  renderTimeSlots();
});

// Helper: Reset background back to default light gray
const bookingArea = document.querySelector(".container");

function resetBackground() {
  bookingArea.style.background = "#f4f6f9";
  bookingArea.style.backgroundImage = "";
}

// Change page background whenever the user selects a game
gameSelect.addEventListener("change", function () {
  const selectedGame = gameSelect.value;

  if (selectedGame && gameBackgrounds[selectedGame]) {
    bookingArea.style.background = gameBackgrounds[selectedGame];
    bookingArea.style.backgroundSize = "cover";
    bookingArea.style.backgroundPosition = "center";
  } else {
    resetBackground();
  }
});

// Re-check available slots whenever Date changes
dateInput.addEventListener("change", renderTimeSlots);

// 6. Handle Form Submission
bookingForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const platform = platformSelect.value;
  const game = gameSelect.value;
  const date = dateInput.value;
  const timeSlot = timeSlotInput.value;
  const hours = Number(hoursSelect.value);

  if (!timeSlot) {
    showMessage("Please select an available time slot.", "error");
    return;
  }

  const newBooking = {
    id: Date.now(),
    platform: platform,
    game: game,
    date: date,
    timeSlot: timeSlot,
    hours: hours
  };

  bookings.unshift(newBooking);
  saveBookings();
  renderTimeSlots();      // Immediately gray out the newly booked slot
  renderBookings();
  renderPlaytimeStats();

  showMessage(`Booked ${game} (${platform}) on ${date} at ${timeSlot} for ${hours} hr(s)!`, "success");
});

// 7. Render Booking History List
function renderBookings() {
  if (bookings.length === 0) {
    bookingListEl.innerHTML = '<p class="empty-text">No bookings yet.</p>';
    return;
  }

  bookingListEl.innerHTML = "";

  bookings.forEach(function (b) {
    const completed = isSessionCompleted(b);
    const statusBadge = completed
      ? '<span class="status-tag done">Completed</span>'
      : '<span class="status-tag upcoming">Upcoming</span>';

    const item = document.createElement("div");
    item.className = "booking-item";
    item.innerHTML = `
      <div class="booking-info">
        <strong>${b.game} (${b.platform}) ${statusBadge}</strong>
        <span>${b.date} • ${b.timeSlot} • ${b.hours} hr${b.hours > 1 ? "s" : ""}</span>
      </div>
      <button class="delete-btn" onclick="deleteBooking(${b.id})">Cancel</button>
    `;
    bookingListEl.appendChild(item);
  });
}

function deleteBooking(id) {
  bookings = bookings.filter(function (b) {
    return b.id !== id;
  });
  saveBookings();
  renderTimeSlots();      // Immediately frees up the slot again
  renderBookings();
  renderPlaytimeStats();
}

clearAllBtn.addEventListener("click", function () {
  if (bookings.length === 0) return;
  bookings = [];
  saveBookings();
  renderTimeSlots();
  renderBookings();
  renderPlaytimeStats();
  showMessage("All bookings cleared.", "success");
});

// 8. Standout Feature: Hours Played Per Game (Derived from Booking History)
function renderPlaytimeStats() {
  const completedBookings = bookings.filter(isSessionCompleted);

  if (completedBookings.length === 0) {
    totalHoursBadge.textContent = "Total: 0 hrs";
    playtimeStatsEl.innerHTML =
      '<p class="empty-text">No completed sessions yet. Hours are added automatically after each slot ends!</p>';
    return;
  }

  const hoursPerGame = {};
  let totalHours = 0;

  completedBookings.forEach(function (b) {
    if (!hoursPerGame[b.game]) {
      hoursPerGame[b.game] = 0;
    }
    hoursPerGame[b.game] += b.hours;
    totalHours += b.hours;
  });

  totalHoursBadge.textContent = `Total: ${totalHours} hr${totalHours > 1 ? "s" : ""}`;

  const sortedGames = Object.entries(hoursPerGame).sort(function (a, b) {
    return b[1] - a[1];
  });

  const maxHours = sortedGames[0][1];
  playtimeStatsEl.innerHTML = "";

  sortedGames.forEach(function ([game, hrs]) {
    const percentage = (hrs / maxHours) * 100;

    const statItem = document.createElement("div");
    statItem.className = "stat-item";
    statItem.innerHTML = `
      <div class="stat-label">
        <span>${game}</span>
        <span>${hrs} hr${hrs > 1 ? "s" : ""}</span>
      </div>
      <div class="progress-bg">
        <div class="progress-fill" style="width: ${percentage}%"></div>
      </div>
    `;
    playtimeStatsEl.appendChild(statItem);
  });
}

// 9. Run on page load
renderTimeSlots();
renderBookings();
renderPlaytimeStats();
setInterval(function () {
  renderBookings();
  renderPlaytimeStats();
  renderTimeSlots(); // Refresh available slots every minute to reflect real-time changes
}, 60000);
// 10. Top-left Dropdown Menu & Support Modal Logic
const menuToggleBtn = document.getElementById("menuToggleBtn");
const menuDropdown = document.getElementById("menuDropdown");
const navBookingBtn = document.getElementById("navBookingBtn");
const navStatsBtn = document.getElementById("navStatsBtn");
const navSupportBtn = document.getElementById("navSupportBtn");

const bookingSection = document.getElementById("bookingSection");
const statsSection = document.getElementById("statsSection");
const supportModal = document.getElementById("supportModal");
const closeSupportBtn = document.getElementById("closeSupportBtn");

// Open/close dropdown when clicking "☰ Menu"
menuToggleBtn.addEventListener("click", function (event) {
  event.stopPropagation(); // Stops the click from immediately closing it
  menuDropdown.classList.toggle("open");
});

// Close dropdown if the user clicks anywhere else on the page
document.addEventListener("click", function () {
  menuDropdown.classList.remove("open");
});

// Switch to Booking view
navBookingBtn.addEventListener("click", function () {
  bookingSection.classList.remove("hidden");
  statsSection.classList.add("hidden");
  menuDropdown.classList.remove("open");
});

// Switch to My Playtime Stats view
navStatsBtn.addEventListener("click", function () {
  statsSection.classList.remove("hidden");
  bookingSection.classList.add("hidden");
  menuDropdown.classList.remove("open");
});

// Open Support modal
navSupportBtn.addEventListener("click", function () {
  supportModal.classList.remove("hidden");
  menuDropdown.classList.remove("open");
});

// Close Support modal using the × button or clicking outside the box
closeSupportBtn.addEventListener("click", function () {
  supportModal.classList.add("hidden");
});

supportModal.addEventListener("click", function (event) {
  if (event.target === supportModal) {
    supportModal.classList.add("hidden");
  }
});