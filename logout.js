
import { logout } from "./auth.js";

const logoutButton = document.querySelector("#logoutButton");

logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;

    try {
        await logout();
    } catch (error) {
        console.error("Erro ao realizar logout:", error);

        alert("Não foi possível encerrar a sessão. Tente novamente.");

        logoutButton.disabled = false;
    }
});

