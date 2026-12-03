
const API_URL = "/api/auth";

export async function checkAuthentication() {
    try {
        const response = await fetch(`${API_URL}/session`, {
            method: "GET",
            credentials: "include"
        });

        return response.ok;

    } catch (error) {
        console.error("Erro ao verificar autenticação:", error);
        return false;
    }
}

export async function login(credentials) {
    const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(credentials)
    });

    if (!response.ok) {
        throw new Error("Falha na autenticação.");
    }

    return response.json();
}

export async function logout() {
    const response = await fetch(`${API_URL}/logout`, {
        method: "POST",
        credentials: "include"
    });

    if (!response.ok) {
        throw new Error("Falha ao encerrar a sessão.");
    }

    window.location.replace("login.html");
}
