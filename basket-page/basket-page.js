const lineItemDisplay = document.getElementById('line-items');
const checkoutBtn = document.getElementById('checkout-btn');
const checkoutMessage = document.getElementById('checkout-message');

function showCheckoutMessage(text, isError = true) {
    checkoutMessage.textContent = text;
    checkoutMessage.classList.remove('hidden', 'text-red-600', 'text-green-600');
    checkoutMessage.classList.add(isError ? 'text-red-600' : 'text-green-600');
}

checkoutBtn.addEventListener('click', async () => {
    const selected = document.querySelector('input[name="payment_method"]:checked');

    if (!selected) {
        showCheckoutMessage('Please choose a payment method.');
        return;
    }

    checkoutBtn.disabled = true;
    checkoutBtn.textContent = 'Placing order...';

    try {
        const res = await fetch('/api/place-order', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({ payment_method: selected.value })
        });

        if (res.status === 401) {
            window.location.href = '/login';
            return;
        }

        const data = await res.json();

        if (!res.ok) {
            showCheckoutMessage(data.error || 'Could not place order.');
            return;
        }

        lineItemDisplay.innerHTML = '';
        document.getElementById('total').textContent = '$0.00';
        showCheckoutMessage(`Order #${data.order.id} placed successfully!`, false);
    }
    catch (error) {
        console.error(error);
        showCheckoutMessage('Network error. Please try again.');
    }
    finally {
        checkoutBtn.disabled = false;
        checkoutBtn.textContent = 'Checkout';
    }
});

async function setUpBasket() {
    const basketItemRes = await fetch('/api/get-basket');
    if (!basketItemRes.ok) {

    }
    else {
        let total = 0;
        const data = await basketItemRes.json();
        
        data.forEach(async item => {
            const productRes = await fetch(`/api/product/${item.product_id}`);
            const productData = await productRes.json();
            
            total += productData.price_cents * item.quantity;

            const totalDisplay = document.getElementById('total');
            totalDisplay.textContent = total;
            lineItemDisplay.insertAdjacentHTML('beforeend', `
        <div class="line-item flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:border-gray-300 hover:shadow-sm transition">

            <img data-src="${item.product_id}" src=""
                 alt="${productData.name}"
                 class="w-16 h-16 object-cover rounded-lg bg-gray-100">

            <div class="product-info flex-1 min-w-0">
                <h3 class="product-name font-medium text-gray-800 truncate">
                    ${productData.name}
                </h3>

                <p class="unit-price text-sm text-gray-500 mt-1">
                    $${productData.price_cents} <span class="text-gray-400">/ unit</span>
                </p>
            </div>

            <div class="quantity-info flex flex-col items-end gap-1">
                <span class="quantity text-sm text-gray-500">
                    ${item.quantity}x
                </span>

                <span class="subtotal font-semibold text-gray-900">
                    $${(productData.price_cents * item.quantity).toFixed(2)}
                </span>
            </div>

        </div>
        `);
        const img = document.querySelector(`[data-src="${item.product_id}"]`);
        getCoverPhoto(item.product_id, img);
        });

        
    }
}

async function getCoverPhoto(productId, img) {
    try{
        const coverRes = await fetch(`/api/get-cover-photo/${productId}`);
        const coverData = await coverRes.json();
        const {cover} = coverData;

        img.src = cover;
    }
    catch(error){
        console.error(error);
    }
    
}

setUpBasket();