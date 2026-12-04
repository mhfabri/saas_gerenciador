import{supabase} from '../supabase.js';

async function protegerPainel() {
    try{
        const{data,error} = await supabase.auth.getUser();

        if(error || !data.user) {
            window.location.href = 'login.html';
            return;
        }

        console.log('usuario permitido:', data.user);

        window.supabaseClient = supabase;

        const script = document.createElement('script');

        script.src = '../assets/script.js';
        document.body.appendChild(script);
    }catch(error) {
        console.error('Erro ao verificar usuario:', error);
        window.location.href = './login.html';
    }
}

protegerPainel();