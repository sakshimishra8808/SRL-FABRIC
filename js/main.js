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


/* SRL FABRIC demo store: browser-only cart and wishlist using localStorage. */
(() => {
  'use strict';
  const CART_KEY = 'srlFabricCartV1';
  const WISH_KEY = 'srlFabricWishlistV1';
  const read = (key) => {
    try { const value = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(value) ? value : []; }
    catch { return []; }
  };
  const write = (key, value) => { localStorage.setItem(key, JSON.stringify(value)); updateBadges(); };
  const money = (value) => '₹' + Number(value || 0).toLocaleString('en-IN');
  const assetPath = (path) => path ? new URL(path, document.baseURI).pathname : '';
  const pageIs = (name) => new RegExp(name + '\\.html?$', 'i').test(location.pathname);

  function updateBadges() {
    const cartCount = read(CART_KEY).reduce((sum, item) => sum + Math.max(1, Number(item.qty) || 1), 0);
    const wishCount = read(WISH_KEY).length;
    document.querySelectorAll('a[href]').forEach((link) => {
      let path = '';
      try { path = new URL(link.getAttribute('href'), document.baseURI).pathname; } catch { return; }
      const count = /\/cart\.html?$/i.test(path) ? cartCount : /\/wishlist\.html?$/i.test(path) ? wishCount : null;
      if (count === null) return;
      let badge = link.querySelector('.bd.badge');
      // Header icon links already have badges in the supplied design.
      if (badge) badge.textContent = String(count);
    });
  }

  function productFrom(button) {
    const card = button.closest('article.pc, .pc');
    if (card) {
      const title = card.querySelector('.pn a, .pn')?.textContent.trim()
        || button.getAttribute('aria-label')?.replace(/^Add to cart\s*[—-]\s*/i, '').trim();
      const priceText = card.querySelector('.pr b, .pr strong')?.textContent || '';
      const image = card.querySelector('.pi img.garment, img.garment, img');
      const productLink = card.querySelector('a[href*="products/"]');
      if (title && image) {
        const href = productLink?.getAttribute('href') || '';
        const id = (href.split('/').pop() || title).replace(/\.html?$/i, '').toLowerCase().replace(/[^a-z0-9-]/g, '-');
        return { id, name: title, price: Number(priceText.replace(/[^0-9.]/g, '')) || 0,
          image: assetPath(image.getAttribute('src')), url: productLink ? new URL(href, document.baseURI).pathname : '#', size: 'M', qty: 1 };
      }
    }
    const main = document.querySelector('main');
    const title = main?.querySelector('h1')?.textContent.trim();
    const image = main?.querySelector('.garment');
    if (title && image) {
      const slug = location.pathname.split('/').pop().replace(/\.html?$/i, '');
      const priceText = main.querySelector('.pinfo .pr b, .pr b')?.textContent || '';
      const qty = Number(document.querySelector('.purchase select.qty, .purchase select[aria-label^="Quantity"]')?.value || 1);
      const size = document.querySelector('input[name="size"]:checked')?.value || 'M';
      return { id: slug, name: title, price: Number(priceText.replace(/[^0-9.]/g, '')) || 0,
        image: assetPath(image.getAttribute('src')), url: location.pathname, size, qty };
    }
    return null;
  }

  function notify(message) {
    let toast = document.getElementById('srl-store-toast');
    if (!toast) {
      toast = document.createElement('div'); toast.id = 'srl-store-toast'; toast.setAttribute('role', 'status');
      Object.assign(toast.style, { position: 'fixed', bottom: '24px', left: '50%', transform: 'translateX(-50%)', zIndex: '99999', background: '#111', color: '#fff', padding: '12px 20px', border: '1px solid #555', borderRadius: '4px', font: '600 14px Arial', boxShadow: '0 5px 25px #0005' });
      document.body.append(toast);
    }
    toast.textContent = message; toast.hidden = false; clearTimeout(notify.timer); notify.timer = setTimeout(() => { toast.hidden = true; }, 2000);
  }

  function addCart(product) {
    const list = read(CART_KEY);
    const existing = list.find(item => item.id === product.id && item.size === product.size);
    if (existing) existing.qty = Math.min(10, (Number(existing.qty) || 1) + (Number(product.qty) || 1));
    else list.push({ ...product, qty: Math.min(10, Number(product.qty) || 1) });
    write(CART_KEY, list);
  }
  function toggleWishlist(product) {
    const list = read(WISH_KEY);
    const index = list.findIndex(item => item.id === product.id);
    if (index >= 0) { list.splice(index, 1); write(WISH_KEY, list); return false; }
    list.push({ ...product, qty: 1 }); write(WISH_KEY, list); return true;
  }

  document.addEventListener('click', (event) => {
    const addButton = event.target.closest('a.qa, .purchase a[href*="cart.html"], a.bt[href*="cart.html"]');
    if (addButton && /add to cart/i.test(addButton.textContent)) {
      const product = productFrom(addButton);
      if (product) { event.preventDefault(); addCart(product); notify(product.name + ' added to cart'); }
      return;
    }
    const heart = event.target.closest('a.wl, .purchase a[href*="wishlist.html"]');
    if (heart) {
      const product = productFrom(heart);
      if (product) {
        event.preventDefault();
        const added = toggleWishlist(product); notify(added ? 'Added to wishlist' : 'Removed from wishlist');
        if (pageIs('wishlist')) renderWishlist();
      }
    }
  });

  function renderCart() {
    if (!pageIs('cart')) return;
    const main = document.querySelector('main');
    const sample = main?.querySelector('#sample');
    const content = sample?.querySelector('[data-reveal]') || sample?.querySelector('.col-12.col-md-auto');
    if (!main || !sample || !content) return;
    // Remove every hard-coded demo line so only saved cart products remain.
    content.querySelectorAll('.lineitem').forEach(item => item.remove());
    content.querySelectorAll('.srl-empty').forEach(item => item.remove());
    const list = read(CART_KEY);
    if (!list.length) {
      const empty = document.createElement('p'); empty.className = 'note srl-empty';
      empty.textContent = 'Your cart is empty. Add something you love from the shop.'; content.prepend(empty);
    }
    list.forEach((product, index) => {
      const row = document.createElement('div'); row.className = 'lineitem editable d-flex align-items-start';
      const image = product.image || '';
      row.innerHTML = `<div class="pi overflow-hidden position-relative"><img class="garment d-block" src="${image}" width="100" height="100" alt=""></div><div><div class="pair d-flex flex-wrap justify-content-between"><a></a><strong>${money(product.price)}</strong></div><p>Size: ${product.size || 'M'}</p><div class="item-actions d-flex flex-wrap align-items-center"><label class="qty d-inline-flex align-items-center gap-1 gap-sm-2"><span>Qty</span><select class="bg-black border-0 text-white" aria-label="Quantity"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option><option>7</option><option>8</option><option>9</option><option>10</option></select></label><button type="button" class="cart-remove d-inline-flex align-items-center justify-content-center bg-transparent border-0 p-0"><img src="${assetPath('assets/icon/trash.svg')}" width="19" height="19" alt=""><span>Remove</span></button></div></div>`;
      const titleLink = row.querySelector('.pair a'); titleLink.textContent = product.name; titleLink.href = product.url || '#';
      const quantity = row.querySelector('select'); quantity.value = String(Math.max(1, Math.min(10, Number(product.qty) || 1)));
      quantity.addEventListener('change', () => { const current = read(CART_KEY); if (current[index]) current[index].qty = Number(quantity.value); write(CART_KEY, current); renderCart(); });
      row.querySelector('.cart-remove').addEventListener('click', () => { const current = read(CART_KEY); current.splice(index, 1); write(CART_KEY, current); renderCart(); });
      content.append(row);
    });
    const totals = main.querySelector('.totals');
    if (totals) {
      const quantity = list.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
      const subtotal = list.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 1), 0);
      const pairs = totals.querySelectorAll('.pair');
      if (pairs[0]) pairs[0].innerHTML = `<span>Subtotal (${quantity} items)</span><b>${money(subtotal)}</b>`;
      if (pairs[2]) pairs[2].innerHTML = `<span>Total</span><b>${money(subtotal)}</b>`;
    }
    updateBadges();
  }

  function renderWishlist() {
    if (!pageIs('wishlist')) return;
    const grid = document.querySelector('main .row.pg'); if (!grid) return;
    const list = read(WISH_KEY); grid.replaceChildren();
    if (!list.length) {
      const empty = document.createElement('p'); empty.className = 'note';
      empty.textContent = 'Your wishlist is empty. Tap the heart on a product to save it here.'; grid.append(empty);
    } else list.forEach((product, index) => {
      const column = document.createElement('div'); column.className = 'col-6 col-lg-4';
      column.innerHTML = `<article class="pc position-relative h-100"><div class="pi overflow-hidden position-relative"><a class="picture d-grid"><img class="garment d-block object-fit-contain" src="${product.image || ''}" alt=""></a><button type="button" class="ib saved position-absolute" aria-label="Remove from wishlist" style="right:12px;top:12px;border:0;background:transparent">♥</button><a class="qa d-grid w-100 text-uppercase">View Product</a></div><h3 class="pn fw-bold"><a></a></h3><div class="pr d-flex flex-wrap align-items-baseline"><b>${money(product.price)}</b></div><button type="button" class="srl-wish-remove">Remove</button></article>`;
      column.querySelector('.picture').href = product.url || '#'; column.querySelector('.qa').href = product.url || '#';
      column.querySelector('.pn a').textContent = product.name; column.querySelector('.pn a').href = product.url || '#';
      const remove = () => { const current = read(WISH_KEY); current.splice(index, 1); write(WISH_KEY, current); renderWishlist(); };
      column.querySelector('.ib').addEventListener('click', remove); column.querySelector('.srl-wish-remove').addEventListener('click', remove);
      grid.append(column);
    });
    updateBadges();
  }

  document.addEventListener('DOMContentLoaded', () => { updateBadges(); renderCart(); renderWishlist(); });
  window.addEventListener('pageshow', () => { updateBadges(); renderCart(); renderWishlist(); });
  window.addEventListener('storage', () => { updateBadges(); renderCart(); renderWishlist(); });
})();
