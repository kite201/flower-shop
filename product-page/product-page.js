const params = new URLSearchParams(window.location.search);
const mainImgArea = document.getElementById('main-image');
const productId = params.get('id'); 

const deductButton = document.getElementById('deduct-btn');
const addButton = document.getElementById('add-btn');
const quantityDisplay = document.getElementById('qty-display')

let quantity = 1;

deductButton.addEventListener('click', () => {
    if(quantity <= 1) return;
    quantity--;
    updateQtyDisplay();
});

addButton.addEventListener('click', () => {
    if(quantity >= 10) return; //check inventory from server later
    quantity++;
    updateQtyDisplay();
});

function updateQtyDisplay(){
    quantityDisplay.textContent = quantity;
}

const addToBasketBtn = document.getElementById('add-basket-btn');

addToBasketBtn.addEventListener('click', async () => {
    const data = {
        product_id: productId,
        quantity: quantity
    };
    const res = await fetch("/api/add-to-basket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });

    if(!res.ok){
        console.error(res.error);
    }
    else{
        console.log(res.success);
    }
});



async function setupProductInfo(){
    const res = await fetch(`/api/product/${productId}`);
    if(!res.ok) {

    }
    else{
        const product = await res.json();
        const productName = document.getElementById('product-name');
        const productPrice = document.getElementById('product-price');
        const productDescription = document.getElementById('product-description');
        const photoArea = document.getElementById('photo-area');
        

        productName.textContent = product.name;
        productPrice.textContent = product.price_cents;
        productDescription.textContent = product.description;
        loadImage(photoArea, productId);

    }

}

async function loadImage(imageDisplay, product_id) {
    try {
        const res = await fetch(`/api/get-images/${product_id}`);
        if (!res.ok) return;
        const images = await res.json();
      
        images.forEach((img, index) => {
            const src = typeof img === 'string' ? img : (img.url ?? img.path ?? img.image_url);
            if (index === 0){
                const mainImg = mainImgArea.querySelector('img');
                mainImg.src = src;
            }
            if (src) addImageButton(imageDisplay, src);
        });
    } catch (err) {
        console.error('image load failed', err);
    }
}

function addImageButton(imageDisplay, src) {
    const button = document.createElement('button');
    button.className = 'thumb-btn';
    
    const img = document.createElement('img');
    img.src = src;
    img.className = 'h-full w-auto flex-none rounded object-cover';

    button.appendChild(img);
    imageDisplay.appendChild(button);

    

    button.addEventListener('click', () => {
        console.log('Button was clicked!');
        const mainImg = mainImgArea.querySelector('img');
        mainImg.src = src;
    });
}


    

setupProductInfo();