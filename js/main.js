// Local previews only. No files or form values are stored or sent.
(() => {
  "use strict";

  function setupArtwork(form) {
    const picker = form.querySelector('input[type="file"]');
    const shirts = [...form.querySelectorAll(".studio-base")];
    const artworks = [...form.querySelectorAll(".studio-art")];
    const row = form.querySelector(".studio-file");
    const thumbnail = row.querySelector("img");
    const filename = row.querySelector(".studio-filename");
    const feedback = form.querySelector(".file-feedback");
    const formats = ["image/png", "image/jpeg", "image/webp"];
    let currentUrl = "";

    function clearArtwork() {
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      currentUrl = "";
      shirts.forEach((shirt) => {
        shirt.loading = "eager";
        shirt.src = shirt.dataset.blank;
        shirt.alt = "Blank black " + shirt.closest(".studio-slide").dataset.name;
      });
      [...artworks, thumbnail].forEach((image) => {
        image.hidden = true;
        image.removeAttribute("src");
      });
      filename.textContent = "";
      row.hidden = true;
      feedback.textContent = "";
      picker.setCustomValidity("");
    }

    function fileError() {
      clearArtwork();
      picker.value = "";
      feedback.textContent = "Choose a readable PNG, JPG or WebP image.";
      picker.setCustomValidity(feedback.textContent);
    }

    picker.addEventListener("change", async () => {
      const file = picker.files[0];
      clearArtwork();
      if (!file) return;
      if (!formats.includes(file.type)) return fileError();

      // Only display an image that decoded successfully and is still selected.
      const url = URL.createObjectURL(file);
      currentUrl = url;
      picker.setCustomValidity("Please wait for the design preview.");
      artworks.forEach((art) => { art.src = url; });
      try {
        await Promise.all([...shirts, ...artworks].map((image) => image.decode()));
      } catch {
        if (currentUrl === url) fileError();
        return;
      }
      if (currentUrl !== url) return;
      picker.setCustomValidity("");
      artworks.forEach((art) => { art.hidden = false; });
      shirts.forEach((shirt) => {
        shirt.alt = shirt.closest(".studio-slide").dataset.name + " with your design";
      });
      thumbnail.src = url;
      thumbnail.hidden = false;
      filename.textContent = file.name;
      row.hidden = false;
    });

    row.querySelector(".studio-remove").addEventListener("click", () => {
      picker.value = "";
      clearArtwork();
      form.querySelector(".form-feedback").textContent = "";
      picker.focus({ preventScroll: true });
    });

    // Release the temporary preview when leaving, including back/forward caching.
    window.addEventListener("pagehide", () => {
      if (currentUrl) {
        picker.value = "";
        clearArtwork();
      }
    });
  }

  // This client-side exercise only demonstrates matching. Production checks
  // must issue and validate challenges on the server.
  function setupForm(form) {
    const sample = form.querySelector(".code-sample");
    const input = form.querySelector(".code-entry input");
    const tick = form.querySelector(".code-tick");
    const feedback = form.querySelector(".code-feedback");
    const submit = form.querySelector('[type="submit"]');
    const result = form.querySelector(".form-feedback");
    const initialMessage = result.textContent;
    const letters = "ABCDEFGHJKMNPQRSTUVWXYZ";
    const digits = "23456789";
    let code = "";

    function checkCode(showError = false) {
      const answer = input.value.trim().toUpperCase();
      const match = answer === code;
      const incorrect = !match && answer.length > 0 && (showError || answer.length === code.length);
      input.setCustomValidity(match ? "" : "Enter the code shown.");
      input.setAttribute("aria-invalid", String(incorrect));
      tick.toggleAttribute("hidden", !match);
      submit.disabled = !match;
      feedback.classList.toggle("visually-hidden", match);
      feedback.textContent = match ? "Code matched." : incorrect ? "Code doesn’t match. Please try again." : "";
      return match;
    }

    function refreshCode() {
      const previous = code;
      do {
        const random = crypto.getRandomValues(new Uint8Array(5));
        code = [letters, digits, letters, digits, letters]
          .map((pool, index) => pool[random[index] % pool.length]).join("");
      } while (code === previous);

      sample.replaceChildren(...Array.from(code, (character) => {
        const span = document.createElement("span");
        span.textContent = character;
        return span;
      }));
      input.value = "";
      result.textContent = initialMessage;
      checkCode();
    }

    if (form.classList.contains("studio-form")) setupArtwork(form);
    refreshCode();
    window.addEventListener("pagehide", () => form.reset());
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) refreshCode();
    });
    form.querySelector(".code-refresh").addEventListener("click", () => {
      refreshCode();
      input.focus();
    });
    input.addEventListener("input", () => checkCode());
    input.addEventListener("blur", () => checkCode(true));
    form.addEventListener("input", () => { result.textContent = initialMessage; });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!checkCode(true)) return;
      result.textContent = "Form checked. This preview does not send or save your details.";
    });
  }

  document.querySelectorAll("form[data-preview-form]").forEach(setupForm);
})();
