let introActive = true;

window.addEventListener("load", () => {
    const intro = document.getElementById("intro");
    if (!intro) return;

    const start = () => {
        if (!introActive) return;
        introActive = false;

        if (typeof showHome === "function") showHome();

        intro.classList.add("curtain-up");

        setTimeout(() => {
            intro.remove();
        }, 950);
    };

    intro.addEventListener("click", start);
    document.addEventListener("keydown", start);
});
