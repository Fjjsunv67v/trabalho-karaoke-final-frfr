const listaEl = document.getElementById('listaMusicas');
const nomeEl = document.getElementById('nomeMusica');
const artistaEl = document.getElementById('artista');
const tagEl = document.getElementById('tag');
const letraEl = document.getElementById('letra');
const contadorEl = document.getElementById('contador');
const btnTocar = document.getElementById('btnTocar');

let musicaAtual = null;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// artista pode vir como texto ou como { id, nome }
const nomeArtista = (m) => (m.artista && m.artista.nome) ? m.artista.nome : (m.artista || '');

async function carregarPlaylist() {
    const resposta = await fetch('/api/musicas');
    const musicas = await resposta.json();

    listaEl.innerHTML = '';
    musicas.forEach((musica) => {
        const item = document.createElement('li');

        const texto = document.createElement('span');
        texto.textContent = `${musica.nome} — ${nomeArtista(musica)}`;

        const btnApagar = document.createElement('button');
        btnApagar.type = 'button';
        btnApagar.className = 'btnApagar';
        btnApagar.textContent = '🗑';
        btnApagar.title = 'Apagar música';
        btnApagar.addEventListener('click', (evento) => {
            evento.stopPropagation();   // não deixa o clique "escolher" a música
            apagarMusica(musica);
        });

        item.appendChild(texto);
        item.appendChild(btnApagar);
        item.addEventListener('click', () => escolherMusica(musica.id));
        listaEl.appendChild(item);
    });
}

async function apagarMusica(musica) {
    if (!confirm(`Apagar "${musica.nome}"? Isso também apaga a letra.`)) return;

    try {
        const resposta = await fetch(`/api/musicas/${musica.id}`, { method: 'DELETE' });
        if (!resposta.ok) {
            const dados = await resposta.json();
            return alert(dados.erro || 'Não foi possível apagar.');
        }
    } catch (erro) {
        return alert('Erro de conexão com o servidor.');
    }

    // se a música apagada estava no palco, limpa o palco
    if (musicaAtual && musicaAtual.id === musica.id) {
        musicaAtual = null;
        nomeEl.textContent = 'Escolha uma música';
        artistaEl.textContent = '';
        tagEl.textContent = '';
        letraEl.textContent = '';
        contadorEl.textContent = '';
        btnTocar.disabled = true;
    }
    carregarPlaylist();
}

async function escolherMusica(id) {
    const resposta = await fetch(`/api/musicas/${id}`);
    if (!resposta.ok) {
        nomeEl.textContent = 'Música não encontrada';
        return;
    }
    musicaAtual = await resposta.json();

    nomeEl.textContent = musicaAtual.nome;
    artistaEl.textContent = nomeArtista(musicaAtual);
    tagEl.textContent = '';
    letraEl.textContent = '';
    contadorEl.textContent = '';
    btnTocar.disabled = false;
}

async function tocar() {
    if (!musicaAtual) return;
    btnTocar.disabled = true;

    const partes = musicaAtual.partes || [];

    if (partes.length === 0) {
        letraEl.textContent = 'Letra ainda não cadastrada.';
    } else {
        for (let i = 0; i < partes.length; i++) {
            const parte = partes[i];
            tagEl.textContent = parte.tag;
            letraEl.textContent = parte.letra;
            contadorEl.textContent = `parte ${i + 1} de ${partes.length}`;
            await sleep(parte.tempoEspera); // milissegundos
        }
        tagEl.textContent = '';
        letraEl.textContent = 'Fim da música!';
        contadorEl.textContent = '';
    }

    btnTocar.disabled = false;
}

btnTocar.addEventListener('click', tocar);

// ----- Formulário "Adicionar música" -----
const formMusica = document.getElementById('formMusica');
const btnSalvar = document.getElementById('btnSalvar');
const msgForm = document.getElementById('msgForm');

formMusica.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    btnSalvar.disabled = true;
    msgForm.className = '';
    msgForm.textContent = 'Salvando...';

    try {
        const resposta = await fetch('/api/musicas', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nome: document.getElementById('inputNome').value,
                artista: document.getElementById('inputArtista').value,
                letra: document.getElementById('inputLetra').value
            })
        });
        const dados = await resposta.json();

        if (!resposta.ok) {
            msgForm.className = 'erro';
            msgForm.textContent = dados.erro || 'Não foi possível salvar.';
            return;
        }

        formMusica.reset();
        msgForm.className = 'ok';
        msgForm.textContent = `"${dados.nome}" foi adicionada!`;
        await carregarPlaylist();
        await escolherMusica(dados.id);   // já deixa a música nova pronta para tocar
    } catch (erro) {
        msgForm.className = 'erro';
        msgForm.textContent = 'Erro de conexão com o servidor.';
    } finally {
        btnSalvar.disabled = false;
    }
});

carregarPlaylist();