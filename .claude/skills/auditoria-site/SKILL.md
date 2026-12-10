---
name: auditoria-site
description: Auditoria do portfólio josemorais.com.br em três frentes (visão no celular, cores e contraste WCAG, segurança) que termina num relatório de achados classificados em crítico, médio e baixo, com propostas de modificação. Use ao auditar o site, revisar responsividade, contraste ou segurança, ou antes de uma publicação grande.
---

# Auditoria do site

Site estático (`index.html`, `style.css`, `main.js`, `icons/`, `certificados/`) publicado pela Vercel a cada push na `main`. Produção: https://www.josemorais.com.br

A auditoria é **somente leitura**: você mede, prova e propõe; quem aplica é o agente principal, depois que o dono aprovar cada proposta. Arquivos temporários vão para um diretório temporário do sistema (o script de medição já cria o dele).

Cada **achado** precisa de **evidência**: arquivo:linha, URL com o resultado do comando, ou valor medido (razão de contraste, pixels). Achado sem evidência fica fora do relatório.

## 1. Medição automática

Rode na raiz do projeto:

```bash
node .claude/skills/auditoria-site/scripts/medir.mjs . > "$(mktemp -d)/medidas.json"
```

Ele copia o site para um diretório temporário e mede, a 320, 375, 414, 768 e 1280px: overflow horizontal, elementos vazando da tela, textos abaixo do contraste WCAG AA (4.5:1, ou 3:1 em texto grande), alvos de toque menores que 24px (falha WCAG 2.2) ou 44px (recomendado), fontes menores que 12px e textos cortados. Também gera prints fatiados (375px e 1280px) e lista os caminhos em `prints`. Demora uns 30s.

Leituras que pedem cuidado:
- `fundoComImagemOuGradiente: true` quer dizer que o fundo foi estimado. Confirme no print antes de virar achado.
- Fonte pequena **intencional** (tags, selos e rótulos de 10 a 11px no celular) só vira achado se o print mostrar que ela fica ilegível.
- Uma lista vazia é resultado válido: registre como "verificado, sem achados".

## 2. Visão no celular (prints)

Abra **todos** os prints de 375px com Read e percorra a página de cima a baixo, seção por seção. Procure: texto sobreposto ou cortado, elementos desalinhados, cards com alturas muito desiguais, espaços vazios grandes, botões apertados, imagens distorcidas, rolagem lateral. Compare com o print de 1280px para achar o que só quebra no celular.

O painel "Monitoramento de rede" é um SVG que encolhe no celular: confira se os rótulos dos equipamentos continuam legíveis.

## 3. Cores e contraste

Além do que o script mede:
- Leia os tokens de cor no `:root` de `style.css` e veja se as cores de texto usadas fora dos tokens (hex soltos) se mantêm coerentes com eles.
- Estados de foco: `:focus-visible` existe e é visível em links, botões, campos e chips do formulário?
- Informação passada só por cor (status "Operacional", LEDs, selos) tem texto ou ícone junto?
- `prefers-reduced-motion`: as animações (canvas, pacotes do SVG, ondas, LEDs, contadores, digitação) param?

## 4. Segurança

Rode cada verificação e guarde a saída como evidência:

| Verificação | Como |
|---|---|
| Cabeçalhos HTTP | `curl -sI https://www.josemorais.com.br/`: procure `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options` ou `frame-ancestors` |
| HTTPS e domínio | `curl -sI http://josemorais.com.br/` e `curl -sI https://josemorais.com.br/` devem redirecionar para `https://www.` |
| Arquivos que não podem ser servidos | `curl -s -o /dev/null -w "%{http_code}\n"` em `/.env.local`, `/.env`, `/.git/config`, `/.vercel/project.json`, `/.claude/settings.local.json`, `/.gitignore`: todos devem dar 404 |
| Segredos no repositório | `git ls-files` sem `.env*` nem `.vercel/`; `git log -p --all` buscando `eyJ`, `token`, `secret`, `apikey`, `password`, `VERCEL_` |
| Links externos | todo `target="_blank"` com `rel="noopener"` (ou `noreferrer`) |
| Conteúdo misto e terceiros | nenhum recurso `http://`; scripts e estilos externos com `integrity` ou justificados |
| Injeção no JS | em `main.js`, `innerHTML`, `insertAdjacentHTML`, `document.write` e `eval` nunca recebem texto do usuário; URLs do formulário (WhatsApp, mailto) montadas com `encodeURIComponent` |
| E-mail do domínio | `nslookup -type=TXT josemorais.com.br` e `nslookup -type=TXT _dmarc.josemorais.com.br`: sem SPF e DMARC, qualquer um pode falsificar e-mails "@josemorais.com.br" |
| Dados pessoais expostos | e-mail e telefone no HTML são intencionais; registre como baixo, com a opção de proteção contra robôs de spam |

A Vercel define cabeçalhos por `vercel.json` (chave `headers`). Proponha a configuração exata quando faltar algum.

## 5. Relatório

Classifique cada achado por **severidade**:

- **Crítico**: segredo ou dado sensível exposto, vulnerabilidade explorável, site quebrado ou inutilizável no celular, texto principal ilegível.
- **Médio**: falha WCAG AA em texto secundário ou em alvo de toque, cabeçalho de segurança importante ausente (HSTS, CSP, nosniff), problema de layout que atrapalha o uso, SPF ou DMARC ausente.
- **Baixo**: acabamento visual, cabeçalhos complementares, melhorias recomendadas que não chegam a ser falhas.

A auditoria termina quando **todas** as verificações das seções 1 a 4 rodaram e cada uma aparece no relatório, como achado ou como "sem achados". Entregue em português, neste formato:

```
## Resumo
<3 a 5 linhas: estado geral e o que mais pede atenção>
Totais: Crítico N · Médio N · Baixo N

## Crítico
### C1. <título curto>
- Área: Celular | Cores e contraste | Segurança
- Evidência: <arquivo:linha, comando e saída, ou medida>
- Impacto: <o que acontece para quem visita>
- Proposta: <mudança concreta: arquivo, seletor ou trecho, valor antigo → novo>

## Médio
### M1. ...

## Baixo
### B1. ...

## Verificado sem achados
- <verificação>: ok (<evidência curta>)
```

Numere com C, M e B para que o dono aprove pelo número ("aplique C1 e M2").
