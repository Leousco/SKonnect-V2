// ── Toast ────────────────────────────────────────────────────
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
  _positionToast(toast);
  requestAnimationFrame(() => {
    _positionToast(toast);
    toast.classList.add("sk-toast--show");
  });

  toast.querySelector(".sk-toast__close").addEventListener("click", () => dismissToast(toast));
  toast.addEventListener("mouseenter", () => toast.classList.add("sk-toast--paused"));
  toast.addEventListener("mouseleave", () => toast.classList.remove("sk-toast--paused"));

  const onResize = () => _positionToast(toast);
  window.addEventListener("resize", onResize);

  const timer = setTimeout(() => dismissToast(toast), TOAST_DURATION);
  toast._dismissTimer = timer;
  toast._resizeHandler = onResize;
}

function dismissToast(toast) {
  clearTimeout(toast._dismissTimer);
  window.removeEventListener("resize", toast._resizeHandler);
  toast.classList.remove("sk-toast--show");
  toast.addEventListener("transitionend", () => toast.remove(), { once: true });
}

// ── Form persistence (sessionStorage) ───────────────────────
const STORE_KEY = "reg_draft";

function saveDraft() {
  const draft = {
    tab:          activeStep,
    first_name:   document.getElementById("first_name").value,
    last_name:    document.getElementById("last_name").value,
    middle_name:  document.getElementById("middle_name").value,
    gender:       document.getElementById("gender").value,
    birth_date:   document.getElementById("birth_date").value,
    email:        document.getElementById("email").value,
  };
  sessionStorage.setItem(STORE_KEY, JSON.stringify(draft));
}

function clearDraft() {
  sessionStorage.removeItem(STORE_KEY);
}

function loadDraft() {
  let draft;
  try { draft = JSON.parse(sessionStorage.getItem(STORE_KEY)); } catch { return; }
  if (!draft) return;

  // Restore tab 1 fields
  if (draft.first_name)  document.getElementById("first_name").value  = draft.first_name;
  if (draft.last_name)   document.getElementById("last_name").value   = draft.last_name;
  if (draft.middle_name) document.getElementById("middle_name").value = draft.middle_name;
  if (draft.gender)      document.getElementById("gender").value      = draft.gender;
  if (draft.birth_date) {
    document.getElementById("birth_date").value = draft.birth_date;
    document.getElementById("birth_date").dispatchEvent(new Event("change"));
  }

  // Restore tab 2 fields
  if (draft.email) document.getElementById("email").value = draft.email;

  // Restore active tab (1 or 2 only — never restore into tab 3 mid-session)
  if (draft.tab === 2 && draft.first_name && draft.last_name && draft.gender && draft.birth_date) {
    // Carry personal info into hidden fields before showing tab 2
    document.getElementById("h_first_name").value  = draft.first_name.trim();
    document.getElementById("h_last_name").value   = draft.last_name.trim();
    document.getElementById("h_middle_name").value = (draft.middle_name || "").trim();
    document.getElementById("h_gender").value      = draft.gender;
    document.getElementById("h_birth_date").value  = draft.birth_date;
    document.getElementById("h_age").value         = document.getElementById("age").value;
    showTab(2);
  }
}

// ── Step indicator ───────────────────────────────────────────
let activeStep = 1;

function isStepComplete(step) {
  if (step === 1) {
    const firstName = document.getElementById("first_name").value.trim();
    const lastName = document.getElementById("last_name").value.trim();
    const gender = document.getElementById("gender").value;
    const birthDate = document.getElementById("birth_date").value;
    return Boolean(firstName && lastName && gender && birthDate);
  }

  if (step === 2) {
    const email = document.getElementById("email");
    return Boolean(
      email.value.trim() &&
      email.validity.valid &&
      pw.value &&
      pw.value.length >= 8 &&
      cpw.value &&
      pw.value === cpw.value &&
      privacy.checked
    );
  }

  return false;
}

function setStep(n) {
  activeStep = n;
  [1, 2, 3].forEach(i => {
    const el = document.getElementById("step-dot-" + i);
    if (!el) return;
    el.classList.remove("active", "done");
    const complete = isStepComplete(i);
    el.disabled = i >= n || !complete;
    if (i < n && complete) el.classList.add("done");
    else if (i === n) el.classList.add("active");

    if (i === n) el.setAttribute("aria-current", "step");
    else el.removeAttribute("aria-current");
  });
}

// ── Tab switching ────────────────────────────────────────────
function showTab(n) {
  [1, 2, 3].forEach(i => {
    const tab = document.getElementById("tab" + i);
    if (tab) tab.hidden = (i !== n);
  });
  const pageUrl = new URL(window.location.href);
  if (n === 3) pageUrl.searchParams.set("step", "verify");
  else pageUrl.searchParams.delete("step");
  window.history.replaceState(null, "", pageUrl);
  setStep(n);
}

document.querySelectorAll(".reg-step").forEach(button => {
  button.addEventListener("click", () => {
    const targetStep = Number(button.dataset.step);
    if (!button.disabled && targetStep < activeStep) showTab(targetStep);
  });
});

// ── Tab 1: Personal info ─────────────────────────────────────
const birthInput = document.getElementById("birth_date");
const ageValue   = document.getElementById("ageValue");
const ageUnit    = document.getElementById("ageUnit");
const ageHidden  = document.getElementById("age");

birthInput.addEventListener("change", function () {
  const today = new Date();
  const birth = new Date(this.value);
  if (isNaN(birth)) {
    ageValue.textContent = "—";
    ageUnit.textContent  = "";
    ageHidden.value      = "";
  } else {
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    if (age >= 0) {
      ageValue.textContent = age;
      ageUnit.textContent  = age === 1 ? "yr old" : "yrs old";
      ageHidden.value      = age;
    } else {
      ageValue.textContent = "—";
      ageUnit.textContent  = "";
      ageHidden.value      = "";
    }
  }
  checkTab1();
});

const btnToTab2 = document.getElementById("btn-to-tab2");

function checkTab1() {
  btnToTab2.disabled = !isStepComplete(1);
  setStep(activeStep);
}

["first_name", "last_name", "middle_name", "gender", "birth_date"].forEach(id => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("input",  () => { checkTab1(); saveDraft(); });
    el.addEventListener("change", () => { checkTab1(); saveDraft(); });
  }
});

btnToTab2.addEventListener("click", () => {
  // Carry Tab 1 values into hidden fields in the form
  document.getElementById("h_first_name").value  = document.getElementById("first_name").value.trim();
  document.getElementById("h_last_name").value   = document.getElementById("last_name").value.trim();
  document.getElementById("h_middle_name").value = document.getElementById("middle_name").value.trim();
  document.getElementById("h_gender").value      = document.getElementById("gender").value;
  document.getElementById("h_birth_date").value  = document.getElementById("birth_date").value;
  document.getElementById("h_age").value         = document.getElementById("age").value;
  showTab(2);
  saveDraft();
});

// ── Tab 2: Account details ───────────────────────────────────
const pw      = document.getElementById("password");
const cpw     = document.getElementById("confirm_password");
const pwMsg   = document.getElementById("pwMatchMsg");
const privacy = document.getElementById("privacyCheckbox");
const submitBtn = document.getElementById("submitBtn");

function checkMatch() {
  if (!cpw.value) {
    if (pw.value && pw.value.length < 8) {
      pwMsg.textContent = "Password must be at least 8 characters";
      pwMsg.className   = "pw-match-msg no-match";
    } else {
      pwMsg.textContent = "";
      pwMsg.className   = "pw-match-msg";
    }
  } else if (pw.value === cpw.value && pw.value.length >= 8) {
    pwMsg.textContent = "✓ Passwords match";
    pwMsg.className   = "pw-match-msg match";
  } else if (pw.value.length < 8) {
    pwMsg.textContent = "Password must be at least 8 characters";
    pwMsg.className   = "pw-match-msg no-match";
  } else {
    pwMsg.textContent = "✗ Passwords do not match";
    pwMsg.className   = "pw-match-msg no-match";
  }
  checkTab2();
}

pw.addEventListener("input",  checkMatch);
cpw.addEventListener("input", checkMatch);

function checkTab2() {
  submitBtn.disabled = !isStepComplete(2);
  setStep(activeStep);
}

["email"].forEach(id => {
  document.getElementById(id)?.addEventListener("input", () => { checkTab2(); saveDraft(); });
});
privacy.addEventListener("change", checkTab2);

// Password toggle (both tabs)
document.querySelectorAll(".toggle-pw").forEach(btn => {
  btn.addEventListener("click", function () {
    const target = document.getElementById(this.dataset.target);
    const icon   = this.querySelector("i");
    target.type  = target.type === "password" ? "text" : "password";
    icon.classList.toggle("fa-eye");
    icon.classList.toggle("fa-eye-slash");
  });
});

// ── Censor email helper ──────────────────────────────────────
function censorEmail(email) {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const show = Math.max(2, Math.floor(local.length * 0.35));
  const hidden = local.length - show;
  return local.slice(0, show) + "*".repeat(hidden) + "@" + domain;
}

// ── Register form submit (Tab 2 → Tab 3) ────────────────────
document.getElementById("registerForm").addEventListener("submit", function (e) {
  e.preventDefault();
  if (submitBtn.disabled) return;

  submitBtn.disabled = true;
  submitBtn.classList.add("is-loading");
  submitBtn.textContent = "Sending code…";

  const data = new FormData(this);

  fetch("../../backend/routes/auth.php", {
    method: "POST",
    body: new URLSearchParams(data),
  })
    .then(async res => {
      const text = await res.text();
      try { return JSON.parse(text); }
      catch { throw new Error("Invalid registration response."); }
    })
    .then(resp => {
      if (resp.verification_pending) {
        const rawEmail = document.getElementById("email").value.trim();
        document.getElementById("otp-email-display").textContent = censorEmail(rawEmail);
        clearDraft();
        showTab(3);
        resetSubmitBtn();

        if (resp.status === "success") {
          startResendCountdown(60);
          showToast(resp.message, "success");
        } else {
          otpMsg.textContent = resp.message || "We couldn't send a code. Use Resend Code to try again.";
          otpMsg.className = "otp-status-msg";
          showToast(resp.message || "We couldn't send a code. Use Resend Code to try again.");
        }
      } else {
        resetSubmitBtn();
        showToast(resp.message || "Registration failed.");
      }
    })
    .catch(() => {
      resetSubmitBtn();
      showToast("Couldn't submit your details. Please try again.");
    });
});

function resetSubmitBtn() {
  submitBtn.disabled = false;
  submitBtn.classList.remove("is-loading");
  submitBtn.textContent = "Verify Account";
}

// ── Tab 3: OTP ───────────────────────────────────────────────
const otpInputs  = document.querySelectorAll(".otp-input");
const otpValue   = document.getElementById("otpValue");
const otpMsg     = document.getElementById("otpMessage");
const verifyBtn  = document.getElementById("verifyBtn");
const resendBtn  = document.getElementById("resendBtn");
const countdownEl = document.getElementById("countdown");

otpInputs.forEach((input, i) => {
  input.addEventListener("input", e => {
    const val = e.target.value.replace(/\D/g, "");
    e.target.value = val;
    if (val && i < otpInputs.length - 1) otpInputs[i + 1].focus();
    if (val) input.classList.add("filled");
    else input.classList.remove("filled");
    syncOTP();
  });

  input.addEventListener("keydown", e => {
    if (e.key === "Backspace" && !input.value && i > 0) {
      otpInputs[i - 1].focus();
      otpInputs[i - 1].value = "";
      otpInputs[i - 1].classList.remove("filled");
      syncOTP();
    }
  });

  input.addEventListener("paste", e => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    pasted.split("").forEach((char, idx) => {
      if (otpInputs[idx]) {
        otpInputs[idx].value = char;
        otpInputs[idx].classList.add("filled");
      }
    });
    const next = Math.min(pasted.length, otpInputs.length - 1);
    otpInputs[next].focus();
    syncOTP();
  });
});

function syncOTP() {
  otpValue.value = Array.from(otpInputs).map(i => i.value).join("");
}

document.getElementById("otpForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const otp = otpValue.value;
  if (otp.length !== 6) {
    otpMsg.textContent = "Please enter the complete 6-digit code.";
    otpMsg.className   = "otp-status-msg";
    return;
  }

  verifyBtn.disabled = true;
  verifyBtn.classList.add("is-loading");
  verifyBtn.textContent = "Verifying…";

  fetch("../../backend/routes/auth.php", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ action: "verify_otp", otp }),
  })
    .then(async res => {
      const text = await res.text();
      try { return JSON.parse(text); }
      catch { showToast("Server error: " + text); throw new Error(text); }
    })
    .then(data => {
      if (data.status === "success") {
        otpMsg.textContent = "✓ " + data.message;
        otpMsg.className   = "otp-status-msg success";
        showToast(data.message, "success");
        setTimeout(() => { window.location.href = "login.php?verified=1"; }, 1500);
      } else {
        resetVerifyBtn();
        otpMsg.textContent = data.message || "Invalid code.";
        otpMsg.className   = "otp-status-msg";
        showToast(data.message || "Invalid code.");
      }
    })
    .catch(() => {
      resetVerifyBtn();
      otpMsg.textContent = "Couldn't verify the code. Please try again.";
      otpMsg.className = "otp-status-msg";
      showToast(otpMsg.textContent);
    });
});

function resetVerifyBtn() {
  verifyBtn.disabled = false;
  verifyBtn.classList.remove("is-loading");
  verifyBtn.textContent = "Verify Code";
}

// ── Privacy policy link: save draft before navigating away ──
document.getElementById("privacyPolicyLink")?.addEventListener("click", saveDraft);

// ── Start over: clear draft ──────────────────────────────────
document.getElementById("startOverLink")?.addEventListener("click", clearDraft);

// ── Resend OTP ───────────────────────────────────────────────
let countdownTimer = null;

function startResendCountdown(seconds) {
  if (countdownTimer) clearInterval(countdownTimer);
  resendBtn.disabled = true;
  let remaining = seconds;
  countdownEl.textContent = `(${remaining}s)`;
  countdownTimer = setInterval(() => {
    remaining--;
    countdownEl.textContent = `(${remaining}s)`;
    if (remaining <= 0) {
      clearInterval(countdownTimer);
      countdownTimer = null;
      resendBtn.disabled = false;
      countdownEl.textContent = "";
    }
  }, 1000);
}

const initialVerificationEmail = document.getElementById("regCard").dataset.verificationEmail;
if (initialVerificationEmail) {
  activeStep = 3;
  document.getElementById("otp-email-display").textContent = censorEmail(initialVerificationEmail);
  if (!otpMsg.textContent.trim()) startResendCountdown(60);
} else {
  // Restore any saved draft (refresh or returning from privacy policy)
  loadDraft();
}

resendBtn.addEventListener("click", () => {
  if (resendBtn.disabled) return;
  resendBtn.disabled = true;
  resendBtn.textContent = "Sending… ";

  fetch("../../backend/routes/auth.php", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ action: "resend_otp" }),
  })
    .then(res => res.json())
    .then(data => {
      showToast(data.message, data.status === "success" ? "success" : "error");
      resendBtn.textContent = "Resend Code ";
      resendBtn.appendChild(countdownEl);
      if (data.status === "success") {
        otpMsg.textContent = "";
        otpMsg.className = "otp-status-msg success";
        startResendCountdown(60);
      } else {
        otpMsg.textContent = data.message || "Failed to resend the code. Try again.";
        otpMsg.className = "otp-status-msg";
        if (data.retry_after) {
          startResendCountdown(data.retry_after);
        } else {
          resendBtn.disabled = false;
        }
      }
    })
    .catch(() => {
      resendBtn.textContent = "Resend Code ";
      resendBtn.appendChild(countdownEl);
      resendBtn.disabled = false;
      otpMsg.textContent = "Failed to resend the code. Try again.";
      otpMsg.className = "otp-status-msg";
      showToast(otpMsg.textContent);
    });
});
