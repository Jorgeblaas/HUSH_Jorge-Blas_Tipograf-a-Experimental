let systemStarted = false;

function showHome() {
    const home = document.getElementById("home");
    if (!home) return;

    home.classList.add("home-visible");
    home.setAttribute("aria-hidden", "false");

    // Sistema NO activo todavía
    document.body.classList.remove("system-active");

    // Pausa el sketch si está corriendo
    try { if (typeof noLoop === "function") noLoop(); } catch { }
}

function hideHome() {
    const home = document.getElementById("home");
    if (!home) return;

    home.classList.remove("home-visible");
    home.setAttribute("aria-hidden", "true");

    // parar vídeo
    const vid = document.getElementById("home-video");
    if (vid) {
        try { vid.pause(); } catch { }
    }
}

function startSystem() {
    if (systemStarted) return;
    systemStarted = true;

    // Activar canvas
    document.body.classList.add("system-active");

    hideHome();

    // Reactivar sketch
    try { if (typeof loop === "function") loop(); } catch { }
}

window.addEventListener("load", () => {
    const btn = document.getElementById("enter-system");
    if (btn) btn.addEventListener("click", startSystem);

    // Atajo Enter
    document.addEventListener("keydown", (e) => {
        const home = document.getElementById("home");
        const visible = home && home.classList.contains("home-visible");
        if (!visible) return;

        if (e.key === "Enter") {
            e.preventDefault();
            startSystem();
        }
    });
});

function returnToHome() {
    // cerrar ayuda si estaba abierta
    const helpPanel = document.getElementById("help-panel");
    if (helpPanel) helpPanel.style.display = "none";

    // IMPORTANTE: permitir volver a entrar al sistema
    systemStarted = false;

    // desactivar sistema
    document.body.classList.remove("system-active");

    // pausar sketch
    try { if (typeof noLoop === "function") noLoop(); } catch { }

    // mostrar HOME
    showHome();
}

window.addEventListener("load", () => {
    const homeBtn = document.getElementById("home-button");
    if (homeBtn) {
        homeBtn.addEventListener("click", returnToHome);
    }
});
