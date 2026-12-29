# Sorteador de Eventos

Sorteador online para **sorteio de prêmios para eventos**, **sorteio de brindes** e **sorteador de nomes**. Qualquer pessoa, empresa, igreja ou escola pode configurar prêmios, logo e cores, importar participantes e abrir um telão com contagem regressiva.

Os dados ficam **somente no navegador** (`localStorage`). Não há backend, cadastro nem envio de listas para um servidor.

**Demo:** [https://sorteador.rannyzyzz.com.br](https://sorteador.rannyzyzz.com.br)

![Landing do Sorteador de Eventos](docs/images/landing-desktop.png)

## O que o app faz

- Página inicial com explicação do sorteador, vídeo “Veja como funciona” e link para o app
- Tela de configuração (`/config`) com prêmios, logo, cores, CSV e lista colada
- Telão (`/sorteio`) com escolha do prêmio, animação dos nomes, contagem regressiva, confete e ganhador
- Opção de não repetir ganhador
- Histórico de ganhadores com exportação em CSV
- Sorteio com `crypto.getRandomValues`
- Tema claro, escuro ou sistema
- Tela cheia e som opcional

![Configuração](docs/images/config-desktop.png)

![Telão com ganhador](docs/images/sorteio-ganhador-desktop.png)

## Como rodar

Pré-requisitos: Node.js 22+ e npm.

```bash
npm install
npx playwright install chromium
npm run dev
```

Abra:

- Landing: `http://localhost:5173/`
- Configuração: `http://localhost:5173/config`
- Telão: `http://localhost:5173/sorteio`

Participantes de exemplo: [`public/exemplo-participantes.csv`](public/exemplo-participantes.csv)

```csv
nome;grupo;chave
Ana Ribeiro;Equipe Azul;P001
```

Também é possível colar um nome por linha, com grupo e chave opcionais.

## Testes

```bash
npm test
```

Os testes unitários cobrem o BR Code Pix e o CRC16-CCITT. Os testes de ponta a ponta usam Playwright.

## Build e Docker

```bash
npm run build
docker build -t sorteador-de-eventos .
docker run --rm -p 8080:80 sorteador-de-eventos
```

O `Dockerfile` gera os estáticos e serve com nginx na porta **80**, com fallback para `/config` e `/sorteio`, gzip, cache longo nos assets com hash e `no-cache` no HTML.

No Coolify, publique a imagem e aponte o domínio `sorteador.rannyzyzz.com.br` para o contêiner.

## Privacidade

Não versione listas reais de participantes. O aplicativo grava configuração, nomes e histórico apenas no `localStorage` do navegador usado no evento.

## Apoio

Se o sorteador foi útil, você pode pagar um energético via Pix de valor livre.

- Nome: `RANNIER REIS`
- Chave aleatória: `1f19360f-b759-45f4-b6b6-bead3507327c`

![Modal Buy me an energy drink](docs/images/energy-desktop.png)

No app, o botão **Buy me an energy drink** aparece na página inicial e na configuração. Ele não aparece no telão durante o sorteio.

## Licença

[MIT](LICENSE)
