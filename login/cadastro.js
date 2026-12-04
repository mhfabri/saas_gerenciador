import { supabase } from '../supabase.js';

// formulario de cadsatro
const formCadastro = document.getElementById('formCadastro');

// mensagem

const mensagem = document.getElementById('mensagem');

// envio do formulario
formCadastro.addEventListener('submit', async (event) => {

    event.preventDefault();

    // informaçoes do cliente
    const username = document.getElementById('username').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // validação de conteudos
    if (!username || !email || !password || !confirmPassword){
        mensagem.textContent = 'Preencha todos os campos!';
        return;
    };

    // validação de tamanho da senha
    if (password.length < 8){
        mensagem.textContent = 'A senha tem que ter ao menos 8 caracteres!';
        return;
    }

    // validação de senha
    if (password !== confirmPassword){
        mensagem.textContent = 'As senhas precisam ser iguais!';
        return;
    }

    // desabilitando o botao de cadastro
    const botao = formCadastro.querySelector('button');
    botao.disabled = true;
    botao.textContent = 'Cadastrando...';

    mensagem.textContent = '';

    

    try{
        // cadastrando usuario no supabase auth
        const { data, error } = await supabase.auth.signUp({
            email: email,
            password: password,

            options: {
                data: {
                    username: username
                }
            }
        });

        // verificando os erros
        if (error){
            throw error;
        }

        // verificar a criação do usuario
        if (data.user){

            if(data.session){
                mensagem.textContent = 'Cadastro realizado com sucesso!';
            } else{
                mensagem.textContent = 'Cadastro realizado com sucesso! Verifique seu email para ativar sua conta.';
            }

            formCadastro.reset();

            console.log('Usuario cadastrado:', data.user);
        }

    } catch(error){
        console.error('Erro ao cadastrar usuario:', error);
        mensagem.textContent = 'Erro ao cadastrar usuario: ' + error.message;
    }finally{
        botao.disabled = false;
        botao.textContent = 'Cadastrar Cliente';
    }

});
