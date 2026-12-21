
/* =====================================
   SHORTLET BY ZARA
   BOOKING MANAGEMENT SYSTEM
===================================== */

const STORAGE = {
  bookings: "zara_bookings",
  apartments: "zara_apartments",
  settings: "zara_settings"
};

let bookings = JSON.parse(localStorage.getItem(STORAGE.bookings) || "[]");
let apartments = JSON.parse(localStorage.getItem(STORAGE.apartments) || "[]");
let settings = JSON.parse(localStorage.getItem(STORAGE.settings) || "{}");

let currentDocumentId = null;
let currentDocumentType = "invoice";

const houseRules = [
  "No smoking in the apartment.",
  "No large gatherings.",
  "No pets allowed.",
  "Kindly adhere to the check-in and check-out times.",
  "Return key / card before check-out.",
  "No loud music or other activities that may disturb other residents.",
  "Any guest that damages or spoils any apartment facilities will be charged for it."
];

const $ = id => document.getElementById(id);

function saveData() {
  localStorage.setItem(STORAGE.bookings, JSON.stringify(bookings));
  localStorage.setItem(STORAGE.apartments, JSON.stringify(apartments));
  localStorage.setItem(STORAGE.settings, JSON.stringify(settings));
}

function money(amount) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2
  }).format(Number(amount) || 0);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2800);
}

function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function formatDate(date) {
  if (!date) return "—";

  const parts = date.split("-");
  if (parts.length !== 3) return date;

  return new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2])
  ).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function formatTime(time) {
  if (!time) return "—";

  const [hour, minute] = time.split(":");
  const date = new Date();
  date.setHours(Number(hour), Number(minute));

  return date.toLocaleTimeString("en-NG", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
}

function calculateNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;

  const start = new Date(checkIn + "T00:00:00");
  const end = new Date(checkOut + "T00:00:00");

  return Math.round((end - start) / 86400000);
}

function getBooking(id) {
  return bookings.find(item => item.id === id);
}

/* NAVIGATION */

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  const page = $(pageId);
  if (page) page.classList.add("active");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });

  const titles = {
    dashboard: "Dashboard",
    "new-booking": "New Reservation",
    bookings: "Guest Bookings",
    apartments: "Apartment Listings",
    settings: "Business Settings",
    "document-page": "Guest Document"
  };

  $("pageTitle").textContent = titles[pageId] || "Dashboard";
  $("sidebar").classList.remove("open");

  if (pageId === "dashboard") renderDashboard();
  if (pageId === "bookings") renderBookings();
  if (pageId === "apartments") renderApartments();
  if (pageId === "new-booking") populateApartmentSelect();
}

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.go));
});

$("menuButton").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

/* DATE AND PAYMENT CALCULATIONS */

function updateNights() {
  const nights = calculateNights(
    $("checkInDate").value,
    $("checkOutDate").value
  );

  $("numberOfNights").value =
    nights > 0 ? nights + (nights === 1 ? " night" : " nights") : "";

  return nights;
}

function updatePaymentTotals() {
  const accommodation = Number($("accommodationFee").value) || 0;
  const caution = Number($("cautionFee").value) || 0;
  const paid = Number($("amountPaid").value) || 0;

  const total = accommodation + caution;
  const balance = Math.max(0, total - paid);

  $("totalAmount").value = money(total);
  $("outstandingBalance").value = money(balance);
}

["checkInDate", "checkOutDate"].forEach(id => {
  $(id).addEventListener("change", updateNights);
});

["accommodationFee", "cautionFee", "amountPaid"].forEach(id => {
  $(id).addEventListener("input", updatePaymentTotals);
});

/* APARTMENT LISTINGS */

function populateApartmentSelect() {
  const select = $("apartmentSelect");
  const previousValue = select.value;

  select.innerHTML = '<option value="">Select an apartment</option>';

  apartments.forEach(apartment => {
    const option = document.createElement("option");
    option.value = apartment.id;
    option.textContent = apartment.name + " — " + apartment.type;
    select.appendChild(option);
  });

  if (apartments.some(item => item.id === previousValue)) {
    select.value = previousValue;
  }
}

$("apartmentSelect").addEventListener("change", () => {
  const apartment = apartments.find(
    item => item.id === $("apartmentSelect").value
  );

  if (!apartment) return;

  $("accommodationFee").value = apartment.price;
  $("cautionFee").value = apartment.caution || 0;
  updatePaymentTotals();
});

$("apartmentForm").addEventListener("submit", event => {
  event.preventDefault();

  const apartment = {
    id: createId(),
    name: $("apartmentName").value.trim(),
    type: $("apartmentType").value,
    address: $("apartmentAddress").value.trim(),
    price: Number($("defaultPrice").value),
    caution: Number($("defaultCaution").value) || 0,
    instructions: $("arrivalInstructions").value.trim(),
    createdAt: new Date().toISOString()
  };

  if (!apartment.name || !apartment.address) {
    showToast("Please complete the apartment details.");
    return;
  }

  apartments.push(apartment);
  saveData();

  $("apartmentForm").reset();
  $("defaultCaution").value = 0;

  renderApartments();
  populateApartmentSelect();
  renderDashboard();

  showToast("Apartment saved successfully.");
});

function renderApartments() {
  const container = $("apartmentList");

  if (!apartments.length) {
    container.innerHTML = `
      <div class="empty-icon">⌂</div>
      <h3>No apartments added</h3>
      <p>Your apartment listings will appear here.</p>
    `;
    return;
  }

  container.innerHTML = apartments.map(apartment => `
    <div class="apartment-card">
      <h4>${escapeHTML(apartment.name)}</h4>
      <p>
        ${escapeHTML(apartment.type)}<br>
        ${escapeHTML(apartment.address)}<br>
        Accommodation: ${money(apartment.price)}<br>
        Caution fee: ${money(apartment.caution)}
      </p>
      <div class="card-actions">
        <button onclick="deleteApartment('${apartment.id}')" class="danger-button">
          Delete Listing
        </button>
      </div>
    </div>
  `).join("");
}

function deleteApartment(id) {
  if (!confirm("Delete this apartment listing? Existing bookings will remain saved.")) {
    return;
  }

  apartments = apartments.filter(item => item.id !== id);

  saveData();
  renderApartments();
  populateApartmentSelect();
  renderDashboard();

  showToast("Apartment listing deleted.");
}

/* CREATE RESERVATION */

$("bookingForm").addEventListener("submit", event => {
  event.preventDefault();

  const apartment = apartments.find(
    item => item.id === $("apartmentSelect").value
  );

  if (!apartment) {
    showToast("Please select an apartment listing first.");
    return;
  }

  const guestName = $("guestName").value.trim();
  const guestPhone = $("guestPhone").value.trim();
  const checkIn = $("checkInDate").value;
  const checkOut = $("checkOutDate").value;
  const nights = calculateNights(checkIn, checkOut);

  const accommodation = Number($("accommodationFee").value);
  const caution = Number($("cautionFee").value) || 0;
  const paid = Number($("amountPaid").value);
  const total = accommodation + caution;

  if (!guestName || !guestPhone) {
    showToast("Enter the guest's name and phone number.");
    return;
  }

  if (nights <= 0) {
    showToast("Check-out must be after check-in.");
    return;
  }

  if (
    !Number.isFinite(accommodation) ||
    accommodation < 0 ||
    !Number.isFinite(paid) ||
    paid <= 0 ||
    paid > total ||
    total <= 0
  ) {
    showToast("Please check the payment amounts.");
    return;
  }

  const booking = {
    id: createId(),
    reference: "ZARA-" + Date.now().toString().slice(-7),
    guestName,
    guestPhone,
    apartmentId: apartment.id,
    apartmentName: apartment.name,
    apartmentType: apartment.type,
    apartmentAddress: apartment.address,
    arrivalInstructions: apartment.instructions || "",
    checkIn,
    checkInTime: $("checkInTime").value,
    checkOut,
    checkOutTime: $("checkOutTime").value,
    nights,
    accommodation,
    caution,
    total,
    amountPaid: paid,
    balance: total - paid,
    createdAt: new Date().toISOString()
  };

  bookings.unshift(booking);
  saveData();

  $("bookingForm").reset();
  $("numberOfNights").value = "";
  $("checkInTime").value = "13:00";
  $("checkOutTime").value = "12:00";
  updatePaymentTotals();

  renderDashboard();
  renderBookings();

  // Part payment = reservation invoice.
  // Full payment = booking confirmation.
  openDocument(
    booking.id,
    booking.balance <= 0 ? "confirmation" : "invoice"
  );

  showToast("Reservation saved successfully.");
});

/* DASHBOARD */

function renderDashboard() {
  $("totalBookings").textContent = bookings.length;

  $("paidBookings").textContent = bookings.filter(
    booking => booking.balance <= 0
  ).length;

  $("outstandingBookings").textContent = bookings.filter(
    booking => booking.balance > 0
  ).length;

  $("totalApartments").textContent = apartments.length;

  const recent = $("recentBookings");

  if (!bookings.length) {
    recent.innerHTML = `
      <div class="empty-icon">▤</div>
      <h3>No bookings yet</h3>
      <p>Your reservations will appear here.</p>
    `;
    return;
  }

  recent.innerHTML = bookings.slice(0, 5).map(booking => `
    <div class="booking-card">
      <h4>${escapeHTML(booking.guestName)}</h4>
      <p>
        ${escapeHTML(booking.apartmentName)}<br>
        ${formatDate(booking.checkIn)} – ${formatDate(booking.checkOut)}<br>
        Total: ${money(booking.total)}
      </p>
      <span class="payment-status ${booking.balance <= 0 ? "paid" : "pending"}">
        ${booking.balance <= 0 ? "Fully Paid" : "Balance Due"}
      </span>
      <div class="card-actions">
        ${booking.balance > 0
          ? `<button onclick="openDocument('${booking.id}', 'invoice')">View Invoice</button>`
          : `<button onclick="openDocument('${booking.id}', 'confirmation')">Booking Confirmation</button>`
        }
      </div>
    </div>
  `).join("");
}

/* GUEST BOOKINGS */

function renderBookings() {
  const container = $("allBookings");
  const search = $("bookingSearch").value.toLowerCase().trim();

  const filtered = bookings.filter(booking =>
    booking.guestName.toLowerCase().includes(search) ||
    booking.guestPhone.toLowerCase().includes(search) ||
    booking.reference.toLowerCase().includes(search) ||
    booking.apartmentName.toLowerCase().includes(search)
  );

  if (!filtered.length) {
    container.innerHTML = `
      <div class="empty-icon">▤</div>
      <h3>No reservations found</h3>
      <p>Create a reservation to see it here.</p>
    `;
    return;
  }

  container.innerHTML = filtered.map(booking => `
    <div class="booking-card">
      <h4>${escapeHTML(booking.guestName)}</h4>
      <p>
        Booking reference: ${escapeHTML(booking.reference)}<br>
        Phone: ${escapeHTML(booking.guestPhone)}<br>
        Apartment: ${escapeHTML(booking.apartmentName)}<br>
        Stay: ${formatDate(booking.checkIn)} – ${formatDate(booking.checkOut)}<br>
        Number of nights: ${booking.nights}<br>
        Total: ${money(booking.total)}<br>
        Amount paid: ${money(booking.amountPaid)}<br>
        Outstanding: ${money(booking.balance)}
      </p>

      <span class="payment-status ${booking.balance <= 0 ? "paid" : "pending"}">
        ${booking.balance <= 0 ? "Fully Paid" : "Payment Outstanding"}
      </span>

      <div class="card-actions">
        <button onclick="openDocument('${booking.id}', 'invoice')">
          Reservation Invoice
        </button>

        ${booking.balance > 0
          ? `<button onclick="recordPayment('${booking.id}')">Record Payment</button>`
          : `<button onclick="openDocument('${booking.id}', 'confirmation')">Booking Confirmation</button>`
        }

        <button onclick="deleteBooking('${booking.id}')" class="danger-button">
          Delete
        </button>
      </div>
    </div>
  `).join("");
}

$("bookingSearch").addEventListener("input", renderBookings);

/* RECORD ADDITIONAL PAYMENT */

function recordPayment(id) {
  const booking = getBooking(id);
  if (!booking) return;

  if (booking.balance <= 0) {
    showToast("This booking is already fully paid.");
    return;
  }

  const answer = prompt(
    "Outstanding balance: " + money(booking.balance) +
    "\n\nEnter the additional payment received (NGN):"
  );

  if (answer === null) return;

  const payment = Number(answer);

  if (!Number.isFinite(payment) || payment <= 0) {
    showToast("Enter a valid payment amount.");
    return;
  }

  if (payment > booking.balance) {
    showToast("Payment cannot exceed the outstanding balance.");
    return;
  }

  booking.amountPaid += payment;
  booking.balance = Math.max(0, booking.total - booking.amountPaid);

  saveData();
  renderBookings();
  renderDashboard();

  if (booking.balance === 0) {
    showToast("Full payment received! Booking confirmation is now available.");
  } else {
    showToast("Payment recorded. Balance: " + money(booking.balance));
  }
}

/* DELETE BOOKING */

function deleteBooking(id) {
  if (!confirm("Are you sure you want to delete this booking?")) return;

  bookings = bookings.filter(item => item.id !== id);

  saveData();
  renderBookings();
  renderDashboard();

  showToast("Booking deleted.");
}

/* DOCUMENT GENERATION */

function openDocument(id, type) {
  const booking = getBooking(id);
  if (!booking) return;

  if (type === "confirmation" && booking.balance > 0) {
    alert(
      "Booking confirmation is locked until the guest completes full payment.\n\nOutstanding balance: " +
      money(booking.balance)
    );
    return;
  }

  currentDocumentId = id;
  currentDocumentType = type;

  $("documentPageTitle").textContent =
    type === "invoice" ? "Reservation Invoice" : "Booking Confirmation";

  $("documentPageDescription").textContent =
    type === "invoice"
      ? "Reservation payment document for the guest."
      : "Final booking confirmation for the guest.";

  renderDocument(booking, type);
  showPage("document-page");
}

function renderDocument(booking, type) {
  const businessName = settings.businessName || "SHORTLET BY ZARA";
  const businessPhone = settings.businessPhone || "";
  const businessEmail = settings.businessEmail || "";

  const isInvoice = type === "invoice";

  const ruleHTML = houseRules.map(rule =>
    `<li>${escapeHTML(rule)}</li>`
  ).join("");

  const arrivalHTML = booking.arrivalInstructions
    ? escapeHTML(booking.arrivalInstructions)
    : "Upon arrival, kindly submit your name at the reception and let them know you are checking in through Shortlet by Zara. If you experience any difficulty locating the apartment, please feel free to call or send a message.";

  const addressHTML = isInvoice ? "" : `
    <div class="document-section">
      <h3>APARTMENT ADDRESS</h3>
      <p>${escapeHTML(booking.apartmentAddress)}</p>
    </div>
  `;

  const noticeHTML = isInvoice ? `
    <div class="document-notice">
      Outstanding balances must be settled before check-in.
    </div>
  ` : `
    <div class="document-notice">
      Your booking is confirmed. Thank you for choosing ${escapeHTML(businessName)}.
    </div>
  `;

  const confirmationHTML = isInvoice ? "" : `
    <div class="document-section">
      <h3>ARRIVAL INSTRUCTIONS</h3>
      <p>${arrivalHTML}</p>
    </div>
    <div class="document-section">
      <h3>HOUSE RULES & REGULATIONS</h3>
      <ol>${ruleHTML}</ol>
    </div>
  `;

  $("documentPreview").innerHTML = `
    <div class="invoice-document">
      <div class="doc-header">
        <div>
          <div class="doc-brand-mark">Z</div>
          <h2>${escapeHTML(businessName)}</h2>
          <p>SHORTLET ACCOMMODATION SERVICES</p>
        </div>
        <div class="doc-heading">
          <span>${isInvoice ? "RESERVATION INVOICE" : "BOOKING CONFIRMATION"}</span>
          <small>${escapeHTML(booking.reference)}</small>
        </div>
      </div>

      <div class="doc-gold-line"></div>

      <div class="doc-contact">
        ${businessPhone ? `<span>Phone: ${escapeHTML(businessPhone)}</span>` : ""}
        ${businessEmail ? `<span>Email: ${escapeHTML(businessEmail)}</span>` : ""}
      </div>

      <div class="doc-section">
        <h3>GUEST INFORMATION</h3>
        <div class="doc-grid">
          <div><small>GUEST NAME</small><strong>${escapeHTML(booking.guestName)}</strong></div>
          <div><small>PHONE NUMBER</small><strong>${escapeHTML(booking.guestPhone)}</strong></div>
          <div><small>APARTMENT</small><strong>${escapeHTML(booking.apartmentName)}</strong></div>
          <div><small>APARTMENT TYPE</small><strong>${escapeHTML(booking.apartmentType)}</strong></div>
        </div>
      </div>

      ${addressHTML}

      <div class="document-section">
        <h3>RESERVATION DETAILS</h3>
        <div class="doc-grid">
          <div><small>CHECK-IN DATE</small><strong>${formatDate(booking.checkIn)}</strong></div>
          <div><small>CHECK-IN TIME</small><strong>${formatTime(booking.checkInTime)}</strong></div>
          <div><small>CHECK-OUT DATE</small><strong>${formatDate(booking.checkOut)}</strong></div>
          <div><small>CHECK-OUT TIME</small><strong>${formatTime(booking.checkOutTime)}</strong></div>
          <div><small>NUMBER OF NIGHTS</small><strong>${booking.nights} ${booking.nights === 1 ? "Night" : "Nights"}</strong></div>
        </div>
      </div>

      <div class="document-section">
        <h3>PAYMENT SUMMARY</h3>
        <div class="doc-payment-row">
          <span>Accommodation Fee</span>
          <strong>${money(booking.accommodation)}</strong>
        </div>
        <div class="doc-payment-row">
          <span>Refundable Caution Fee</span>
          <strong>${money(booking.caution)}</strong>
        </div>
        <div class="doc-payment-row doc-total">
          <span>Total Booking Amount</span>
          <strong>${money(booking.total)}</strong>
        </div>
        <div class="doc-payment-row">
          <span>Amount Paid</span>
          <strong>${money(booking.amountPaid)}</strong>
        </div>
        <div class="doc-payment-row doc-balance">
          <span>Outstanding Balance</span>
          <strong>${money(booking.balance)}</strong>
        </div>
      </div>

      ${noticeHTML}
      ${confirmationHTML}

      <div class="doc-footer">
        <strong>Thank you for choosing ${escapeHTML(businessName)}.</strong>
        <p>We appreciate your reservation and look forward to hosting you.</p>
        <small>Document generated on ${new Date().toLocaleDateString("en-NG", {
          day: "numeric",
          month: "long",
          year: "numeric"
        })}</small>
      </div>
    </div>
  `;
}

/* DOCUMENT ACTIONS */

$("backToBookings").addEventListener("click", () => showPage("bookings"));

$("printDocument").addEventListener("click", () => window.print());

function getDocumentText() {
  return $("documentPreview").innerText;
}

$("copyDocument").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(getDocumentText());
    showToast("Document details copied.");
  } catch (error) {
    const textArea = document.createElement("textarea");
    textArea.value = getDocumentText();
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand("copy");
    textArea.remove();
    showToast("Document details copied.");
  }
});

/* BUSINESS SETTINGS */

function loadSettings() {
  $("businessName").value = settings.businessName || "SHORTLET BY ZARA";
  $("businessPhone").value = settings.businessPhone || "";
  $("businessEmail").value = settings.businessEmail || "";
}

$("settingsForm").addEventListener("submit", event => {
  event.preventDefault();

  settings = {
    businessName: $("businessName").value.trim() || "SHORTLET BY ZARA",
    businessPhone: $("businessPhone").value.trim(),
    businessEmail: $("businessEmail").value.trim()
  };

  localStorage.setItem(STORAGE.settings, JSON.stringify(settings));
  showToast("Business settings saved.");
});

/* PDF GENERATION */

function getPDFFileName() {
  const booking = getBooking(currentDocumentId);
  if (!booking) return "Shortlet-By-Zara.pdf";

  const type = currentDocumentType === "invoice"
    ? "Reservation-Invoice"
    : "Booking-Confirmation";

  const guest = booking.guestName
    .trim()
    .replace(/[^a-z0-9]+/gi, "-");

  return `Shortlet-By-Zara-${type}-${guest}.pdf`;
}

function createBookingPDF() {
  const booking = getBooking(currentDocumentId);

  if (!booking) {
    throw new Error("Please open a booking document first.");
  }

  if (currentDocumentType === "confirmation" && booking.balance > 0) {
    throw new Error("Full payment is required before creating a booking confirmation.");
  }

  const PDF = window.jspdf && window.jspdf.jsPDF;

  if (!PDF) {
    throw new Error("PDF library not loaded. Please check your internet connection and refresh.");
  }

  const pdf = new PDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 17;
  const usableWidth = pageWidth - margin * 2;
  let y = 20;

  const businessName = settings.businessName || "SHORTLET BY ZARA";
  const isInvoice = currentDocumentType === "invoice";

  function addPageIfNeeded(height = 8) {
    if (y + height > pageHeight - 17) {
      pdf.addPage();
      y = 20;
    }
  }

  function addText(text, options = {}) {
    const {
      size = 9,
      bold = false,
      color = [55, 55, 55],
      gap = 5,
      indent = 0
    } = options;

    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(...color);

    const safeText = String(text ?? "")
      .replace(/₦/g, "NGN ")
      .replace(/[–—]/g, "-");

    const wrapped = pdf.splitTextToSize(
      safeText,
      usableWidth - indent
    );

    wrapped.forEach(line => {
      addPageIfNeeded(gap + 2);
      pdf.text(line, margin + indent, y);
      y += gap;
    });
  }

  function addSection(title) {
    y += 3;
    addText(title, {
      size: 10,
      bold: true,
      color: [16, 28, 53],
      gap: 6
    });

    pdf.setDrawColor(210, 190, 145);
    pdf.setLineWidth(0.3);
    pdf.line(margin, y - 2, pageWidth - margin, y - 2);
    y += 2;
  }

  function addRow(label, value, bold = false) {
    addText(label + ": " + value, {
      size: bold ? 10 : 9,
      bold,
      color: bold ? [16, 28, 53] : [55, 55, 55],
      gap: 6,
      indent: 2
    });
  }

  // Brand heading
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(19);
  pdf.setTextColor(16, 28, 53);
  pdf.text(businessName, margin, y);

  y += 7;

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(110, 110, 110);
  pdf.text("SHORTLET ACCOMMODATION SERVICES", margin, y);

  y += 6;

  pdf.setDrawColor(196, 160, 83);
  pdf.setLineWidth(1);
  pdf.line(margin, y, pageWidth - margin, y);

  y += 10;

  addText(
    isInvoice ? "RESERVATION INVOICE" : "BOOKING CONFIRMATION",
    { size: 14, bold: true, color: [16, 28, 53], gap: 8 }
  );

  addText("Booking reference: " + booking.reference);
  y += 2;

  if (settings.businessPhone) {
    addText("Business phone: " + settings.businessPhone);
  }

  if (settings.businessEmail) {
    addText("Business email: " + settings.businessEmail);
  }

  addSection("GUEST INFORMATION");
  addRow("Guest name", booking.guestName);
  addRow("Phone number", booking.guestPhone);
  addRow("Apartment", booking.apartmentName);
  addRow("Apartment type", booking.apartmentType);

  // Address is only included in booking confirmation.
  if (!isInvoice) {
    addSection("APARTMENT ADDRESS");
    addText(booking.apartmentAddress);
  }

  addSection("RESERVATION DETAILS");
  addRow("Check-in date", formatDate(booking.checkIn));
  addRow("Check-in time", formatTime(booking.checkInTime));
  addRow("Check-out date", formatDate(booking.checkOut));
  addRow("Check-out time", formatTime(booking.checkOutTime));
  addRow(
    "Number of nights",
    booking.nights + (booking.nights === 1 ? " night" : " nights")
  );

  addSection("PAYMENT SUMMARY");
  addRow("Accommodation fee", money(booking.accommodation));
  addRow("Refundable caution fee", money(booking.caution));
  addRow("Total booking amount", money(booking.total), true);
  addRow("Amount paid", money(booking.amountPaid));
  addRow("Outstanding balance", money(booking.balance), true);

  if (isInvoice) {
    y += 4;
    addText(
      "Outstanding balances must be settled before check-in.",
      { size: 10, bold: true, color: [16, 28, 53], gap: 6 }
    );
  } else {
    y += 4;
    addText(
      "Your booking is confirmed. Thank you for choosing " + businessName + ".",
      { size: 10, bold: true, color: [16, 28, 53], gap: 6 }
    );

    addSection("ARRIVAL INSTRUCTIONS");

    addText(
      booking.arrivalInstructions ||
      "Upon arrival, kindly submit your name at the reception and let them know you are checking in through Shortlet by Zara. If you experience any difficulty locating the apartment, please feel free to call or send a message."
    );

    addSection("HOUSE RULES & REGULATIONS");

    houseRules.forEach((rule, index) => {
      addText((index + 1) + ". " + rule, {
        size: 9,
        gap: 6,
        indent: 2
      });
    });
  }

  y += 7;
  addText("Thank you for choosing " + businessName + ".", {
    size: 10,
    bold: true,
    color: [16, 28, 53],
    gap: 6
  });

  addText("Document generated on " + new Date().toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }), {
    size: 8,
    color: [110, 110, 110],
    gap: 5
  });

  return pdf.output("blob");
}

/* DOWNLOAD PDF */

$("downloadPDF").addEventListener("click", () => {
  const button = $("downloadPDF");

  try {
    button.disabled = true;
    button.textContent = "Creating PDF...";

    const blob = createBookingPDF();
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = getPDFFileName();

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 60000);

    showToast("PDF created successfully.");
  } catch (error) {
    alert(error.message || "PDF download failed.");
  } finally {
    button.disabled = false;
    button.textContent = "↓ Download PDF";
  }
});

/* SHARE PDF */

const shareButton = $("shareDocument");
const freshShareButton = shareButton.cloneNode(true);

shareButton.parentNode.replaceChild(freshShareButton, shareButton);

freshShareButton.addEventListener("click", async () => {
  try {
    freshShareButton.disabled = true;
    freshShareButton.textContent = "Creating PDF...";

    const blob = createBookingPDF();
    const file = new File(
      [blob],
      getPDFFileName(),
      { type: "application/pdf" }
    );

    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        title: "SHORTLET BY ZARA",
        text: "Please find your booking document attached.",
        files: [file]
      });
    } else {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = getPDFFileName();

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 60000);

      alert(
        "Your PDF has been created. Open it from your downloads and use your phone's Share button to send it."
      );
    }
  } catch (error) {
    if (error.name !== "AbortError") {
      alert(error.message || "PDF sharing failed.");
    }
  } finally {
    freshShareButton.disabled = false;
    freshShareButton.textContent = "↗ Share PDF";
  }
});

/* INITIAL STARTUP */

function startApp() {
  $("todayDate").textContent = new Date().toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  loadSettings();
  populateApartmentSelect();
  updatePaymentTotals();
  renderDashboard();
  renderBookings();
  renderApartments();

  showPage("dashboard");
}

startApp();
