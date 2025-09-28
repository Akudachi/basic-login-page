// ===== COMMON ELEMENTS =====
const message = document.getElementById("message");

function toggleLoading(button, loading) {
  const span = button.querySelector("span");
  const spinner = button.querySelector(".spinner");
  if (loading) {
    button.disabled = true;
    span.style.display = "none";
    spinner.style.display = "block";
  } else {
    button.disabled = false;
    span.style.display = "inline";
    spinner.style.display = "none";
  }
}

function showMessage(text, success = false) {
  if (!message) return;
  message.textContent = text;
  message.style.color = success ? "#0f0" : "#ff4d4d";
  message.classList.add("show");
  setTimeout(() => message.classList.remove("show"), 4000);
}

async function postJson(url, data) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return await res.json();
  } catch {
    return { error: "Server error" };
  }
}

// ===== LOGIN =====
const loginBtn = document.getElementById("loginBtn");
if (loginBtn) {
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");

  loginBtn.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    if (!email || !password) return showMessage("Enter email & password");

    toggleLoading(loginBtn, true);
    const res = await postJson("/login", { email, password });
    if (res.ok) {
      showMessage("✅ Login successful", true);
      setTimeout(() => window.location.href = "/dashboard", 1000);
    } else showMessage(res.error || "Invalid credentials");
    toggleLoading(loginBtn, false);
  });
}

// ===== SIGNUP =====
const signupBtn = document.getElementById("signupBtn");
if (signupBtn) {
  const usernameInput = document.getElementById("username");
  const emailInput = document.getElementById("email");
  const phoneInput = document.getElementById("phone");
  const passwordInput = document.getElementById("password");
  const otpInput = document.getElementById("otp");
  const verifyBtn = document.getElementById("verifyBtn");

  // Step 1: Signup & send OTP
  signupBtn.addEventListener("click", async () => {
    const username = usernameInput.value.trim();
    const email = emailInput.value.trim();
    const phone = phoneInput.value.trim();
    const password = passwordInput.value.trim();
    if (!username || !email || !phone || !password) return showMessage("Fill all fields");

    toggleLoading(signupBtn, true);
    const res = await postJson("/signup", { username, phone, email, password });
    if (res.ok) showMessage("📩 OTP sent to your email", true);
    else showMessage(res.error);
    toggleLoading(signupBtn, false);
  });

  // Step 2: Verify OTP
  verifyBtn?.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    const code = otpInput.value.trim();
    if (!email || !code) return showMessage("Enter email & OTP");

    toggleLoading(verifyBtn, true);
    const res = await postJson("/verify-otp", { email, code });
    if (res.ok) {
      showMessage("✅ Signup verified!", true);
      setTimeout(() => window.location.href = "/", 1000);
    } else showMessage(res.error || "Invalid OTP");
    toggleLoading(verifyBtn, false);
  });
}

// ===== FORGOT PASSWORD =====
const forgotBtn = document.getElementById("forgotBtn");
const resetBtn = document.getElementById("resetBtn");
if (forgotBtn) {
  const emailInput = document.getElementById("email");
  const otpInput = document.getElementById("otp");
  const newPassInput = document.getElementById("newPass");

  // Send reset OTP
  forgotBtn.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    if (!email) return showMessage("Enter email");

    toggleLoading(forgotBtn, true);
    const res = await postJson("/forgot", { email });
    if (res.ok) showMessage("📩 OTP sent to email", true);
    else showMessage(res.error || "Error sending OTP");
    toggleLoading(forgotBtn, false);
  });

  // Reset password
  resetBtn.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    const otp = otpInput.value.trim();
    const newPass = newPassInput.value.trim();
    if (!email || !otp || !newPass) return showMessage("Fill all fields");

    toggleLoading(resetBtn, true);
    const res = await postJson("/reset-password", { email, otp, newPass });
    if (res.ok) {
      showMessage("✅ Password reset successful", true);
      setTimeout(() => window.location.href = "/", 1500);
    } else showMessage(res.error || "Error resetting password");
    toggleLoading(resetBtn, false);
  });
}
