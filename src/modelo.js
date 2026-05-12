import './style.css'
import { supabase } from './supabase.js'

const tabela = document.getElementById('tabela-modelos')
const form = document.getElementById('modelo-form')
const modeloIdInput = document.getElementById('modelo-id')
const marcaInput = document.getElementById('marca')
const descricaoInput = document.getElementById('descricao')
const btnSalvar = document.getElementById('btn-salvar')
const btnCancelar = document.getElementById('btn-cancelar')
const btnLogout = document.getElementById('btn-logout')
const btnTheme = document.getElementById('btn-theme')
const pageBody = document.getElementById('page-body')

let modelos = []

function temaAtual() {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function opcoesSweetAlert() {
    const isDark = temaAtual() === 'dark'

    return {
        background: isDark ? '#0f172a' : '#ffffff',
        color: isDark ? '#e2e8f0' : '#0f172a',
        confirmButtonColor: '#2563eb',
        cancelButtonColor: '#64748b'
    }
}

function showMessage(title, text, icon = 'success') {
    if (window.Swal) {
        return window.Swal.fire({
            title,
            text,
            icon,
            ...opcoesSweetAlert()
        })
    }

    alert(`${title}\n${text}`)
}

async function confirmarExclusao(modelo) {
    if (!window.Swal) {
        return confirm('Deseja excluir este modelo?')
    }

    const resultado = await window.Swal.fire({
        title: 'Excluir modelo?',
        text: `${modelo.marca} - ${modelo.descricao}`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Excluir',
        cancelButtonText: 'Cancelar',
        ...opcoesSweetAlert(),
        confirmButtonColor: '#dc2626'
    })

    return resultado.isConfirmed
}

function aplicarTema(tema) {
    const dark = tema === 'dark'
    const classesTemaClaro = ['bg-yellow-100', 'text-slate-900', 'hover:bg-yellow-200']
    const classesTemaEscuro = ['bg-slate-800', 'text-white', 'hover:bg-slate-700']
    const classesFundoClaro = ['bg-slate-100', 'text-slate-800']
    const classesFundoEscuro = ['bg-slate-950', 'text-slate-100']

    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('tema', dark ? 'dark' : 'light')

    pageBody.classList.remove(...classesFundoClaro, ...classesFundoEscuro)
    pageBody.classList.add(...(dark ? classesFundoEscuro : classesFundoClaro))

    btnTheme.classList.remove(...classesTemaClaro, ...classesTemaEscuro)
    btnTheme.classList.add(...(dark ? classesTemaEscuro : classesTemaClaro))
    btnTheme.innerText = dark ? 'Modo escuro' : 'Modo claro'
    btnTheme.setAttribute('aria-label', dark ? 'Tema escuro selecionado' : 'Tema claro selecionado')
}

function limparFormulario() {
    form.reset()
    modeloIdInput.value = ''
    btnSalvar.innerText = 'Incluir'
    btnCancelar.classList.add('hidden')
    marcaInput.focus()
}

function protegerHtml(valor) {
    return String(valor ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;')
}

async function carregarModelos() {
    const { data, error } = await supabase
        .from('modelos')
        .select('*')
        .order('marca', { ascending: true })

    if (error) {
        showMessage('Erro ao carregar', error.message, 'error')
        return
    }

    modelos = data

    if (data.length === 0) {
        tabela.innerHTML = `
        <tr>
            <td colspan='3' class='p-8 text-center text-slate-500 dark:text-slate-400'>Nenhum modelo encontrado</td>
        </tr>
        `
        return
    }

    tabela.innerHTML = ''
    data.forEach((modelo) => {
        tabela.innerHTML += `
        <tr class='bg-white transition hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800'>
            <td class='p-4 font-semibold text-slate-800 dark:text-slate-100'>${protegerHtml(modelo.marca)}</td>
            <td class='p-4 text-slate-600 dark:text-slate-300'>${protegerHtml(modelo.descricao)}</td>
            <td class='p-4'>
                <div class='flex justify-end gap-2'>
                    <button type='button' data-action='editar' data-id='${modelo.id}' class='bg-amber-500 text-white px-3 py-1.5 rounded-md hover:bg-amber-600'>Alterar</button>
                    <button type='button' data-action='excluir' data-id='${modelo.id}' class='bg-red-600 text-white px-3 py-1.5 rounded-md hover:bg-red-700'>Excluir</button>
                </div>
            </td>
        </tr>
        `
    })
}

form.addEventListener('submit', async (e) => {
    e.preventDefault()

    const id = modeloIdInput.value
    const modelo = {
        marca: marcaInput.value.trim(),
        descricao: descricaoInput.value.trim()
    }

    if (!modelo.marca || !modelo.descricao) {
        showMessage('Campos obrigatorios', 'Preencha marca e modelo.', 'warning')
        return
    }

    const resultado = id
        ? await supabase.from('modelos').update(modelo).eq('id', id)
        : await supabase.from('modelos').insert(modelo)

    if (resultado.error) {
        showMessage('Erro ao salvar', resultado.error.message, 'error')
        return
    }

    showMessage('Sucesso', id ? 'Modelo alterado com sucesso.' : 'Modelo incluido com sucesso.')
    limparFormulario()
    carregarModelos()
})

btnCancelar.addEventListener('click', limparFormulario)

tabela.addEventListener('click', async (e) => {
    const botao = e.target.closest('button[data-action]')
    if (!botao) {
        return
    }

    const id = botao.dataset.id
    const action = botao.dataset.action
    const modelo = modelos.find((item) => String(item.id) === String(id))

    if (action === 'editar' && modelo) {
        modeloIdInput.value = modelo.id
        marcaInput.value = modelo.marca
        descricaoInput.value = modelo.descricao
        btnSalvar.innerText = 'Alterar'
        btnCancelar.classList.remove('hidden')
        marcaInput.focus()
        return
    }

    if (action === 'excluir') {
        const confirmar = await confirmarExclusao(modelo)
        if (!confirmar) {
            return
        }

        const { error } = await supabase
            .from('modelos')
            .delete()
            .eq('id', id)

        if (error) {
            showMessage('Erro ao excluir', error.message, 'error')
            return
        }

        showMessage('Sucesso', 'Modelo excluido com sucesso.')
        limparFormulario()
        carregarModelos()
    }
})

btnTheme.addEventListener('click', () => {
    aplicarTema(temaAtual() === 'dark' ? 'light' : 'dark')
})

btnLogout.addEventListener('click', async () => {
    await supabase.auth.signOut()
    window.location.assign('./index.html')
})

aplicarTema(localStorage.getItem('tema') === 'dark' ? 'dark' : 'light')
carregarModelos()
