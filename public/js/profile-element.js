const profileArea = document.getElementById('profile-menu');

async function SetUpProfileArea() {
  const res = await fetch('/api/me', {
    method: 'GET',
  });

  const data = await res.json();

  if (data.loggedIn === false) {
    profileArea.insertAdjacentHTML('afterbegin', '<a href="/login" class="link-button">Login</a>');
  }
  else {

    profileArea.insertAdjacentHTML('afterbegin', `  <button id="profile-btn"
                class="flex items-center gap-2 rounded-full bg-gray-100 px-3 py-2 hover:bg-gray-200">
            <span>👤</span>
            <span class="text-sm font-medium">Profile</span>
        </button>

        <div id="profile-dropdown"
            class="absolute right-0 mt-2 hidden w-48 rounded-lg border bg-white shadow-lg z-50">
            <a href="/profile" class="block px-4 py-2 text-sm hover:bg-gray-100">My profile</a>
            <a href="/basket"  class="block px-4 py-2 text-sm hover:bg-gray-100">Basket</a>
            <hr>
            <button id="logout-btn"
                    class="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-100">
            Logout
            </button>
        </div>`);

    const profileMenu = document.getElementById("profile-menu");
    const profileBtn = document.getElementById("profile-btn");
    const profileDropdown = document.getElementById("profile-dropdown");
    const logoutBtn = document.getElementById("logout-btn");

    // click button → toggle menu
    profileBtn.addEventListener("click", () => {
      profileDropdown.classList.toggle("hidden");
    });

    // click outside → close
    document.addEventListener("click", (e) => {
      if (!profileMenu.contains(e.target)) {
        profileDropdown.classList.add("hidden");
      }
    });

    // Esc → close
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") profileDropdown.classList.add("hidden");
    });

    // logout
    logoutBtn.addEventListener("click", async () => {
      await fetch("/api/logout", { method: "POST", credentials: "include" });
      window.location.href = "/";
    });
  }
}

SetUpProfileArea();