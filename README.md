# Flappy Words

Jogo educativo inspirado na mecânica clássica de Flappy Bird, com 30 fases de formação de palavras.

## Como executar no computador

1. Instale o Node.js (versão LTS) em https://nodejs.org/
2. Extraia esta pasta.
3. Abra o terminal dentro da pasta `flappy-words`.
4. Execute:

```bash
npm install
npm run dev
```

5. Abra o endereço local indicado pelo Vite (normalmente http://localhost:5173).

## Como publicar no Vercel

1. Envie todos os arquivos desta pasta para um repositório no GitHub.
2. No Vercel, escolha **Add New → Project** e importe o repositório.
3. O Vercel detecta Vite automaticamente.
4. Use `npm run build` como Build Command e `dist` como Output Directory.
5. Clique em Deploy.

## Pontuação

- Cada letra coletada: **+1 ponto**.
- Palavra montada corretamente: **+10 pontos**.
- Ao tocar em um cano, teto ou chão, a tentativa termina e é possível tentar a fase novamente.

## Controles

- Clique, toque na tela, barra de espaço ou seta para cima: dar impulso ao passarinho.
- Na etapa de montagem, toque nas letras para colocá-las nos espaços. Toque em uma letra já colocada para removê-la.
