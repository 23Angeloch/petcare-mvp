// =====================================================
// DATOS INICIALES DEL CATÁLOGO Y CALENDARIO
// =====================================================
const PROVIDERS = [
  {
    id: 1,
    name: "Dra. Lucía Gómez",
    category: "Veterinaria",
    distance: "2.4 km",
    rating: "4.9",
    reviews: 86,
    service: "Consulta veterinaria",
    description: "Un chequeo completo para perros y gatos: revisión física, orientación nutricional y plan de cuidado personalizado.",
    modality: "En consultorio",
    duration: "30 minutos",
    address: "Chapinero · Calle 60 # 9-24, Bogotá",
    price: 45000,
    avatar: "👩‍⚕️"
  },
  {
    id: 2,
    name: "Estética Canina Norte",
    category: "Estética",
    distance: "1.8 km",
    rating: "4.7",
    reviews: 64,
    service: "Baño y corte",
    description: "Baño medicado o hipoalergénico, corte higiénico, limpieza de oídos y corte de uñas con manejo libre de estrés.",
    modality: "En sede",
    duration: "60 minutos",
    address: "Usaquén · Cra. 15 # 118-30, Bogotá",
    price: 32000,
    avatar: "✂️"
  },
  {
    id: 3,
    name: "Paseos con Leo",
    category: "Paseos",
    distance: "3.1 km",
    rating: "5.0",
    reviews: 112,
    service: "Paseo de 30 min",
    description: "Caminata personalizada y recreación segura en parques cercanos con reporte fotográfico en tiempo real.",
    modality: "A domicilio",
    duration: "30 minutos",
    address: "Parque Virrey · Zona Norte, Bogotá",
    price: 28000,
    avatar: "🦮"
  },
  {
    id: 4,
    name: "Hospedaje Luna",
    category: "Hospedaje",
    distance: "4.2 km",
    rating: "4.6",
    reviews: 49,
    service: "Noche completa",
    description: "Alojamiento campestre libre de jaulas, monitoreo 24/7 y acompañamiento personalizado según rutina de tu mascota.",
    modality: "En guardería",
    duration: "24 horas",
    address: "Suba · Calle 145 # 92-10, Bogotá",
    price: 68000,
    avatar: "🏡"
  }
];

const MONTHS_DATA = [
  {
    label: "Noviembre 2026",
    offset: 6,
    daysInMonth: 30,
    availableDays: [2, 4, 5, 6, 9, 10, 11, 13, 16, 17, 19, 20, 23, 25, 26, 27, 30]
  },
  {
    label: "Diciembre 2026",
    offset: 1,
    daysInMonth: 31,
    availableDays: [1, 2, 3, 4, 7, 8, 9, 10, 11, 14, 15, 16, 17, 18, 21, 22, 23]
  }
];

const TIME_SLOTS = ["09:00", "10:30", "14:00", "16:30"];

// =====================================================
// ESTADO PERSISTENTE EN LOCALSTORAGE
// =====================================================
const state = {
  currentUser: JSON.parse(localStorage.getItem("petcare_user")) || null,
  pets: JSON.parse(localStorage.getItem("petcare_pets")) || [],
  appointments: JSON.parse(localStorage.getItem("petcare_appointments")) || [],
  selectedRole: "Propietario",
  selectedCategory: "Todos",
  searchQuery: "",
  selectedProvider: PROVIDERS[0],
  monthIndex: 0,
  selectedDay: 5,
  selectedSlot: "10:30",
  selectedPetId: null,
  pendingBookingReturn: false
};

function saveState() {
  localStorage.setItem("petcare_user", JSON.stringify(state.currentUser));
  localStorage.setItem("petcare_pets", JSON.stringify(state.pets));
  localStorage.setItem("petcare_appointments", JSON.stringify(state.appointments));
}

function formatCOP(value) {
  return "$" + value.toLocaleString("es-CO");
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 3400);
}

function setFieldError(inputEl, errEl, message) {
  if (message) {
    inputEl?.classList.add("invalid");
    if (errEl) {
      errEl.textContent = message;
      errEl.classList.remove("hidden");
    }
  } else {
    inputEl?.classList.remove("invalid");
    if (errEl) {
      errEl.textContent = "";
      errEl.classList.add("hidden");
    }
  }
}

// =====================================================
// NAVEGACIÓN, CABECERA Y ROL ACTIVO
// =====================================================
function handleBrandClick() {
  if (!state.currentUser) {
    navigateTo("login");
  } else if (state.currentUser.role === "Proveedor") {
    navigateTo("appointments");
  } else {
    navigateTo("home");
  }
}

function syncRoleNavigation() {
  const isProvider = state.currentUser?.role === "Proveedor";
  document.getElementById("navHomeBtn").classList.toggle("hidden", isProvider);
  document.getElementById("navPetsBtn").classList.toggle("hidden", isProvider);
  document.getElementById("navAppointmentsBtn").querySelector("small").textContent =
    isProvider ? "Solicitudes" : "Mis citas";
}

function navigateTo(viewName) {
  document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.remove("hidden");

  const isLoginView = viewName === "login";
  const isAuthView = viewName === "login" || viewName === "register";

  document.getElementById("shieldBtn").classList.toggle("hidden", !isLoginView);
  document.getElementById("notifBtn").classList.toggle("hidden", isLoginView);

  const topbar = document.getElementById("topbar");
  topbar.classList.toggle("topbar-blue", viewName === "booking");

  const bottomNav = document.getElementById("bottomNav");
  bottomNav.classList.toggle("hidden", isAuthView);
  syncRoleNavigation();

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });

  if (viewName === "home") renderHome();
  if (viewName === "catalog") renderCatalog();
  if (viewName === "booking") renderBookingView();
  if (viewName === "pets") renderPetsView();
  if (viewName === "appointments") renderAppointmentsView();
  if (viewName === "profile") renderProfileView();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// =====================================================
// AUTENTICACIÓN Y REGISTRO (RF-01)
// =====================================================
function initAuth() {
  document.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.selectedRole = btn.dataset.role;
    });
  });

  document.querySelectorAll(".toggle-pass").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.dataset.target);
      input.type = input.type === "password" ? "text" : "password";
    });
  });

  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const emailInput = document.getElementById("loginEmail");
    const passInput = document.getElementById("loginPassword");
    const email = emailInput.value.trim();
    const pass = passInput.value;

    let valid = true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError(emailInput.parentElement, document.getElementById("errLoginEmail"), "Ingresa un correo electrónico válido.");
      valid = false;
    } else {
      setFieldError(emailInput.parentElement, document.getElementById("errLoginEmail"), "");
    }

    if (pass.length < 6) {
      setFieldError(passInput.parentElement, document.getElementById("errLoginPassword"), "La contraseña debe tener al menos 6 caracteres.");
      valid = false;
    } else {
      setFieldError(passInput.parentElement, document.getElementById("errLoginPassword"), "");
    }

    if (!valid) return;

    const defaultName = state.selectedRole === "Proveedor" ? "Dra. Lucía Gómez" : "Laura Martínez";
    state.currentUser = {
      name: state.currentUser?.name || defaultName,
      email,
      phone: state.currentUser?.phone || "+57 300 123 4567",
      role: state.selectedRole
    };
    saveState();
    updateTopbarUser();
    showToast(`Sesión iniciada como ${state.selectedRole}`);
    navigateTo(state.selectedRole === "Proveedor" ? "appointments" : "home");
  });

  const regName = document.getElementById("regName");
  const regEmail = document.getElementById("regEmail");
  const regPhone = document.getElementById("regPhone");
  const regPassword = document.getElementById("regPassword");

  regName.addEventListener("input", () => {
    regName.parentElement.classList.toggle("valid", regName.value.trim().length >= 3);
  });

  regEmail.addEventListener("input", () => {
    regEmail.parentElement.classList.toggle("valid", /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.value.trim()));
  });

  regPhone.addEventListener("input", () => {
    regPhone.parentElement.classList.toggle("valid", regPhone.value.trim().length >= 7);
  });

  regPassword.addEventListener("input", () => {
    document.getElementById("strengthBars").classList.toggle("strong", regPassword.value.length >= 8);
  });

  document.getElementById("registerForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const terms = document.getElementById("regTerms");
    let valid = true;

    if (regName.value.trim().length < 3) {
      setFieldError(regName.parentElement, document.getElementById("errRegName"), "Ingresa tu nombre completo.");
      valid = false;
    } else {
      setFieldError(regName.parentElement, document.getElementById("errRegName"), "");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.value.trim())) {
      setFieldError(regEmail.parentElement, document.getElementById("errRegEmail"), "Ingresa un correo válido.");
      valid = false;
    } else {
      setFieldError(regEmail.parentElement, document.getElementById("errRegEmail"), "");
    }

    if (regPhone.value.trim().length < 7) {
      setFieldError(regPhone.parentElement, document.getElementById("errRegPhone"), "Ingresa un número de teléfono válido.");
      valid = false;
    } else {
      setFieldError(regPhone.parentElement, document.getElementById("errRegPhone"), "");
    }

    if (regPassword.value.length < 8) {
      setFieldError(regPassword.parentElement, document.getElementById("errRegPassword"), "La contraseña debe tener al menos 8 caracteres.");
      valid = false;
    } else {
      setFieldError(regPassword.parentElement, document.getElementById("errRegPassword"), "");
    }

    if (!terms.checked) {
      setFieldError(null, document.getElementById("errRegTerms"), "Debes aceptar los términos y políticas.");
      valid = false;
    } else {
      setFieldError(null, document.getElementById("errRegTerms"), "");
    }

    if (!valid) return;

    state.currentUser = {
      name: regName.value.trim(),
      email: regEmail.value.trim(),
      phone: regPhone.value.trim(),
      role: "Propietario"
    };
    saveState();
    updateTopbarUser();
    showToast("¡Cuenta creada! Registra tu mascota para comenzar.");
    navigateTo("pets");
  });
}

function updateTopbarUser() {
  const badge = document.getElementById("userBadge");
  if (state.currentUser) {
    badge.textContent = `${state.currentUser.name.split(" ")[0]} · ${state.currentUser.role}`;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }
}

// =====================================================
// INICIO Y CATÁLOGO
// =====================================================
function renderHome() {
  const banner = document.getElementById("homePetBanner");
  const activeCount = state.appointments.filter((a) => a.status !== "Cancelada").length;

  if (state.pets.length === 0) {
    banner.innerHTML = `
      <div>
        <strong>Sin mascota registrada aún</strong>
        <p>Registra sus datos y observaciones antes de agendar.</p>
      </div>
      <button type="button" class="btn-outline" onclick="navigateTo('pets')">Registrar</button>
    `;
  } else {
    const pet = state.pets[0];
    banner.innerHTML = `
      <div>
        <strong>🐾 ${pet.name} (${pet.species})</strong>
        <p>${pet.breed} · ${activeCount} cita(s) activa(s)</p>
      </div>
      <button type="button" class="btn-outline" onclick="navigateTo('catalog')">Ver catálogo</button>
    `;
  }
}

function openCatalogWithFilter(category) {
  state.selectedCategory = category;
  navigateTo("catalog");
}

function initCatalog() {
  document.getElementById("searchInput").addEventListener("input", (e) => {
    state.searchQuery = e.target.value.toLowerCase().trim();
    renderCatalog();
  });

  document.querySelectorAll("#filterChips .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.selectedCategory = chip.dataset.category;
      renderCatalog();
    });
  });
}

function renderCatalog() {
  document.querySelectorAll("#filterChips .chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.category === state.selectedCategory);
  });

  const filtered = PROVIDERS.filter((p) => {
    const matchesCat = state.selectedCategory === "Todos" || p.category === state.selectedCategory;
    const matchesText =
      p.name.toLowerCase().includes(state.searchQuery) ||
      p.service.toLowerCase().includes(state.searchQuery) ||
      p.address.toLowerCase().includes(state.searchQuery) ||
      p.category.toLowerCase().includes(state.searchQuery);
    return matchesCat && matchesText;
  });

  document.getElementById("resultsCount").textContent =
    `${filtered.length} proveedor${filtered.length === 1 ? "" : "es"} cerca de ti`;

  document.getElementById("providerList").innerHTML = filtered
    .map(
      (p) => `
      <article class="provider-card" onclick="selectProvider(${p.id})">
        <div class="provider-top">
          <div class="provider-avatar">${p.avatar}</div>
          <div class="provider-info">
            <h3>${p.name}</h3>
            <p class="provider-meta">${p.category} · ${p.distance}</p>
          </div>
          <div class="provider-rating">
            <span class="stars">★★★★★</span>
            <span>${p.rating}</span>
          </div>
        </div>
        <div class="provider-bottom">
          <span>${p.service}</span>
          <span class="price-tag">${formatCOP(p.price)} <small>COP</small></span>
        </div>
      </article>
    `
    )
    .join("");
}

function selectProvider(providerId) {
  state.selectedProvider = PROVIDERS.find((p) => p.id === providerId) || PROVIDERS[0];
  const monthObj = MONTHS_DATA[state.monthIndex];
  const bookedForDay = getBookedSlots(state.selectedProvider.name, `${state.selectedDay} de ${monthObj.label}`);
  const firstFree = TIME_SLOTS.find((s) => !bookedForDay.includes(s));
  if (firstFree) state.selectedSlot = firstFree;
  navigateTo("booking");
}

// =====================================================
// FICHA DE SERVICIO Y CALENDARIO (CON BLOQUEO DE TURNOS)
// =====================================================
function getBookedSlots(providerName, dateStr) {
  return state.appointments
    .filter((a) => a.providerName === providerName && a.date === dateStr && a.status !== "Cancelada")
    .map((a) => a.time);
}

function initBooking() {
  document.getElementById("prevMonthBtn").addEventListener("click", () => {
    state.monthIndex = (state.monthIndex - 1 + MONTHS_DATA.length) % MONTHS_DATA.length;
    state.selectedDay = MONTHS_DATA[state.monthIndex].availableDays[2] || MONTHS_DATA[state.monthIndex].availableDays[0];
    renderCalendar();
  });

  document.getElementById("nextMonthBtn").addEventListener("click", () => {
    state.monthIndex = (state.monthIndex + 1) % MONTHS_DATA.length;
    state.selectedDay = MONTHS_DATA[state.monthIndex].availableDays[0];
    renderCalendar();
  });

  document.getElementById("confirmBookingBtn").addEventListener("click", handleConfirmBooking);
}

function renderBookingView() {
  const p = state.selectedProvider;
  document.getElementById("providerDetailCard").innerHTML = `
    <div class="provider-top">
      <div class="provider-avatar">${p.avatar}</div>
      <div class="provider-info">
        <h3>${p.name}</h3>
        <p class="provider-meta">${p.category} · ${p.distance}</p>
        <p class="provider-meta">⭐ <strong>${p.rating}</strong> (${p.reviews} opiniones)</p>
      </div>
    </div>
    <h3 style="margin-top:8px;">${p.service}</h3>
    <p class="subtitle" style="margin-top:4px;">${p.description}</p>
    <div class="badge-row">
      <span class="soft-badge">${p.modality}</span>
      <span class="soft-badge">${p.duration}</span>
    </div>
    <p class="provider-meta">📍 ${p.address}</p>
  `;

  const petBox = document.getElementById("bookingPetBox");
  if (state.pets.length === 0) {
    petBox.classList.add("warning");
    petBox.innerHTML = `
      <strong>⚠️ Paso previo requerido</strong>
      <p class="subtitle" style="margin:4px 0 10px;">Debes registrar tu mascota y sus observaciones médicas o conductuales antes de confirmar.</p>
      <button type="button" class="btn-outline" onclick="goRegisterPetFromBooking()">+ Registrar mascota ahora</button>
    `;
  } else {
    petBox.classList.remove("warning");
    if (!state.selectedPetId || !state.pets.some((pet) => pet.id === state.selectedPetId)) {
      state.selectedPetId = state.pets[0].id;
    }
    petBox.innerHTML = `
      <label class="field-label" for="bookingPetSelect">Mascota asociada a la cita</label>
      <select id="bookingPetSelect" class="plain-input" style="margin-top:6px;" onchange="changeSelectedPet(this.value)">
        ${state.pets
          .map(
            (pet) =>
              `<option value="${pet.id}" ${pet.id === state.selectedPetId ? "selected" : ""}>
                ${pet.name} (${pet.species} · ${pet.breed})
              </option>`
          )
          .join("")}
      </select>
    `;
  }

  document.getElementById("bookingPrice").innerHTML = `${formatCOP(p.price)} <small>COP</small>`;
  renderCalendar();
}

function goRegisterPetFromBooking() {
  state.pendingBookingReturn = true;
  navigateTo("pets");
}

function changeSelectedPet(petId) {
  state.selectedPetId = Number(petId);
  renderBookingSummary();
}

function renderCalendar() {
  const monthObj = MONTHS_DATA[state.monthIndex];
  const p = state.selectedProvider;
  document.getElementById("calendarMonthLabel").textContent = monthObj.label;

  const daysContainer = document.getElementById("calendarDays");
  daysContainer.innerHTML = "";

  for (let i = 0; i < monthObj.offset; i++) {
    daysContainer.appendChild(document.createElement("span"));
  }

  for (let day = 1; day <= monthObj.daysInMonth; day++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day";

    if (monthObj.availableDays.includes(day)) {
      btn.classList.add("available");
      if (day === state.selectedDay) btn.classList.add("selected");
      btn.innerHTML = `<span>${day}</span><i class="day-dot"></i>`;
      btn.addEventListener("click", () => {
        state.selectedDay = day;
        const booked = getBookedSlots(p.name, `${day} de ${monthObj.label}`);
        const free = TIME_SLOTS.find((s) => !booked.includes(s));
        if (free) state.selectedSlot = free;
        renderCalendar();
      });
    } else {
      btn.disabled = true;
      btn.innerHTML = `<span>${day}</span><i class="day-dot"></i>`;
    }
    daysContainer.appendChild(btn);
  }

  const dateStr = `${state.selectedDay} de ${monthObj.label}`;
  const bookedSlots = getBookedSlots(p.name, dateStr);

  document.getElementById("selectedDateLabel").textContent = `Horarios · día ${state.selectedDay}`;
  document.getElementById("timeSlots").innerHTML = TIME_SLOTS.map((slot) => {
    const isBooked = bookedSlots.includes(slot);
    const isActive = !isBooked && slot === state.selectedSlot;
    return `
      <button type="button"
        class="slot-btn ${isBooked ? "booked" : ""} ${isActive ? "active" : ""}"
        ${isBooked ? "disabled title='Horario ya reservado'" : `onclick="selectTimeSlot('${slot}')"`}>
        ${slot}
      </button>
    `;
  }).join("");

  renderBookingSummary();
}

function selectTimeSlot(slot) {
  state.selectedSlot = slot;
  renderCalendar();
}

function renderBookingSummary() {
  const monthObj = MONTHS_DATA[state.monthIndex];
  const p = state.selectedProvider;
  const pet = state.pets.find((item) => item.id === state.selectedPetId);
  const dateStr = `${state.selectedDay} de ${monthObj.label}`;
  const bookedSlots = getBookedSlots(p.name, dateStr);
  const isSlotTaken = bookedSlots.includes(state.selectedSlot);

  const confirmBtn = document.getElementById("confirmBookingBtn");
  if (isSlotTaken) {
    confirmBtn.disabled = true;
    confirmBtn.textContent = "Selecciona otro horario disponible";
  } else {
    confirmBtn.disabled = false;
    confirmBtn.textContent = "Confirmar y Reservar →";
  }

  document.getElementById("bookingSummaryBox").innerHTML = `
    <strong>📅 ${dateStr} · ${state.selectedSlot}</strong>
    <p style="margin-top:3px;">${p.service} con ${p.name}${pet ? ` · Mascota: <strong>${pet.name}</strong>` : ""}</p>
  `;
}

function handleConfirmBooking() {
  if (state.pets.length === 0) {
    showToast("Primero registra tu mascota para poder confirmar la reserva.");
    goRegisterPetFromBooking();
    return;
  }

  const pet = state.pets.find((item) => item.id === state.selectedPetId) || state.pets[0];
  const monthObj = MONTHS_DATA[state.monthIndex];
  const p = state.selectedProvider;
  const dateStr = `${state.selectedDay} de ${monthObj.label}`;

  const alreadyTaken = getBookedSlots(p.name, dateStr).includes(state.selectedSlot);
  if (alreadyTaken) {
    showToast("Ese horario ya está reservado para este proveedor. Elige otro.");
    renderCalendar();
    return;
  }

  state.appointments.unshift({
    id: Date.now(),
    providerName: p.name,
    category: p.category,
    service: p.service,
    date: dateStr,
    time: state.selectedSlot,
    price: p.price,
    petId: pet.id,
    petName: pet.name,
    petNotes: pet.notes,
    status: "Pendiente"
  });

  saveState();
  document.getElementById("notifDot").classList.remove("hidden");
  showToast(`¡Reserva creada en estado Pendiente para ${pet.name}!`);
  navigateTo("appointments");
}

// =====================================================
// REGISTRO Y EDICIÓN DE MASCOTAS (HU-01)
// =====================================================
function initPets() {
  document.getElementById("petForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const editId = document.getElementById("editingPetId").value;
    const nameInput = document.getElementById("petName");
    const speciesInput = document.getElementById("petSpecies");
    const breedInput = document.getElementById("petBreed");
    const notesInput = document.getElementById("petNotes");

    const name = nameInput.value.trim();
    const species = speciesInput.value;
    const breed = breedInput.value.trim();
    const notes = notesInput.value.trim();

    let valid = true;
    if (!name) {
      setFieldError(nameInput, document.getElementById("errPetName"), "El nombre de la mascota es obligatorio.");
      valid = false;
    } else {
      setFieldError(nameInput, document.getElementById("errPetName"), "");
    }

    if (!breed) {
      setFieldError(breedInput, document.getElementById("errPetBreed"), "Indica la raza o tipo de mascota.");
      valid = false;
    } else {
      setFieldError(breedInput, document.getElementById("errPetBreed"), "");
    }

    if (!notes) {
      setFieldError(notesInput, document.getElementById("errPetNotes"), "Incluye observaciones médicas o conductuales (o indica 'Sin novedades').");
      valid = false;
    } else {
      setFieldError(notesInput, document.getElementById("errPetNotes"), "");
    }

    if (!valid) return;

    if (editId) {
      const pet = state.pets.find((p) => p.id === Number(editId));
      if (pet) {
        pet.name = name;
        pet.species = species;
        pet.breed = breed;
        pet.notes = notes;
        state.appointments.forEach((a) => {
          if (a.petId === pet.id) {
            a.petName = name;
            a.petNotes = notes;
          }
        });
      }
      cancelPetEdit();
      saveState();
      showToast(`Perfil de ${name} actualizado.`);
      renderPetsView();
      return;
    }

    const newPet = { id: Date.now(), name, species, breed, notes };
    state.pets.push(newPet);
    state.selectedPetId = newPet.id;
    saveState();
    e.target.reset();

    if (state.pendingBookingReturn) {
      state.pendingBookingReturn = false;
      showToast(`Perfil de ${name} guardado. Ya puedes confirmar tu reserva.`);
      navigateTo("booking");
    } else {
      showToast(`Perfil de ${name} guardado correctamente.`);
      renderPetsView();
    }
  });
}

function startEditPet(petId) {
  const pet = state.pets.find((p) => p.id === petId);
  if (!pet) return;
  document.getElementById("editingPetId").value = pet.id;
  document.getElementById("petName").value = pet.name;
  document.getElementById("petSpecies").value = pet.species;
  document.getElementById("petBreed").value = pet.breed;
  document.getElementById("petNotes").value = pet.notes;
  document.getElementById("petFormTitle").textContent = `Editar perfil de ${pet.name}`;
  document.getElementById("savePetBtn").textContent = "Guardar cambios de mascota";
  document.getElementById("cancelEditPetBtn").classList.remove("hidden");
  document.getElementById("petForm").scrollIntoView({ behavior: "smooth" });
}

function cancelPetEdit() {
  document.getElementById("editingPetId").value = "";
  document.getElementById("petForm").reset();
  document.getElementById("petFormTitle").textContent = "Registrar nueva mascota";
  document.getElementById("savePetBtn").textContent = "Guardar perfil de mascota";
  document.getElementById("cancelEditPetBtn").classList.add("hidden");
}

function deletePet(petId) {
  state.pets = state.pets.filter((p) => p.id !== petId);
  if (state.selectedPetId === petId) {
    state.selectedPetId = state.pets[0]?.id || null;
  }
  saveState();
  showToast("Mascota eliminada del perfil.");
  renderPetsView();
}

function renderPetsView() {
  const container = document.getElementById("registeredPetsList");
  if (state.pets.length === 0) {
    container.innerHTML = `
      <div class="pet-item-card">
        <strong>Sin mascotas registradas</strong>
        <p class="subtitle">Completa el formulario inferior para asociar tu mascota a tus reservas.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = state.pets
    .map(
      (pet) => `
      <article class="pet-item-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <h3>${pet.species === "Perro" ? "🐶" : "🐱"} ${pet.name}</h3>
          <span class="soft-badge">${pet.species} · ${pet.breed}</span>
        </div>
        <p class="subtitle" style="margin-top:8px;">
          <strong>Observaciones médicas/conductuales:</strong> ${pet.notes}
        </p>
        <div class="card-actions-row">
          <button type="button" class="btn-outline" onclick="startEditPet(${pet.id})">✏️ Editar</button>
          <button type="button" class="btn-danger-soft" onclick="deletePet(${pet.id})">Eliminar</button>
        </div>
      </article>
    `
    )
    .join("");
}

// =====================================================
// MIS CITAS / SOLICITUDES (PROPIETARIO Y PROVEEDOR)
// =====================================================
function renderAppointmentsView() {
  const isProvider = state.currentUser?.role === "Proveedor";
  document.getElementById("appointmentsTitle").textContent =
    isProvider ? "Solicitudes de citas" : "Mis citas";
  document.getElementById("appointmentsSubtitle").textContent = isProvider
    ? "Revisa las reservas recibidas y las observaciones médicas o conductuales de cada mascota."
    : "Consulta el estado de tus solicitudes, confirma o cancela turnos agendados.";

  const list = document.getElementById("appointmentsList");
  if (state.appointments.length === 0) {
    list.innerHTML = `
      <div class="appointment-card">
        <strong>No hay citas registradas</strong>
        <p class="subtitle" style="margin:6px 0 12px;">
          ${isProvider ? "Aún no se han agendado servicios en el MVP." : "Explora el catálogo para reservar tu primera cita."}
        </p>
        ${
          !isProvider
            ? `<button type="button" class="btn btn-primary" onclick="navigateTo('catalog')">Explorar servicios</button>`
            : ""
        }
      </div>
    `;
    return;
  }

  list.innerHTML = state.appointments
    .map((app) => {
      const badgeClass =
        app.status === "Confirmada" ? "confirmed" : app.status === "Cancelada" ? "cancelled" : "";
      return `
        <article class="appointment-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
            <strong>${app.service}</strong>
            <span class="status-badge ${badgeClass}">${app.status}</span>
          </div>
          <p class="provider-meta">Especialista: <strong>${app.providerName}</strong> (${app.category})</p>
          <p class="provider-meta">📅 ${app.date} · ⏰ ${app.time}</p>
          <p class="provider-meta">🐾 Mascota: <strong>${app.petName}</strong></p>
          <p class="provider-meta" style="margin-top:4px;">📝 Obs. médicas/conductuales: <strong>${app.petNotes}</strong></p>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; padding-top:8px; border-top:1px solid #F1F5F9; gap:8px; flex-wrap:wrap;">
            <span class="price-tag">${formatCOP(app.price)} COP</span>
            <div class="card-actions-row" style="margin-top:0;">
              ${
                app.status === "Pendiente"
                  ? `<button type="button" class="btn-outline" onclick="changeAppointmentStatus(${app.id}, 'Confirmada')">Confirmar cita</button>`
                  : ""
              }
              ${
                app.status !== "Cancelada"
                  ? `<button type="button" class="btn-danger-soft" onclick="changeAppointmentStatus(${app.id}, 'Cancelada')">Cancelar</button>`
                  : ""
              }
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function changeAppointmentStatus(appointmentId, nextStatus) {
  const item = state.appointments.find((a) => a.id === appointmentId);
  if (!item) return;
  item.status = nextStatus;
  saveState();
  showToast(`Cita marcada como ${nextStatus}.`);
  renderAppointmentsView();
}

// =====================================================
// PERFIL Y REINICIO DE DEMO
// =====================================================
function renderProfileView() {
  const u = state.currentUser || {
    name: "Laura Martínez",
    email: "laura.martinez@gmail.com",
    phone: "+57 300 123 4567",
    role: "Propietario"
  };

  document.getElementById("profileCard").innerHTML = `
    <h3>${u.name}</h3>
    <p class="subtitle" style="margin-top:4px;">Rol activo: <strong>${u.role}</strong></p>
    <p class="subtitle">Correo: ${u.email}</p>
    <p class="subtitle" style="margin-bottom:14px;">Teléfono: ${u.phone}</p>
    <button type="button" class="btn-outline" onclick="logoutUser()">Cerrar sesión</button>
  `;
}

function logoutUser() {
  state.currentUser = null;
  saveState();
  updateTopbarUser();
  navigateTo("login");
}

function resetDemoData() {
  localStorage.removeItem("petcare_user");
  localStorage.removeItem("petcare_pets");
  localStorage.removeItem("petcare_appointments");
  state.currentUser = null;
  state.pets = [];
  state.appointments = [];
  state.selectedPetId = null;
  updateTopbarUser();
  showToast("Datos de demostración restablecidos.");
  navigateTo("login");
}

// =====================================================
// INICIALIZACIÓN
// =====================================================
document.addEventListener("DOMContentLoaded", () => {
  initAuth();
  initCatalog();
  initBooking();
  initPets();

  document.getElementById("shieldBtn").addEventListener("click", () => {
    showToast("Acceso protegido con validación de rol y sesión en PetCare.");
  });

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo(btn.dataset.view));
  });

  document.getElementById("notifBtn").addEventListener("click", () => {
    document.getElementById("notifDot").classList.add("hidden");
    const active = state.appointments.filter((a) => a.status !== "Cancelada").length;
    showToast(active > 0 ? `Tienes ${active} cita(s) activa(s) en PetCare.` : "Sin notificaciones nuevas.");
  });

  updateTopbarUser();
  navigateTo(state.currentUser ? (state.currentUser.role === "Proveedor" ? "appointments" : "home") : "login");
});