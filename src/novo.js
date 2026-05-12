import './style.css'
import { supabase } from './supabase.js'

const cadastroForm = document.getElementById('cadastro-form')
const messageDiv = document.getElementById('message')

function showMessage(text, isError = true) {
    messageDiv.innerText = text
    messageDiv.classList.remove('hidden', 'text-red-500', 'text-green-600')
    messageDiv.classList.add(isError ? 'text-red-500' : 'text-green-600')
}

cadastroForm.addEventListener('submit', async (e) => {
    e.preventDefault()

    const email = document.getElementById('email').value
    const password = document.getElementById('password').value
    const confirmPassword = document.getElementById('confirm-password').value

    if (password !== confirmPassword) {
        showMessage('As senhas nao conferem.')
        return
    }

    const { error } = await supabase.auth.signUp({
        email: email,
        password: password
    })

    if (error) {
        showMessage(`Erro: ${error.message}`)
        return
    }

    showMessage('Usuario cadastrado com sucesso. Voce ja pode acessar o sistema.', false)
    cadastroForm.reset()
})
