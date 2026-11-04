
const shopName = `Kite's coffee store`;
const storeLogoSrc = '/hero-banner.jpg';
const stampsNeeded = 8;

const customerName = 'BlackPanther123';
const stampsEarned = 12;
const rewardsRedeemed = 1;

let currentStampCount = 5;

const storeName = document.getElementById('store-name');
const currentStamps = document.getElementById('current-stamp-display');
const stampsNeededDisplay = document.getElementById('stamps-needed');
const stampArea = document.getElementById('stamp-area');

const encourageArea = document.getElementById('encourage-area');
const customerHistory = document.getElementById('customer-history');

const NS = "http://www.w3.org/2000/svg";

function setUpStampArea(shopName, stampsNeeded) {
    storeName.textContent = shopName;
    currentStamps.textContent = `${currentStampCount} out of ${stampsNeeded}`;
    stampsNeededDisplay.textContent = `${stampsNeeded - currentStampCount} to go`;

    for (let i = 1; i <= stampsNeeded; i++) {
        const stampSlot = document.createElement('div');
        const svg = document.createElementNS(NS, "svg");
        const use = document.createElementNS(NS, "use");
        if (i <= currentStampCount) {
            stampSlot.className = "size-[70px] rounded-full border-2 border-amber-300 bg-[#5a5230] text-amber-200 grid place-items-center";
            svg.setAttribute("class", 'size-7');
            use.setAttribute("href", "#" + 'check');

        }
        else {
            stampSlot.className = "size-[70px] rounded-full border-2 border-amber-300 bg-[#5a5230] text-amber-200 grid place-items-center";
            svg.setAttribute("class", 'size-6');
            use.setAttribute("href", "#" + 'mug');

        }


        svg.appendChild(use);
        stampSlot.appendChild(svg);
        stampArea.appendChild(stampSlot);
    }

    encourageArea.textContent = `${customerName}, ${stampsNeeded - currentStampCount} more for a free one!`;
    customerHistory.textContent = `${stampsEarned} stamps earned · ${rewardsRedeemed} rewards redeemed`;
}

setUpStampArea(shopName, stampsNeeded);

