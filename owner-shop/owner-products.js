const productSection = document.querySelector('.js-product-grid');

//TODO: add sidebar, let owner see products, edit product names, inventory, add a db, add perishable items (keep track of date)
//mobile app that connects to store (owner only), owner can take a picture of the product, set as pic

async function loadProducts() {
  const res = await fetch('/api/products');
  if (!res.ok) {
    console.error('Request failed:', res.status);
    return;
  }
  const products = await res.json();
  console.log(products);

  for(const product of products){
    productSection.insertAdjacentHTML('beforeend', `<a href='/product?id=${product.id}'>
        <div class="card">
            <div class="card-image">
                <img src=${product.icon} alt= ${product.name} class=" w-64 h-64">
                <span class="badge">${product.name}</span>
                <p class="availability">Available <b>tomorrow</b></p>
            </div>
            <p class="card-price">${product.price}</p>
        </div></a>`)
  }

}

loadProducts();

const profileArea = document.getElementById('profile');

async function SetUpProfileArea() {
  const res = await fetch('/api/me', {
    method: 'GET',
  });

  const data = await res.json();

  if (data.loggedIn === false) {
    profileArea.insertAdjacentHTML('afterbegin', '<a href="/login" class="link-button">Login</a>');
  }
  else {

    profileArea.insertAdjacentHTML('afterbegin', `<button aria-label="Open basket">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
        </svg>
    </button>`);
  }
}

SetUpProfileArea();