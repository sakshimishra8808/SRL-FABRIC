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
  const read = (key) => { try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
  const rootPath = (p) => new URL(p, document.baseURI).pathname;
  function productFrom(el) {
    const card = el.closest('article.pc, .pc');
    if (card) {
      const name = card.querySelector('.pn a, .pn')?.textContent.trim() || el.getAttribute('aria-label')?.replace(/^Add to cart\s*[—-]\s*/i, '').trim();
      const priceText = card.querySelector('.pr b, .pr strong')?.textContent || '';
      const img = card.querySelector('.pi img.garment, img.garment, img');
      const link = card.querySelector('a[href*="products/"]');
      if (name && img) return { id: (link?.getAttribute('href') || name).replace(/^\.\.\//, '').replace(/.*products\//, '').replace(/\.html.*/, '').toLowerCase().replace(/[^a-z0-9-]/g,''), name, price: Number(priceText.replace(/[^0-9]/g,'')) || 0, image: rootPath(img.getAttribute('src')), url: rootPath(link?.getAttribute('href') || '#'), size: 'M' };
    }
    const h1 = document.querySelector('main h1');
    const title = h1?.textContent.trim();
    const mainArea = document.querySelector('main');
    const price = mainArea?.querySelector('.purchase')?.parentElement?.parentElement?.querySelector('.pr b, .price b, b');
    const img = mainArea?.querySelector('.garment');
    if (title && img) {
      const slug = location.pathname.split('/').pop().replace(/\.html?$/i, '');
      const qty = Number(document.querySelector('.purchase select.qty, .purchase select[aria-label^="Quantity"]')?.value || 1);
      const size = document.querySelector('input[name="size"]:checked')?.value || 'M';
      const priceText = mainArea.querySelector('.pinfo .pr b, .pr b')?.textContent || mainArea.querySelector('b')?.textContent || '';
      return { id: slug, name: title, price: Number(priceText.replace(/[^0-9]/g,'')) || 0, image: rootPath(img.getAttribute('src')), url: location.pathname, size, qty };
    }
    return null;
  }
  function notify(message) {
    let toast = document.getElementById('srl-store-toast');
    if (!toast) { toast = document.createElement('div'); toast.id = 'srl-store-toast'; toast.setAttribute('role','status'); Object.assign(toast.style,{position:'fixed',bottom:'24px',left:'50%',transform:'translateX(-50%)',zIndex:'99999',background:'#111',color:'#fff',padding:'12px 20px',border:'1px solid #555',borderRadius:'4px',font:'600 14px Arial',boxShadow:'0 5px 25px #0005'}); document.body.append(toast); }
    toast.textContent = message; toast.hidden = false; clearTimeout(notify.timer); notify.timer = setTimeout(()=>toast.hidden=true,2200);
  }
  function addCart(p) { const list=read(CART_KEY); const old=list.find(x=>x.id===p.id && x.size===p.size); if(old) old.qty=Math.min(10,(old.qty||1)+(p.qty||1)); else list.push({...p,qty:p.qty||1}); write(CART_KEY,list); }
  function toggleWish(p) { const list=read(WISH_KEY); const i=list.findIndex(x=>x.id===p.id); if(i>=0){list.splice(i,1);write(WISH_KEY,list);return false;} list.push({...p,qty:1});write(WISH_KEY,list);return true; }
  document.addEventListener('click', (event) => {
    const add = event.target.closest('a.qa, .purchase a[href*="cart.html"], a.bt[href*="cart.html"]');
    if (add && /add to cart/i.test(add.textContent)) { const p=productFrom(add); if(p){event.preventDefault();addCart(p);notify(p.name+' added to cart');} return; }
    const heart = event.target.closest('a.wl, .purchase a[href*="wishlist.html"]');
    if (heart) { const p=productFrom(heart); if(p){event.preventDefault();const added=toggleWish(p);notify(added?'Added to wishlist':'Removed from wishlist'); if(/wishlist\.html?$/i.test(location.pathname)) renderWishlist();} }
  });
  function renderCart() {
    const main=document.querySelector('main'); if(!main || !/cart\.html?$/i.test(location.pathname)) return;
    const list=read(CART_KEY); const first=main.querySelector('.lineitem')?.parentElement;
    if(first){ first.querySelectorAll('.lineitem').forEach(n=>n.remove());
      if(!list.length){ const empty=document.createElement('p'); empty.className='note srl-empty'; empty.textContent='Your cart is empty. Add something you love from the shop.'; first.prepend(empty); }
      list.forEach((p,i)=>{ const row=document.createElement('div'); row.className='lineitem editable d-flex align-items-start'; row.innerHTML=`<div class="pi overflow-hidden position-relative"><img class="garment d-block" src="${p.image}" width="100" height="100" alt=""></div><div><div class="pair d-flex flex-wrap justify-content-between"><a href="${p.url}"></a><strong>${money(p.price)}</strong></div><p>Size: ${p.size || 'M'}</p><div class="item-actions d-flex flex-wrap align-items-center"><label class="qty d-inline-flex align-items-center gap-1 gap-sm-2"><span>Qty</span><select class="bg-black border-0 text-white" aria-label="Quantity"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option><option>7</option><option>8</option><option>9</option><option>10</option></select></label><button type="button" class="cart-remove d-inline-flex align-items-center justify-content-center bg-transparent border-0 p-0"> <img src="${rootPath('assets/icon/trash.svg')}" width="19" height="19" alt=""><span>Remove</span></button></div></div>`; row.querySelector('.pair a').textContent=p.name; row.querySelector('select').value=String(p.qty||1); row.querySelector('select').addEventListener('change',e=>{const now=read(CART_KEY);now[i].qty=Number(e.target.value);write(CART_KEY,now);renderCart();}); row.querySelector('.cart-remove').addEventListener('click',()=>{const now=read(CART_KEY);now.splice(i,1);write(CART_KEY,now);renderCart();}); first.append(row); });
    }
    const totals=main.querySelector('.totals'); if(totals){const qty=list.reduce((s,p)=>s+(p.qty||1),0), sum=list.reduce((s,p)=>s+p.price*(p.qty||1),0); const pairs=totals.querySelectorAll('.pair'); if(pairs[0])pairs[0].innerHTML=`<span>Subtotal (${qty} items)</span><b>${money(sum)}</b>`; if(pairs[2])pairs[2].innerHTML=`<span>Total</span><b>${money(sum)}</b>`;}
  }
  function renderWishlist() {
    if(!/wishlist\.html?$/i.test(location.pathname)) return;
    const grid=document.querySelector('main .row.pg'); if(!grid)return; const list=read(WISH_KEY); grid.replaceChildren();
    if(!list.length){const p=document.createElement('p');p.className='note';p.textContent='Your wishlist is empty. Tap the heart on a product to save it here.';grid.append(p);return;}
    list.forEach((p,i)=>{const col=document.createElement('div');col.className='col-6 col-lg-4';col.innerHTML=`<article class="pc position-relative h-100"><div class="pi overflow-hidden position-relative"><a class="picture d-grid" href="${p.url}"><img class="garment d-block object-fit-contain" src="${p.image}" alt=""></a><button type="button" class="ib srl-wish-heart saved flex-shrink-0 position-absolute" aria-label="Remove from wishlist" style="right:12px;top:12px;border:0;background:transparent">♥</button><a href="${p.url}" class="qa d-grid w-100 text-uppercase">View Product</a></div><h3 class="pn fw-bold"><a href="${p.url}"></a></h3><div class="pr d-flex flex-wrap align-items-baseline"><b>${money(p.price)}</b></div><button type="button" class="srl-wish-remove">Remove</button></article>`;col.querySelector('.pn a').textContent=p.name; const remove=()=>{const now=read(WISH_KEY);now.splice(i,1);write(WISH_KEY,now);renderWishlist();};col.querySelector('.srl-wish-heart').addEventListener('click',remove);col.querySelector('.srl-wish-remove').addEventListener('click',remove);grid.append(col);});
  }
  document.addEventListener('DOMContentLoaded',()=>{renderCart();renderWishlist();});
  window.addEventListener('pageshow',()=>{renderCart();renderWishlist();});
})();
