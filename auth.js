(() => {
  const config = window.JOES_SUPABASE_CONFIG;
  const accountButton = document.querySelector("#account-button");
  const authModal = document.querySelector("#auth-modal");
  const authForm = document.querySelector("#auth-form");
  const authTitle = document.querySelector("#auth-title");
  const authSubmit = document.querySelector("#auth-submit");
  const authMessage = document.querySelector("#auth-message");
  const authModeButtons = document.querySelectorAll("[data-auth-mode]");
  const passwordField = document.querySelector("#auth-password");
  const emailField = document.querySelector("#auth-email");
  const nameField = document.querySelector("#auth-name");
  const signOutButton = document.querySelector("#sign-out");
  const googleButton = document.querySelector("#google-sign-in");
  let mode = "signin";
  let client = null;

  const setMessage = (message, isError = false) => {
    authMessage.textContent = message;
    authMessage.dataset.error = isError ? "true" : "false";
  };

  const setMode = (nextMode) => {
    mode = nextMode;
    const reset = mode === "reset";
    const signup = mode === "signup";
    const update = mode === "update";
    authTitle.textContent = update ? "Choose a new password" : reset ? "Reset password" : signup ? "Create your account" : "Sign in to TradeBot Studio";
    authSubmit.textContent = update ? "Update password" : reset ? "Send reset link" : signup ? "Create account" : "Sign in";
    emailField.closest("label").hidden = update;
    emailField.required = !update;
    passwordField.closest("label").hidden = reset;
    passwordField.required = !reset;
    passwordField.autocomplete = signup || update ? "new-password" : "current-password";
    nameField.closest("label").hidden = !signup;
    nameField.required = signup;
    googleButton.hidden = update;
    authModeButtons.forEach(button => {
      button.hidden = update;
      button.classList.toggle("selected", button.dataset.authMode === mode);
    });
    setMessage("");
  };

  const updateAccount = (user) => {
    accountButton.textContent = user ? (user.email || "Account") : "Sign in / Create account";
    accountButton.dataset.signedIn = user ? "true" : "false";
    signOutButton.hidden = !user;
    document.querySelector("#account-email").textContent = user?.email || "No account signed in";
  };

  // Keep the sign-in / create-account mode switch responsive even if Supabase's
  // runtime configuration is temporarily unavailable.
  authModal.addEventListener("click", event => {
    const button = event.target.closest("[data-auth-mode]");
    if (button && authModal.contains(button)) setMode(button.dataset.authMode);
  });

  if (!config?.url || !config?.anonKey || !window.supabase?.createClient) {
    accountButton.disabled = true;
    accountButton.textContent = "Account setup pending";
    setMessage("Supabase configuration is unavailable. Check the GitHub Pages deployment settings.", true);
    return;
  }

  client = window.supabase.createClient(config.url, config.anonKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  });
  window.JOES_SUPABASE_CLIENT = client;

  accountButton.addEventListener("click", () => {
    setMode("signin");
    authModal.hidden = false;
  });
  document.querySelector("#auth-close").addEventListener("click", () => authModal.hidden = true);
  authModal.addEventListener("click", event => {
    if (event.target === authModal) authModal.hidden = true;
  });

  googleButton.addEventListener("click", async () => {
    googleButton.disabled = true;
    setMessage("Redirecting to Google…");
    try {
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + window.location.pathname }
      });
      if (error) throw error;
    } catch (error) {
      setMessage(error.message || "Google sign-in could not be started.", true);
      googleButton.disabled = false;
    }
  });

  authForm.addEventListener("submit", async event => {
    event.preventDefault();
    const email = document.querySelector("#auth-email").value.trim();
    const password = passwordField.value;
    const displayName = nameField.value.trim();
    authSubmit.disabled = true;
    setMessage("Please wait…");
    try {
      let result;
      if (mode === "signup") {
        result = await client.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: displayName },
            emailRedirectTo: window.location.origin + window.location.pathname
          }
        });
        if (!result.error) {
          setMessage(result.data.session
            ? "Account created. You are signed in."
            : "Account created. Check your email to confirm your address, then sign in.");
          if (result.data.session) authModal.hidden = true;
        }
      } else if (mode === "reset") {
        result = await client.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + window.location.pathname
        });
        if (!result.error) setMessage("If the address is registered, a password reset email will arrive shortly.");
      } else if (mode === "update") {
        result = await client.auth.updateUser({ password });
        if (!result.error) {
          setMessage("Password updated successfully.");
          authModal.hidden = true;
        }
      } else {
        result = await client.auth.signInWithPassword({ email, password });
        if (!result.error) {
          setMessage("Signed in successfully.");
          authModal.hidden = true;
        }
      }
      if (result.error) setMessage(result.error.message, true);
    } catch (error) {
      setMessage(error.message || "Authentication failed. Try again.", true);
    } finally {
      authSubmit.disabled = false;
    }
  });

  signOutButton.addEventListener("click", async () => {
    signOutButton.disabled = true;
    const { error } = await client.auth.signOut();
    signOutButton.disabled = false;
    if (error) setMessage(error.message, true);
  });

  client.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      setMode("update");
      authModal.hidden = false;
    }
    const user = session?.user || null;
    updateAccount(user);
    window.dispatchEvent(new CustomEvent("joes-auth-state", { detail: { user } }));
  });
  client.auth.getSession().then(({ data, error }) => {
    if (error) setMessage(error.message, true);
    updateAccount(data?.session?.user || null);
  });
  setMode("signin");
})();
