# MPB — My Personal Brag

Protótipo local de um diário de brag: você registra o que construiu, o impacto e o OKR, e compartilha um perfil público com o lead. É só front-end, com autenticação mockada e persistência em `localStorage`. Nada é enviado a um servidor.

## Como rodar

```sh
npm install
npm run dev
```

Abre em http://127.0.0.1:5190/

- `npm run build` — typecheck (`tsc`) e build de produção
- `npm run shots` — captura screenshots em `shots/` (o dev server precisa estar no ar)

Requisitos: Node.js com npm. Os dados ficam na chave `mpbPrototype.v2` do `localStorage` do navegador.

## O que está mockado

- Conta, sessão e diário vivem só neste dispositivo. Não há backend, sync nem e-mail real.
- “Continue with GitHub” não faz OAuth: no protótipo, entra na conta demo.
- O link copiado do perfil é `https://mpb.app/u/<username>`. Neste protótipo a rota real é o hash `#/u/<username>`.
- Upload de arquivos, notificações e publicação na internet não existem.

## Conta demo

O protótipo já abre autenticado como Arthur.

- E-mail: `arthur@mpb.app`
- Senha: `demo`
- Ou o botão Continue with GitHub
- Perfil público: `#/u/arthur`

Em Settings dá para sair e criar outra conta (onboarding de username, nome, headline e bio). “Reset demo data” restaura o diário de exemplo da conta Arthur.

## Decisões tomadas

- Entradas novas ficam **privadas enquanto forem rascunho**. Só viram públicas (o padrão) quando você aperta **Done**. Esc e Voltar salvam o rascunho, mas não publicam.
- No editor, o estado aparece como **Draft, private**. O controle Public/Private é o que vale depois do Done.
- No perfil público, **impacto permanece visível**. Linhas de **OKR/metric ficam ocultas** por padrão. Há um toggle por entrada (“Show OKR publicly”) e um padrão em Settings, os dois desligados.
- O Brief (export Markdown/JSON) é secundário — no menu ⋯ do ciclo e em Settings. O compartilhamento principal é o link do perfil. O Brief pode incluir entradas privadas (ligado por padrão, só para o dono).
- Tipografia: Young Serif nos títulos, Bricolage Grotesque no corpo (17px / 1.6, largura regular), Commit Mono em datas e meta.

## Próximos passos

- Autenticação de verdade (e-mail e GitHub) e um backend com sync.
- Rota pública `/u/<username>` de verdade, não só o hash do protótipo.
- Política de rascunho e visibilidade no servidor, com o mesmo modelo: rascunho privado até Done; OKR opt-in no perfil.
- Decidir se o Brief continua só como arquivo local ou se ganha um fluxo próprio de compartilhamento.
- Testes e um deploy, quando Arthur pedir.
