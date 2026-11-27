# MM Store Share

Compartilhamento de tela com salas, apelido e participantes (WebRTC).

## Rodar no seu PC
    npm install
    npm start
Abra http://localhost:3000

## Colocar no ar (Render.com, grátis)
1. Suba esta pasta para um repositório no GitHub.
2. No Render: New > Web Service > escolha o repositório.
3. Build Command: `npm install`  |  Start Command: `npm start`
4. Pronto: o link https do Render funciona para os clientes.
O HTTPS é obrigatório para compartilhar tela fora do localhost.

## Como funciona
Cada sala tem um link `?sala=CODIGO`. Quem clica entra na mesma sala,
vê os participantes e assiste a quem estiver ao vivo (toque no quadrado).
A imagem vai direto do transmissor para cada espectador (peer-to-peer).

## Dicas
- Cada espectador consome upload do transmissor: 1080p60 usa ~12 Mbps por pessoa.
  Para muitos espectadores ou 4K, migre para um servidor SFU (LiveKit).
- Se alguém não conectar (rede corporativa/4G), configure um servidor TURN
  na constante ICE do arquivo public/index.html.
