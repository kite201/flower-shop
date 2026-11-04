const form = document.querySelector('form');

const errorDisplay = document.getElementById('error-display');

async function postRegister(usernameInput, passwordInput) {
    const res = await fetch('/api/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json' // Tell the server you are sending JSON
        },
        body: JSON.stringify({
            username: usernameInput,
            password: passwordInput
        }),
        credentials: 'include' // Ensures cookies/sessions are handled correctly
    });

    const data = await res.json();

    if (res.ok) {
        console.log("Success:", data);
        window.location.replace('/login/')
    } else {
        console.log("Server error message:", data.message);
        errorDisplay.textContent = data.message;
    }
}

form.addEventListener('submit', async (e) => {
    // 1. Stop the browser from refreshing the page
    e.preventDefault();

    // 2. Grab the values from the input fields
    const usernameInput = document.getElementById('username').value;
    const passwordInput = document.getElementById('password').value;
    const confirmPasswordInput = document.getElementById('confirm-password').value;

    

    if (!usernameInput || !passwordInput) {
        errorDisplay.textContent = 'Please fill in both username and password!';
        return; // Stops the function here so fetch doesn't run
    }

    if(passwordInput !== confirmPasswordInput){
        errorDisplay.textContent = 'Password does not match!';
        return;
    }

    try {
        // 3. Send the data to your server API using fetch
        postRegister(usernameInput, passwordInput);
        console.log('sent');

    } catch (error) {
        console.error("Network or script error:", error);
    }
});