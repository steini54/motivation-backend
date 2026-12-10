const form = document.querySelector("form");
const status = form.querySelector("output");
const submit = form.querySelector("button");
const { authOrigin, key } = document.querySelector("main").dataset;

submit.disabled = false;
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submit.disabled || !form.elements.confirm.checked) return;
  submit.disabled = true;
  status.textContent = "Bitte warten …";
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  form.elements.password.value = "";
  const headers = { apikey: key, "Content-Type": "application/json" };
  let token;

  try {
    const login = await fetch(`${authOrigin}/auth/v1/token?grant_type=password`, {
      method: "POST", headers, body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(15000),
    });
    if (!login.ok) {
      status.textContent = login.status === 429
        ? "Zu viele Versuche. Bitte versuche es später erneut."
        : login.status === 400
          ? "Prüfe deine E-Mail-Adresse und dein VELYX-Passwort."
          : "Anmeldung derzeit nicht möglich. Bitte versuche es erneut.";
      return;
    }
    token = (await login.json()).access_token;
    if (!token) throw new Error("Missing session");
    const response = await fetch(`${authOrigin}/functions/v1/delete-account`, {
      method: "POST", headers: { ...headers, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(20000),
    });
    if (response.status !== 204) throw new Error("Deletion did not complete");
    token = undefined;
    form.reset();
    status.textContent = "Dein VELYX-Konto wurde gelöscht.";
  } catch {
    status.textContent = "Dein Konto konnte nicht gelöscht werden. Bitte versuche es erneut.";
  } finally {
    if (token) {
      void fetch(`${authOrigin}/auth/v1/logout?scope=local`, {
        method: "POST", headers: { ...headers, Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(5000),
      }).catch(() => {});
    }
    submit.disabled = false;
  }
});
