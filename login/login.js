
import { checkAuthentication, login } from "./auth.js";

const loginForm = document.querySelector("#loginForm");

const usernameInput = document.querySelector("#username");
const passwordInput = document.querySelector("#password");

document.addEventListener("DOMContentLoaded", async () => {
    const isAuthenticated = await checkAuthentication();

    if (isAuthenticated) {
        window.location.replace("index.html");
    }
});

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const credentials = {
        username: usernameInput.value.trim(),
        password: passwordInput.value
    };

    try {
        await login(credentials);

        window.location.replace("index.html");

    } catch (error) {
        console.error("Erro ao realizar login:", error);
        alert("Usuário ou senha inválidos.");
    }
});
