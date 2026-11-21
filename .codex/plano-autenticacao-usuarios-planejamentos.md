# Plano - Autenticacao, Usuarios e Isolamento de Planejamentos

## Objetivo

Implementar a segunda fase do TrainingBook: permitir cadastro e login de usuarios para que cada pessoa tenha acesso somente aos seus proprios planejamentos, metricas, treinos, sessoes, exercicios e importacoes.

A regra principal desta fase e adicionar uma camada de identidade e escopo de acesso sem reescrever a logica de planejamento que ja esta funcionando.

## Decisao de Linguagem

Usar o termo **usuario** para representar a pessoa cadastrada no sistema.

Evitar usar "sessao" como nome principal desta fase, porque o dominio ja possui `TrainingSession`, que representa uma sessao de treino. Para login, usar termos como:

- autenticacao;
- usuario autenticado;
- sessao de login;
- token de acesso.

## Estado Atual

Hoje o sistema trabalha com planejamentos globais:

- `Planning` nao pertence a nenhum usuario.
- `PlanningRepository.listByTitle()` lista todos os planejamentos.
- `PlanningService.requirePlanning(id)` busca qualquer planejamento pelo `id`.
- As metricas calculam dados a partir de um `Planning` ja carregado.
- O frontend consome `/v1/plannings` diretamente, sem enviar credenciais de usuario.

Isso esta correto para a fase atual, mas na segunda fase todos os acessos a planejamento precisam ser filtrados pelo usuario autenticado.

## Principio Tecnico

A logica de planejamento, semanas, treinos, exercicios, importacao de planilha e metricas deve continuar praticamente igual.

O que muda e a fronteira de acesso:

```text
Antes:
buscar planejamento por id

Depois:
buscar planejamento por id + usuario autenticado
```

Assim, a metrica continua recebendo um `Planning`, mas esse planejamento ja tera sido validado como pertencente ao usuario logado.

## Escopo Principal

### Backend - Usuarios

Criar uma entidade de usuario, por exemplo `User` ou `ApplicationUser`.

Campos sugeridos:

- `id`;
- `name`;
- `email`;
- `passwordHash`;
- `createdAt`;
- `updatedAt` ou equivalente, se o projeto passar a usar auditoria.

Regras:

- email obrigatorio;
- email unico;
- senha obrigatoria no cadastro;
- nunca persistir senha em texto puro;
- retornar dados publicos do usuario sem expor `passwordHash`.

### Backend - Autenticacao

Criar endpoints de autenticacao.

Endpoints sugeridos:

- `POST /v1/auth/register`
- `POST /v1/auth/login`
- `GET /v1/auth/me`

Payloads sugeridos:

```json
{
  "name": "Pablo",
  "email": "pablo@example.com",
  "password": "senha-segura"
}
```

```json
{
  "email": "pablo@example.com",
  "password": "senha-segura"
}
```

Resposta de login sugerida:

```json
{
  "accessToken": "jwt",
  "user": {
    "id": "uuid",
    "name": "Pablo",
    "email": "pablo@example.com"
  }
}
```

### Backend - Segurança

Adicionar suporte a autenticacao por token.

Opcoes tecnicas:

- JWT com Quarkus Security;
- cookie HTTP-only com sessao server-side;
- abordagem simples temporaria para desenvolvimento local.

Recomendacao para esta fase:

- usar JWT;
- proteger rotas de planejamento com usuario autenticado;
- manter `/v1/auth/register` e `/v1/auth/login` publicos;
- evitar depender de estado de sessao no servidor.

Possiveis dependencias Quarkus:

- `quarkus-smallrye-jwt`;
- `quarkus-security`;
- biblioteca de hash de senha, se necessario.

### Backend - Relacionamento com Planejamento

Adicionar relacionamento entre `Planning` e usuario.

Modelo sugerido:

```text
users 1 --- N plannings
```

Alteracoes em `Planning`:

- adicionar campo `owner` ou `user`;
- mapear `@ManyToOne(optional = false)`;
- criar coluna `user_id` em `plannings`;
- garantir que novos planejamentos sejam criados para o usuario logado.

### Backend - Repositorio

Alterar consultas para sempre considerar o usuario.

Exemplos de metodos desejados:

- `listByTitleAndUser(String title, User user)`;
- `findByIdAndUser(UUID planningId, User user)`;
- `deleteByIdAndUser(UUID planningId, User user)`.

O ponto critico e remover o acesso direto por `planningId` quando a rota for privada.

Risco a evitar:

```java
repository.findByIdOptional(planningId)
```

Em rotas autenticadas, isso permite que um usuario acesse um planejamento de outro usuario se descobrir ou receber o UUID.

### Backend - Servico de Usuario Atual

Criar um componente para obter o usuario autenticado.

Nome sugerido:

- `CurrentUserService`;
- `AuthenticatedUserProvider`;
- `SecurityIdentityUserProvider`.

Responsabilidades:

- ler a identidade autenticada;
- localizar o usuario no banco pelo email ou subject do token;
- centralizar erro de autenticacao quando o usuario nao existir mais;
- evitar espalhar detalhes de JWT dentro de `PlanningService`.

### Backend - PlanningService

Alterar os metodos de planejamento para operar no escopo do usuario atual.

Exemplos:

- `list(title)` deve listar apenas planejamentos do usuario logado;
- `find(planningId)` deve buscar por `planningId + usuario`;
- `create(request)` deve associar o planejamento ao usuario logado;
- `update/delete` devem validar propriedade;
- alteracoes em semanas, sessoes e exercicios devem passar pelo planejamento ja filtrado.

As regras internas de:

- `getTotalSessions`;
- `getCompletedSessions`;
- `getProgressPercentage`;
- `LoadProgressionService`;
- `SpreadsheetImportService`;

nao precisam ser reescritas, desde que recebam um planejamento ja autorizado.

### Backend - Migracao de Banco

Como o projeto usa H2 em desenvolvimento com `schema-management.strategy=update` e ja possui `DatabaseSchemaMigration`, a migracao precisa ser planejada com cuidado.

Tarefas:

- criar tabela de usuarios;
- adicionar `user_id` em `plannings`;
- definir estrategia para planejamentos existentes;
- decidir se dados antigos serao associados a um usuario padrao ou se o banco dev sera recriado.

Para ambiente de desenvolvimento local, opcoes aceitaveis:

1. recriar o banco local se nao houver dados importantes;
2. criar usuario padrao e associar planejamentos existentes a ele;
3. manter migracao temporaria em `DatabaseSchemaMigration`.

Para producao, o ideal seria usar uma ferramenta de migracao versionada como Flyway ou Liquibase antes de crescer o numero de alteracoes de schema.

### Frontend - Fluxo de Autenticacao

Criar telas ou estados para:

- cadastro;
- login;
- usuario logado;
- logout;
- carregamento inicial da sessao.

Rotas sugeridas:

- `/login`;
- `/cadastro`;
- aplicacao autenticada nas rotas atuais.

Comportamento:

- se nao houver token, redirecionar para login;
- apos login, carregar planejamentos do usuario;
- apos logout, limpar token, usuario atual e selecao de planejamento.

### Frontend - API Client

Alterar `frontend/src/services/api.ts` para enviar token nas requisicoes privadas.

Exemplo conceitual:

```ts
headers: {
  Authorization: `Bearer ${token}`,
}
```

Tambem sera necessario:

- tratar erro `401` como sessao expirada;
- evitar manter `planningSelection` antigo apos logout;
- separar chamadas de autenticacao de chamadas de planejamento.

### Frontend - Estado de Usuario

Criar uma camada simples para estado de autenticacao.

Opcoes:

- `AuthContext` em React;
- service local com eventos;
- armazenamento simples em `localStorage` para o MVP.

Recomendacao para esta fase:

- usar `AuthContext`;
- guardar token em `localStorage` no MVP;
- centralizar login/logout em um unico ponto;
- deixar uma nota tecnica para futura evolucao para cookie HTTP-only se o app for exposto publicamente.

### Frontend - Selecao de Planejamento

Revisar `planningSelection`.

Ao separar por usuario:

- a selecao salva precisa ser por usuario ou limpa no logout;
- se o planejamento salvo nao existir para o usuario atual, selecionar outro ou deixar vazio;
- nunca assumir que um `planningId` salvo localmente ainda pertence ao usuario atual.

## Fora de Escopo Nesta Fase

Nao implementar ainda:

- perfis de treinador/aluno;
- compartilhamento de planejamento entre usuarios;
- recuperacao de senha por email;
- confirmacao de email;
- login social;
- permissoes avancadas;
- multitenancy por organizacao;
- historico de execucao real de treino;
- auditoria completa de alteracoes.

Esses pontos podem virar fases futuras quando o produto pedir.

## Impacto Esperado nas Funcionalidades Existentes

### Planejamentos

Devem continuar funcionando, mas sempre filtrados pelo usuario autenticado.

### Treinos e Exercicios

Devem continuar funcionando sem mudanca conceitual, porque sao acessados a partir de um planejamento autorizado.

### Importacao XLSX

Nao precisa mudar a regra de importacao.

Apenas garantir que:

- o planejamento usado na pre-visualizacao pertence ao usuario;
- o planejamento usado na importacao pertence ao usuario;
- usuario A nao consegue importar planilha em planejamento do usuario B.

### Metricas

Nao precisa mudar o calculo.

Apenas garantir que:

- `GET /v1/plannings/{planningId}/metrics/load-progression` busque o planejamento pelo usuario logado;
- usuario A nao consiga consultar metricas de usuario B.

## Ordem Recomendada de Implementacao

1. Criar entidade, repositorio e DTOs de usuario.
2. Implementar hash de senha e casos de uso de cadastro/login.
3. Configurar autenticacao JWT no backend.
4. Criar `CurrentUserService`.
5. Relacionar `Planning` com usuario.
6. Atualizar `PlanningRepository` para consultas por usuario.
7. Atualizar `PlanningService` para usar o usuario autenticado.
8. Proteger endpoints de planejamento.
9. Criar testes backend de cadastro, login e isolamento.
10. Criar `AuthContext` no frontend.
11. Criar telas de login/cadastro/logout.
12. Atualizar `api.ts` para enviar token.
13. Ajustar selecao de planejamento por usuario.
14. Testar fluxo completo manualmente.

## Testes Backend

### Autenticacao

- cadastrar usuario com sucesso;
- bloquear email duplicado;
- bloquear senha ausente;
- bloquear login com senha invalida;
- bloquear login com email inexistente;
- retornar dados publicos em `/v1/auth/me`.

### Isolamento de Planejamentos

- usuario A lista apenas seus planejamentos;
- usuario B lista apenas seus planejamentos;
- usuario A nao acessa planejamento do usuario B por id;
- usuario A nao atualiza planejamento do usuario B;
- usuario A nao exclui planejamento do usuario B;
- usuario A nao altera semana, sessao ou exercicio do usuario B;
- usuario A nao marca conclusao de sessao do usuario B.

### Importacao e Metricas

- usuario A nao consegue importar planilha em planejamento do usuario B;
- usuario A nao consegue visualizar pre-visualizacao de importacao de planejamento do usuario B;
- usuario A nao consegue consultar metricas de planejamento do usuario B;
- metricas continuam corretas para o planejamento do usuario autorizado.

## Testes Frontend

- usuario consegue se cadastrar;
- usuario consegue fazer login;
- usuario sem token ve a tela de login;
- usuario logado ve apenas seus planejamentos;
- logout limpa token e selecao local;
- erro `401` redireciona para login ou mostra estado de sessao expirada;
- selecao de planejamento antiga nao quebra quando outro usuario entra no mesmo navegador.

## Criterios de Aceite

Esta fase pode ser considerada concluida quando:

- usuarios conseguem se cadastrar e fazer login;
- rotas privadas exigem autenticacao;
- novos planejamentos sao associados ao usuario logado;
- listagem de planejamentos mostra apenas dados do usuario atual;
- nenhum endpoint de planejamento permite acesso cruzado entre usuarios;
- importacao XLSX respeita o dono do planejamento;
- metricas respeitam o dono do planejamento;
- frontend possui fluxo minimo de login, cadastro e logout;
- testes automatizados cobrem autenticacao e isolamento entre usuarios.

## Riscos e Cuidados

- Nao deixar nenhum `findById(planningId)` em fluxo autenticado sem validar usuario.
- Nao salvar senha em texto puro.
- Nao expor `passwordHash` em DTOs.
- Nao manter `planningSelection` entre usuarios diferentes.
- Nao tratar UUID dificil de adivinhar como mecanismo de seguranca.
- Nao misturar regra de autenticacao dentro das entidades de dominio.
- Nao reescrever metricas e importacao sem necessidade.

## Decisoes Pendentes

- Usar JWT desde o inicio ou uma autenticacao local simplificada no MVP?
- O token ficara em `localStorage` ou cookie HTTP-only?
- O banco dev atual deve ser migrado ou recriado?
- Usuarios existentes serao criados manualmente ou via tela de cadastro?
- O email sera usado como identificador unico de login?

## Recomendacao Final

Implementar esta fase como uma camada de identidade e autorizacao ao redor do dominio existente.

O dominio de planejamento esta funcionando e deve ser preservado. A mudanca correta e garantir que todo planejamento carregado pelo backend ja esteja dentro do escopo do usuario autenticado antes de chegar nas regras de semanas, sessoes, exercicios, importacao ou metricas.
