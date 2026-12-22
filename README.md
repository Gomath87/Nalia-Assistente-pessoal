# Nalia — sua secretária pessoal digital

PWA para organizar a rotina: **Hoje, Agenda, Tarefas (com Lembretes), Notas, Listas, Minha Semana, Busca, Arquivados e Configurações**.
Sem cadastro, sem login, sem servidor: tudo fica no `localStorage` do aparelho. Backup e restauração em JSON.

## Como usar
O PWA precisa ser servido por **https** (ou `localhost`) para instalar e funcionar offline.

- **Testar no computador:** `python3 -m http.server 8080` dentro desta pasta e abrir `http://localhost:8080`.
- **Publicar (grátis):** envie a pasta para GitHub Pages, Netlify, Cloudflare Pages ou Vercel. Abra o endereço no celular e use "Instalar app" / "Adicionar à tela inicial".
- **Só abrir o arquivo:** `dist/nalia-arquivo-unico.html` tem o app inteiro em um arquivo e funciona direto, **mas sem instalação PWA e sem offline garantido**.

## Arquivos
| Arquivo | Função |
|---|---|
| `index.html` | Estrutura da página |
| `css/app.css` | Identidade visual (paleta creme, névoa, sálvia, oliva, carvão) e tema escuro |
| `js/core.js` | Dados, validação, armazenamento, backup, buscas (sem DOM, testável) |
| `js/ui.js` | Ícones, formatação, folhas, diálogos, avisos |
| `js/forms.js` | Formulários e captura rápida |
| `js/views-a.js` / `js/views-b.js` | Telas |
| `js/app.js` | Rotas, ações, notificações, instalação |
| `manifest.webmanifest`, `sw.js`, `icons/` | Instalação PWA e funcionamento offline |

Para instalação PWA completa são necessários: `manifest.webmanifest`, `sw.js` e a pasta `icons/`, além de `index.html`, `css/` e `js/`.

## Testes e build
```
node --test tests/core.test.js                       # 27 testes do núcleo
NODE_PATH=<onde está o playwright> node tests/e2e.js # 53 verificações em Chromium real
python3 scripts/build.py                             # carimba o cache do sw.js e gera o arquivo único
```
Ao alterar qualquer arquivo do app, rode o build para que os aparelhos recebam a atualização.

## Notificações
Funcionam enquanto o app está aberto ou ativo em segundo plano, quando o navegador permite. O app **não promete** avisos com o app totalmente fechado (a maioria dos navegadores não permite sem servidor). Sem permissão, o aviso aparece dentro do app.
