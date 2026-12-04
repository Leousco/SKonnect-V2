
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    window.location.reload();
  }
});


const TOAST_DURATION = 3500;

function _positionToast(toast) {
  const card = document.querySelector(".login-card");
  if (!card) return;
  const r = card.getBoundingClientRect();
  const tw = toast.offsetWidth || 300;
  const gap = 10;
  toast.style.left = Math.round(r.left + r.width / 2 - tw / 2) + "px";
  toast.style.top  = Math.round(r.top - toast.offsetHeight - gap) + "px";
}

function showToast(message, type = "error") {
  const existing = document.querySelector(".sk-toast");
  if (existing) existing.remove();

  const title = type === "success" ? "Success" : "Error";
  const icon  = type === "success" ? "✔" : "✕";

  const toast = document.createElement("div");
  toast.className = `sk-toast sk-toast--${type}`;
  toast.style.setProperty("--sk-toast-duration", TOAST_DURATION + "ms");
  toast.setAttribute("role", type === "success" ? "status" : "alert");
  toast.innerHTML = `
    <div class="sk-toast__body">
      <span class="sk-toast__badge" aria-hidden="true">${icon}</span>
      <div class="sk-toast__text">
        <span class="sk-toast__title">${title}</span>
        <span class="sk-toast__msg">${message}</span>
      </div>
      <button class="sk-toast__close" aria-label="Dismiss">&times;</button>
    </div>
    <div class="sk-toast__bar"></div>
  `;

  document.body.appendChild(toast);
  _positionToast(toast);                       // position before show so it doesn't jump
  requestAnimationFrame(() => {
    _positionToast(toast);                     // recalc after paint when height is known
    toast.classList.add("sk-toast--show");
  });

  toast.querySelector(".sk-toast__close").addEventListener("click", () => dismiss(toast));
  toast.addEventListener("mouseenter", () => toast.classList.add("sk-toast--paused"));
  toast.addEventListener("mouseleave", () => toast.classList.remove("sk-toast--paused"));

  const onResize = () => _positionToast(toast);
  window.addEventListener("resize", onResize);

  const timer = setTimeout(() => dismiss(toast), TOAST_DURATION);
  toast._dismissTimer = timer;
  toast._resizeHandler = onResize;
}

function dismiss(toast) {
  clearTimeout(toast._dismissTimer);
  window.removeEventListener("resize", toast._resizeHandler);
  toast.classList.remove("sk-toast--show");
  toast.addEventListener("transitionend", () => toast.remove(), { once: true });
}


function togglePassword(fieldId, icon) {
  const input = document.getElementById(fieldId);
  if (input.type === "password") {
    input.type = "text";
    icon.classList.remove("fa-eye");
    icon.classList.add("fa-eye-slash");
  } else {
    input.type = "password";
    icon.classList.remove("fa-eye-slash");
    icon.classList.add("fa-eye");
  }
}


let lockoutTimer = null;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0
    ? `${m}m ${String(s).padStart(2, "0")}s`
    : `${s}s`;
}

function showLockoutNotice(seconds) {
  const notice  = document.getElementById("lockout-notice");
  const timerEl = document.getElementById("lockout-timer");

  if (lockoutTimer) clearInterval(lockoutTimer);

  let remaining = seconds;

  function tick() {
    if (remaining <= 0) {
      clearInterval(lockoutTimer);
      lockoutTimer = null;
      notice.hidden = true;
      return;
    }
    timerEl.textContent = `Try again in ${formatTime(remaining)}`;
    remaining--;
  }

  notice.hidden = false;
  tick();
  lockoutTimer = setInterval(tick, 1000);
}

function clearLockoutNotice() {
  if (lockoutTimer) {
    clearInterval(lockoutTimer);
    lockoutTimer = null;
  }
  document.getElementById("lockout-notice").hidden = true;
}


const form          = document.getElementById("loginForm");
const emailInput    = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginBtn = document.querySelector(".login-btn");


emailInput.addEventListener("input", clearLockoutNotice);

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const email    = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    showToast("Please enter email and password.");
    return;
  }

  
  loginBtn.disabled = true;
  loginBtn.textContent = "Logging in...";

  fetch("../../backend/routes/auth.php", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      action:   "login",
      email:    email,
      password: password,
    }),
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.status === "banned") {
        resetLoginBtn();
        showBanModal(data.reason);
        return;
      }

      if (data.status === "locked") {
        resetLoginBtn();
        showToast(data.message);
        showLockoutNotice(data.remaining);
        return;
      }

      clearLockoutNotice();
      const otpSent = data.status === "unverified" && !data.redirect?.includes("email_error=1");
      showToast(data.message, data.status === "success" || otpSent ? "success" : "error");

      if (data.status === "success" || data.status === "unverified") {
        
        setTimeout(() => {
          window.location.replace(data.redirect);
        }, 1200);
      } else {
        resetLoginBtn();
      }
    })
    .catch(() => {
      resetLoginBtn();
      showToast("Server error. Please try again.");
    });
});

function resetLoginBtn() {
  loginBtn.disabled = false;
  loginBtn.textContent = "Login";
}


function showBanModal(reason) {
  const overlay = document.getElementById("ban-modal-overlay");
  document.getElementById("ban-modal-reason").textContent = reason || "No reason provided.";
  overlay.classList.add("is-open");
  overlay.setAttribute("aria-hidden", "false");
}

document.getElementById("ban-modal-close")?.addEventListener("click", () => {
  const overlay = document.getElementById("ban-modal-overlay");
  overlay.classList.remove("is-open");
  overlay.setAttribute("aria-hidden", "true");
});

document.getElementById("ban-modal-overlay")?.addEventListener("click", (e) => {
  if (e.target === e.currentTarget) {
    e.currentTarget.classList.remove("is-open");
    e.currentTarget.setAttribute("aria-hidden", "true");
  }
});
