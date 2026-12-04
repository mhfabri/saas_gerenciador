import { supabase } from '../supabase.js';

const loginForm = document.getElementById('loginForm');
const mensagem = document.getElementById('mensagem');

// verificando se ja nao tem uma sessao ativa

async function verificarSessao() {
    const { data, errorr } = await supabase.auth.getSession();

    if (errorr) {
        console.error('Erro ao verificar sessão:', errorr.message);
        return;
    }

    if (data.session) {
        window.location.href = 'index.html';
    }
}

verificarSessao();

loginForm.addEventListener('submit', async (event) => {

    event.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
        mensagem.textContent = 'Por favor, preencha todos os campos.';
        return;
    }

    const botao = loginForm.querySelector('button');
    botao.disabled = true;
    botao.textContent = 'Entrando...';
    mensagem.textContent = '';

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            throw error;
        }

        if (data.session) {
            mensagem.textContent = 'Login bem-sucedido!';
            console.log('Sessão:', data.session);

            window.location.href = 'index.html';
        }
    }
    catch (error) {
        console.error('Erro ao fazer login:', error.message);
        mensagem.textContent = 'Falha na autenticação. Verifique suas credenciais.';
    } finally {
        botao.disabled = false;
        botao.textContent = 'Entrar';
    }
});
