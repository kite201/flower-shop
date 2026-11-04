const productDisplay = document.getElementById('product-display');
const searchInput = document.getElementById('product-search');
const addProductBtn = document.getElementById('add-product-btn');

let allProducts = [];

// ---------- card template ----------
function cardTemplate(idAttr) {
    return `
    <form data-id="${idAttr}" class="rounded-xl border bg-white p-4 shadow-sm">
      <div class="flex gap-4">
        <!-- LEFT: scrollable images -->
        <div class="w-1/4 min-w-0 flex flex-col gap-2">
          <div class="bg-pink-200 p-2 rounded-lg">
            <div data-name="image-display" class="flex gap-2 overflow-x-auto h-40">
              <p data-name="no-images" class="m-auto text-xs text-gray-500">No images</p>
            </div>
          </div>
          <input type="file" name="photos" accept="image/*" multiple class="text-xs">
        </div>

        <!-- RIGHT: info -->
        <div class="flex flex-col w-full gap-4">
          <label class="flex flex-col">
            <span class="text-sm text-gray-500">Name</span>
            <input type="text" name="name" placeholder="Product Name" maxlength="80" required
              class="rounded border px-2 py-1">
          </label>
          <div class="flex gap-4">
            <label class="flex flex-col w-full">
              <span class="text-sm text-gray-500">Description</span>
              <input type="text" name="description" maxlength="80" required class="rounded border px-2 py-1">
            </label>
            <label class="flex flex-col">
              <span class="text-sm text-gray-500">Price</span>
              <input type="number" name="price" min="0" step="1" inputmode="numeric" required
                class="rounded border px-2 py-1">
            </label>
          </div>
          <div class="flex items-center gap-3">
            <button type="submit"
              class="rounded-lg bg-fuchsia-700 px-4 py-1.5 text-sm font-semibold text-white hover:bg-fuchsia-800">Save</button>
            <span data-name="status" class="text-xs text-gray-500"></span>
          </div>
        </div>
      </div>
    </form>`;
}

// ---------- image helpers ----------
function addImageThumb(imageDisplay, src) {
    imageDisplay.querySelector('[data-name="no-images"]')?.remove();
    const img = document.createElement('img');
    img.src = src;
    img.className = 'h-full w-auto flex-none rounded object-cover';
    imageDisplay.appendChild(img);
}

function clearThumbs(imageDisplay) {
    imageDisplay.innerHTML = '<p data-name="no-images" class="m-auto text-xs text-gray-500">No images</p>';
}

async function loadImage(imageDisplay, product_id) {
    try {
        const res = await fetch(`/api/get-images/${product_id}`);
        if (!res.ok) return;
        const images = await res.json();
        // accepts ["url", ...] or [{url|path|image_url}, ...]
        images.forEach((img) => {
            const src = typeof img === 'string' ? img : (img.url ?? img.path ?? img.image_url);
            if (src) addImageThumb(imageDisplay, src);
        });
    } catch (err) {
        console.error('image load failed', err);
    }
}

// ---------- build one card ----------
function renderCard(product, { prepend = false } = {}) {
    const isNew = !product;
    const idAttr = isNew ? 'new' : product.id;
    productDisplay.insertAdjacentHTML(prepend ? 'afterbegin' : 'beforeend', cardTemplate(idAttr));

    const card = prepend
        ? productDisplay.firstElementChild
        : productDisplay.lastElementChild;
    const imageDisplay = card.querySelector('[data-name="image-display"]');
    const status = card.querySelector('[data-name="status"]');
    const fileInput = card.querySelector('[name="photos"]');

    if (!isNew) {
        card.querySelector('[name="name"]').value = product.name;
        card.querySelector('[name="price"]').value = product.price_cents;
        card.querySelector('[name="description"]').value = product.description ?? '';
        loadImage(imageDisplay, product.id);
    }

    // preview picked files in scroll area
    fileInput.addEventListener('change', () => {
        if (!fileInput.files.length) return;
        if (isNew) clearThumbs(imageDisplay);
        [...fileInput.files].forEach((f) => addImageThumb(imageDisplay, URL.createObjectURL(f)));
    });

    // send form data to server
    card.addEventListener('submit', async (e) => {
        e.preventDefault();
        status.textContent = 'Saving...';
        const formData = new FormData(card);
        const url = isNew ? '/api/add-product' : `/api/update-product/${product.id}`;
        console.log(formData);
        try {
            const res = await fetch(url, { method: 'POST', body: formData });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            status.textContent = 'Saved';
            if (isNew) await setupProductInfo(); // reload list with real id
        } catch (err) {
            console.error(err);
            status.textContent = 'Save failed';
        }
    });

    return card;
}

// ---------- list + search ----------
function renderProducts() {
    const q = searchInput.value.trim().toLowerCase();
    productDisplay.innerHTML = '';
    const matches = allProducts.filter((p) =>
        !q ||
        (p.name ?? '').toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q)
    );
    if (!matches.length) {
        productDisplay.innerHTML = '<p class="text-sm text-gray-500">No products found.</p>';
        return;
    }
    matches.forEach((p) => renderCard(p));
}

async function setupProductInfo() {
    const res = await fetch('/api/products');
    if (!res.ok) {
        productDisplay.innerHTML = '<p class="text-sm text-red-600">Failed to load products.</p>';
        return;
    }
    allProducts = await res.json();
    renderProducts();
}

searchInput.addEventListener('input', renderProducts);

addProductBtn.addEventListener('click', () => {
    if (productDisplay.querySelector('[data-id="new"]')) return; // one blank form at a time
    searchInput.value = '';
    renderProducts();
    productDisplay.querySelector('p')?.remove(); // drop "no products" text if present
    renderCard(null, { prepend: true }).querySelector('[name="name"]').focus();
});

setupProductInfo();
