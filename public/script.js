"use strict";

// ---------- State ----------
const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content ?? "";
const SORT_KEY = "fmSortPref";   // the only thing kept in localStorage: a non-sensitive preference
const MAX_BOOKINGS = 5;
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M} .'-]{0,59}$/u;   // regex for name validation

let allTrips = [];        // full timetable from the API
let currentResults = [];  // latest search results
let myBookings = [];      // this user's bookings from the API
let editingId = null;     // booking currently being edited
let hasSearched = false;
let searchCounter = 0;    // ignores out-of-date responses if searches overlap

// ---------- Helpers ----------
function localDate(dayOffset) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function escapeHTML(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDuration(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

// kind: "warn" or "ok". Pass empty text to clear.
function setNotice(elementId, text, kind) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = text;
  el.className = text ? "notice notice-" + kind : "notice";
}

// One fetch helper for every API call. Returns parsed JSON or throws an Error with a readable message.
async function apiRequest(method, url, body) {
  const headers = { Accept: "application/json" };
  const options = { method, headers, credentials: "same-origin" };

  if (method !== "GET") {
    headers["X-CSRF-Token"] = csrfToken;
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }
  }

  let res;
  try {
    res = await fetch(url, options);
  } catch {
    throw new Error("Network error. Check your connection and try again.");
  }

  if (res.status === 401) {
    window.location.href = "login.php";
    throw new Error("Your session has expired. Redirecting to login...");
  }

  let data = null;
  try { data = await res.json(); } catch { /* not JSON */ }

  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status}).`);
  if (data === null) throw new Error("Unexpected response from the server.");
  return data;
}

function loadSortPref() {
  try {
    const saved = localStorage.getItem(SORT_KEY);
    if (["departure", "fare", "duration"].includes(saved)) {
      document.getElementById("sortBy").value = saved;
    }
  } catch { /* storage blocked: ignore */ }
}
function saveSortPref(value) {
  try { localStorage.setItem(SORT_KEY, value); } catch { /* ignore */ }
}

function fillDropdown(select, items, placeholderText) {
  select.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = placeholderText;
  select.appendChild(placeholder);

  items.forEach(function (name) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    select.appendChild(option);
  });
}

function seatOptions(selected) {
  let html = "";
  for (let n = 1; n <= 4; n++) {
    html += `<option value="${n}"${n === selected ? " selected" : ""}>${n} ${n === 1 ? "seat" : "seats"}</option>`;
  }
  return html;
}

// ---------- Validation (browser side; the server validates again) ----------
function validate(origin, destination, fare) {
  if (!origin) return { message: "Please choose where you are leaving from.", fieldId: "origin" };
  if (!destination) return { message: "Please choose your destination.", fieldId: "destination" };
  if (origin === destination) {
    return { message: "Origin and destination can't be the same. Please pick a different city.", fieldId: "destination" };
  }
  if (fare !== "" && (isNaN(fare) || Number(fare) < 0)) {
    return { message: "Maximum fare must be 0 or more.", fieldId: "fare" };
  }
  return null;
}

function nameError(name) {
  return NAME_PATTERN.test(name)
    ? ""
    : "Enter the passenger name (letters, spaces, . ' - only, max 60 characters).";
}

// ---------- Search ----------
function showMap(visible) {
  const mapContainer = document.getElementById("mapContainer");
  if (mapContainer) mapContainer.style.display = visible ? "block" : "none";
}

async function runSearch() {
  const origin = document.getElementById("origin").value;
  const destination = document.getElementById("destination").value;
  const date = document.getElementById("date").value;
  const time = document.getElementById("departureTime").value;
  const fareInput = document.getElementById("fare").value.trim();
  const busType = document.getElementById("busType").value;
  const sortBy = document.getElementById("sortBy").value;
  const message = document.getElementById("formMessage");

  const error = validate(origin, destination, fareInput);
  if (error) {
    message.textContent = error.message;
    document.getElementById(error.fieldId).focus();
    return;
  }
  message.textContent = "";
  setNotice("bookingMessage", "", "ok");

  const params = new URLSearchParams({ origin, destination, sort: sortBy });
  if (date) params.set("date", date);
  if (time) params.set("time", time);
  if (fareInput !== "") params.set("maxFare", fareInput);
  if (busType) params.set("busType", busType);

  const thisSearch = ++searchCounter;
  hasSearched = true;

  // LOADING state
  showMap(false);
  document.getElementById("resultsSummary").textContent = "Searching for buses...";
  document.getElementById("resultsList").innerHTML = "";

  try {
    const data = await apiRequest("GET", "api/trips.php?" + params.toString());
    if (thisSearch !== searchCounter) return;   // a newer search replaced this one
    currentResults = data.trips;
    renderResults(origin, destination);          // SUCCESS or EMPTY state
  } catch (err) {
    if (thisSearch !== searchCounter) return;
    currentResults = [];
    renderResultsError(err.message);             // ERROR state
  }
}

function renderResultsError(text) {
  document.getElementById("resultsSummary").textContent = "Something went wrong.";
  const list = document.getElementById("resultsList");
  list.innerHTML = "";
  const box = document.createElement("div");
  box.className = "empty-message";
  box.setAttribute("role", "alert");
  box.textContent = "Error: " + text;
  list.appendChild(box);
}

// Fills the booking area of one result card: form, "booked" note or "departed" note
function fillBookSlot(slot, trip) {
  const booked = myBookings.some(function (b) { return b.tripId === trip.id; });

  if (booked) {
    slot.innerHTML = '<p class="booked-note">Booked. See it in My Bookings.</p>';
  } else if (trip.departed) {
    slot.innerHTML = '<p class="booked-note">Already departed.</p>';
  } else {
    slot.innerHTML = `
      <form class="book-form" data-trip-id="${escapeHTML(trip.id)}" novalidate>
        <input type="text" name="passenger_name" placeholder="Passenger name" maxlength="60"
               required autocomplete="off" aria-label="Passenger name">
        <select name="seats" aria-label="Number of seats">${seatOptions(1)}</select>
        <button type="submit">Book this bus</button>
      </form>`;
  }
}

function refreshSlot(tripId) {
  const trip = currentResults.find(function (t) { return t.id === tripId; });
  if (!trip) return;
  document.querySelectorAll(`.book-slot[data-trip-id="${tripId}"]`).forEach(function (slot) {
    fillBookSlot(slot, trip);
  });
}

function renderResults(origin, destination) {
  const summary = document.getElementById("resultsSummary");
  const list = document.getElementById("resultsList");
  list.innerHTML = "";

  // EMPTY state
  if (currentResults.length === 0) {
    summary.textContent = "No buses found.";
    const box = document.createElement("div");
    box.className = "empty-message";
    box.textContent = "No buses match your search. Try a different date, time or fare.";
    list.appendChild(box);
    return;
  }

  // SUCCESS state
  const count = currentResults.length;
  summary.textContent = `${count} ${count === 1 ? "bus" : "buses"} found from ${origin} to ${destination}.`;

  currentResults.forEach(function (trip) {
    const card = document.createElement("article");
    card.className = "card";
    const icon = trip.type === "Executive Plus" ? "location_prem.png" : "location.png";

    card.innerHTML = `
      <h3 class="card-route">
        <img src="img/${icon}" alt="Pin" class="card-icon" />
        ${escapeHTML(trip.origin)} &rarr; ${escapeHTML(trip.destination)}
      </h3>
      <p class="card-time">${escapeHTML(trip.departure)} &rarr; ${escapeHTML(trip.arrival)}${trip.nextDay ? " (next day)" : ""}</p>
      <ul class="card-details">
        <li>Date: ${escapeHTML(trip.date)}</li>
        <li>Duration: ${escapeHTML(formatDuration(trip.durationMin))}</li>
        <li>Fare: Rs. ${escapeHTML(trip.fare)}</li>
        <li><span class="badge">${escapeHTML(trip.type)}</span></li>
      </ul>
      <div class="book-slot" data-trip-id="${escapeHTML(trip.id)}"></div>`;

    fillBookSlot(card.querySelector(".book-slot"), trip);
    list.appendChild(card);
  });
}

function resetPage() {
  searchCounter++;           // cancel any search still in flight
  hasSearched = false;
  currentResults = [];

  document.getElementById("formMessage").textContent = "";
  setNotice("bookingMessage", "", "ok");
  document.getElementById("resultsSummary").textContent = "Choose a trip above to see buses.";
  document.getElementById("resultsList").innerHTML = "";
  document.getElementById("tableFilter").value = "";
  showMap(true);
  renderTimetableTable(allTrips);
}

// ---------- Bookings ----------
async function loadBookings() {
  const summary = document.getElementById("bookingsSummary");
  if (myBookings.length === 0) summary.textContent = "Loading your bookings...";   // LOADING state

  try {
    const data = await apiRequest("GET", "api/bookings.php");
    myBookings = data.bookings;
    setNotice("bookingsMessage", "", "ok");
    renderBookings();                                                               // SUCCESS or EMPTY state
    currentResults.forEach(function (trip) { refreshSlot(trip.id); });
  } catch (err) {
    summary.textContent = "Could not load your bookings.";                          // ERROR state
    setNotice("bookingsMessage", err.message, "warn");
  }
}

function renderBookings() {
  const summary = document.getElementById("bookingsSummary");
  const list = document.getElementById("bookingsList");
  const navCount = document.getElementById("navBookingCount");
  list.innerHTML = "";

  navCount.textContent = myBookings.length;
  navCount.hidden = myBookings.length === 0;

  if (myBookings.length === 0) {
    summary.textContent = "No bookings yet.";
    return;
  }
  summary.textContent = `You have ${myBookings.length} of ${MAX_BOOKINGS} bookings.`;

  myBookings.forEach(function (b) {
    const card = document.createElement("article");
    card.className = "card";
    const icon = b.type === "Executive Plus" ? "location_prem.png" : "location.png";
    const route = `${b.origin} to ${b.destination}`;

    const actions = b.id === editingId
      ? `<form class="edit-form" data-id="${escapeHTML(b.id)}" novalidate>
           <label for="editName-${escapeHTML(b.id)}">Passenger name</label>
           <input type="text" id="editName-${escapeHTML(b.id)}" name="passenger_name"
                  value="${escapeHTML(b.passengerName)}" maxlength="60" required autocomplete="off">
           <label for="editSeats-${escapeHTML(b.id)}">Seats</label>
           <select id="editSeats-${escapeHTML(b.id)}" name="seats">${seatOptions(b.seats)}</select>
           <button type="submit">Save changes</button>
           <button type="button" class="btn-cancel-edit">Cancel</button>
         </form>`
      : `<p class="booking-meta">Passenger: <strong>${escapeHTML(b.passengerName)}</strong>
           &middot; Seats: ${escapeHTML(b.seats)}
           &middot; Total: Rs. ${escapeHTML(b.fare * b.seats)}</p>
         <button type="button" class="btn-edit" data-id="${escapeHTML(b.id)}"
                 aria-label="Edit booking: ${escapeHTML(route)} on ${escapeHTML(b.date)}">Edit</button>
         <button type="button" class="btn-delete" data-id="${escapeHTML(b.id)}"
                 aria-label="Delete booking: ${escapeHTML(route)} on ${escapeHTML(b.date)}">Delete booking</button>`;

    card.innerHTML = `
      <h3 class="card-route">
        <img src="img/${icon}" alt="Pin" class="card-icon" />
        ${escapeHTML(b.origin)} &rarr; ${escapeHTML(b.destination)}
      </h3>
      <p class="card-time">${escapeHTML(b.departure)} &rarr; ${escapeHTML(b.arrival)}${b.nextDay ? " (next day)" : ""}</p>
      <ul class="card-details">
        <li>Date: ${escapeHTML(b.date)}</li>
        <li>Duration: ${escapeHTML(formatDuration(b.durationMin))}</li>
        <li>Fare: Rs. ${escapeHTML(b.fare)} per seat</li>
        <li><span class="badge">${escapeHTML(b.type)}</span></li>
      </ul>
      ${actions}`;
    list.appendChild(card);
  });
}

// CREATE
async function handleBook(form) {
  const name = form.elements.passenger_name.value.trim();
  const seats = Number(form.elements.seats.value);
  const tripId = Number(form.dataset.tripId);

  const problem = nameError(name);
  if (problem) {
    setNotice("bookingMessage", problem, "warn");
    form.elements.passenger_name.focus();
    return;
  }

  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  button.textContent = "Booking...";
  setNotice("bookingMessage", "", "ok");

  try {
    const data = await apiRequest("POST", "api/bookings.php", {
      trip_id: tripId, passenger_name: name, seats: seats
    });
    myBookings.push(data.booking);
    myBookings.sort(function (a, b) { return (a.date + a.departure).localeCompare(b.date + b.departure); });
    setNotice("bookingMessage",
      `Booked ${data.booking.origin} to ${data.booking.destination} on ${data.booking.date} for ${data.booking.passengerName}. See it in My Bookings.`,
      "ok");
    renderBookings();
    refreshSlot(tripId);
  } catch (err) {
    setNotice("bookingMessage", err.message, "warn");
    button.disabled = false;
    button.textContent = "Book this bus";
  }
}

// UPDATE
async function handleEditSave(form) {
  const id = Number(form.dataset.id);
  const name = form.elements.passenger_name.value.trim();
  const seats = Number(form.elements.seats.value);

  const problem = nameError(name);
  if (problem) {
    setNotice("bookingsMessage", problem, "warn");
    form.elements.passenger_name.focus();
    return;
  }

  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  button.textContent = "Saving...";

  try {
    const data = await apiRequest("PUT", "api/bookings.php", { id: id, passenger_name: name, seats: seats });
    myBookings = myBookings.map(function (b) { return b.id === id ? data.booking : b; });
    editingId = null;
    renderBookings();
    setNotice("bookingsMessage", "Booking updated.", "ok");
  } catch (err) {
    setNotice("bookingsMessage", err.message, "warn");
    button.disabled = false;
    button.textContent = "Save changes";
  }
}

// DELETE
async function handleDelete(id, button) {
  button.disabled = true;
  try {
    await apiRequest("DELETE", "api/bookings.php?id=" + encodeURIComponent(id));
    const removed = myBookings.find(function (b) { return b.id === id; });
    myBookings = myBookings.filter(function (b) { return b.id !== id; });
    if (editingId === id) editingId = null;
    renderBookings();
    if (removed) {
      refreshSlot(removed.tripId);
      setNotice("bookingsMessage", `Deleted booking: ${removed.origin} to ${removed.destination} on ${removed.date}.`, "ok");
    }
    setNotice("bookingMessage", "", "ok");
  } catch (err) {
    setNotice("bookingsMessage", err.message, "warn");
    button.disabled = false;
  }
}

// ---------- Timetable ----------
function messageRow(text) {
  const tbody = document.getElementById("timetableBody");
  tbody.innerHTML = "";
  const tr = document.createElement("tr");
  const td = document.createElement("td");
  td.colSpan = 7;
  td.textContent = text;
  tr.appendChild(td);
  tbody.appendChild(tr);
}

function renderTimetableTable(routes) {
  const tbody = document.getElementById("timetableBody");
  tbody.innerHTML = "";

  if (routes.length === 0) {
    messageRow("No records match your filter.");   // EMPTY state
    return;
  }

  routes.forEach(function (trip) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHTML(trip.origin)}</td>
      <td>${escapeHTML(trip.destination)}</td>
      <td>${escapeHTML(trip.date)}</td>
      <td>${escapeHTML(trip.departure)}</td>
      <td>${escapeHTML(trip.arrival)}${trip.nextDay ? " (next day)" : ""}</td>
      <td>Rs. ${escapeHTML(trip.fare)}</td>
      <td>${escapeHTML(trip.type)}</td>`;
    tbody.appendChild(tr);
  });
}

async function loadTimetable() {
  messageRow("Loading timetable...");               // LOADING state
  try {
    const data = await apiRequest("GET", "api/trips.php");
    allTrips = data.trips;
    renderTimetableTable(allTrips);                  // SUCCESS or EMPTY
  } catch (err) {
    messageRow("Error: " + err.message);             // ERROR state
  }
}

async function loadCities() {
  const originSelect = document.getElementById("origin");
  const destinationSelect = document.getElementById("destination");
  fillDropdown(originSelect, [], "Loading cities...");
  fillDropdown(destinationSelect, [], "Loading cities...");

  try {
    const data = await apiRequest("GET", "api/trips.php?meta=cities");
    fillDropdown(originSelect, data.origins, "Select origin");
    fillDropdown(destinationSelect, data.destinations, "Select destination");
  } catch (err) {
    fillDropdown(originSelect, [], "Unavailable");
    fillDropdown(destinationSelect, [], "Unavailable");
    document.getElementById("formMessage").textContent = "Could not load cities: " + err.message;
  }
}

// ---------- Start-up ----------
function init() {
  const dateInput = document.getElementById("date");
  dateInput.min = localDate(0);
  dateInput.max = localDate(7);

  loadSortPref();
  loadCities();
  loadTimetable();
  loadBookings();

  const form = document.getElementById("planForm");
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    runSearch();
  });
  form.addEventListener("reset", resetPage);

  document.getElementById("sortBy").addEventListener("change", function (event) {
    saveSortPref(event.target.value);
    if (hasSearched) runSearch();
  });
  document.getElementById("fare").addEventListener("change", function () {
    if (hasSearched) runSearch();
  });
  document.getElementById("busType").addEventListener("change", function () {
    if (hasSearched) runSearch();
  });

  document.getElementById("tableFilter").addEventListener("input", function (event) {
    const query = event.target.value.toLowerCase().trim();
    renderTimetableTable(allTrips.filter(function (trip) {
      return trip.origin.toLowerCase().includes(query) ||
             trip.destination.toLowerCase().includes(query);
    }));
  });

  // Result cards are rebuilt often, so listen once on the container (event delegation)
  document.getElementById("resultsList").addEventListener("submit", function (event) {
    if (event.target.classList.contains("book-form")) {
      event.preventDefault();
      handleBook(event.target);
    }
  });

  const bookingsList = document.getElementById("bookingsList");
  bookingsList.addEventListener("click", function (event) {
    const editBtn = event.target.closest(".btn-edit");
    if (editBtn) {
      editingId = Number(editBtn.dataset.id);
      setNotice("bookingsMessage", "", "ok");
      renderBookings();
      const input = document.getElementById("editName-" + editingId);
      if (input) input.focus();
      return;
    }
    if (event.target.closest(".btn-cancel-edit")) {
      editingId = null;
      renderBookings();
      return;
    }
    const deleteBtn = event.target.closest(".btn-delete");
    if (deleteBtn) handleDelete(Number(deleteBtn.dataset.id), deleteBtn);
  });
  bookingsList.addEventListener("submit", function (event) {
    if (event.target.classList.contains("edit-form")) {
      event.preventDefault();
      handleEditSave(event.target);
    }
  });

  // Departed bookings drop off the list: refresh when the person returns to the tab
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) loadBookings();
  });
}

document.addEventListener("DOMContentLoaded", init);