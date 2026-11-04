const ordersDisplay = document.getElementById('orders-display');

function formatDate(value) {
    return new Date(value).toLocaleString();
}

function formatPrice(cents) {
    return `$${(Number(cents) / 100).toFixed(2)}`;
}

async function loadOrders() {
    try {
        const res = await fetch('/api/get-all-orders', { credentials: 'include' });

        if (res.status === 401) {
            window.location.href = '/login';
            return;
        }

        if (!res.ok) {
            ordersDisplay.innerHTML = `<p class="text-red-600">${res.status === 403 ? 'Not authorized.' : 'Failed to load orders.'}</p>`;
            return;
        }

        const orders = await res.json();

        if (!orders.length) {
            ordersDisplay.innerHTML = '<p class="text-gray-500">No orders yet.</p>';
            return;
        }

        ordersDisplay.innerHTML = orders.map(order => `
            <div class="border border-gray-200 rounded-2xl p-5 shadow-sm bg-white">
                <div class="flex flex-wrap justify-between items-start gap-2 mb-3">
                    <div>
                        <h2 class="text-lg font-semibold text-gray-800">Order #${order.id}</h2>
                        <p class="text-sm text-gray-500">
                            ${order.customer_username ?? 'Unknown customer'} &middot; ${formatDate(order.created_at)}
                        </p>
                    </div>
                    <div class="text-right">
                        <span class="inline-block rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-gray-600">
                            ${order.status}
                        </span>
                        <p class="mt-2 text-sm font-medium text-gray-700">${order.payment_method}</p>
                    </div>
                </div>

                <ul class="divide-y divide-gray-100 text-sm">
                    ${order.items.map(item => `
                        <li class="flex justify-between py-2">
                            <span class="text-gray-700">
                                ${item.name ?? `Product #${item.product_id}`} &times; ${item.quantity}
                            </span>
                            <span class="text-gray-500">${formatPrice(item.unit_price)} each</span>
                        </li>
                    `).join('')}
                </ul>

                <div class="mt-3 flex justify-between border-t border-gray-200 pt-3 font-semibold text-gray-900">
                    <span>Total</span>
                    <span>${formatPrice(order.total)}</span>
                </div>
            </div>
        `).join('');
    }
    catch (error) {
        console.error(error);
        ordersDisplay.innerHTML = '<p class="text-red-600">Network error while loading orders.</p>';
    }
}

loadOrders();
