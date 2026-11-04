// const res = await fetch('/api/products');
// const products = await res.json();

const productPageButton = document.querySelectorAll('.js-product-page-button');

productPageButton.forEach(button => {
  button.addEventListener('click', () => {
    // Smooth scroll functionality goes here
    window.location.pathname = '/discover';
  });
});

async function loadProducts() {
  const res = await fetch('/api/products');
  if (!res.ok) {
    console.error('Request failed:', res.status);
    return;
  }
  const products = await res.json();
  console.log(products);

  let iterations = 0;
  const maxIteration = 4;

  const productGrid = document.querySelector('.js-product-grid');

  for(const product of products){
    if(iterations >= maxIteration) break;
    iterations++;
    productGrid.insertAdjacentHTML('beforeend', `<a href='/product?id=${product.id}'>
        <div data-id="${product.id}" class="card">
            <div class="card-image">
                <img alt="${product.name}" class=" w-64 h-64">
                <span class="badge">${product.name}</span>
                <p class="availability">Available <b>tomorrow</b></p>
            </div>
            <p class="card-price">${product.price_cents}</p>
        </div></a>`)

    getCoverPhoto(product);
  }
}

async function getCoverPhoto(product){
  const card = document.querySelector(`[data-id="${product.id}"]`);
  const img = card.querySelector('img');         

  try{
    const coverRes = await fetch(`/api/get-cover-photo/${product.id}`);
    if (!coverRes.ok) {
      const body = await coverRes.json().catch(() => ({}));
      throw new Error(body.message ?? `HTTP ${coverRes.status}`);
    }

    const { cover } = await coverRes.json();
    img.src = cover ?? '/placeholder.svg';
  }
  catch(err){
    console.error(`cover failed for ${product.id}`, err);
    img.src = '/placeholder.svg';
  }

}

loadProducts();


