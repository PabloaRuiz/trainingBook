# Plano - Expansao da Aba de Tecnicas

## Objetivo

Adicionar novas tecnicas de treino na aba "Tecnicas de treino" para ampliar a referencia pratica disponivel ao usuario.

## Tecnicas a adicionar

1. Bi-set
2. Tri-set
3. Series negativas

## Escopo

Alterar a lista estatica em:

- `frontend/src/pages/TechniquesPage.tsx`

Cada tecnica deve manter o mesmo formato das tecnicas existentes:

- `id`
- `name`
- `summary`
- `what`
- `benefits`
- `whenToUse`
- `execution`
- `cautions`

## Diretriz de Conteudo

As descricoes devem ser praticas e conservadoras:

- explicar o metodo com clareza
- indicar contexto de uso
- destacar cuidados com fadiga, tecnica e recuperacao
- evitar apresentar tecnicas avancadas como obrigatorias

## Testes

Atualizar `frontend/src/pages/TechniquesPage.test.tsx` para garantir que:

- as novas tecnicas aparecem na lista
- a busca encontra uma tecnica nova
- o detalhe da tecnica selecionada e exibido

## Observacao

Essa alteracao nao exige backend, porque a aba de tecnicas atualmente e uma referencia local no frontend.
