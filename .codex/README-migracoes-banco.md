# Tarefa - Versionar Migracoes do Banco

## Contexto

O TrainingBook hoje usa Hibernate com `schema-management.strategy=update` no ambiente de desenvolvimento e possui uma migracao manual em `DatabaseSchemaMigration` para adicionar `training_sessions.completed`.

Isso resolveu a evolucao atual, mas tende a ficar fragil conforme novas colunas e tabelas forem adicionadas. O problema recente com o banco local indica que o projeto precisa de migracoes versionadas para manter o schema previsivel entre reinicios, ambientes e futuras alteracoes.

## Objetivo

Adicionar controle formal de migracoes de banco para o backend, preferencialmente com Flyway ou Liquibase, e documentar o fluxo para recriar o banco local quando necessario.

## Escopo Principal

- Escolher uma ferramenta de migracao compativel com Quarkus.
- Criar a primeira migracao versionada com o schema atual esperado.
- Migrar o ajuste de `training_sessions.completed` para uma migracao formal.
- Remover ou reduzir a dependencia de `DatabaseSchemaMigration`, se ela deixar de ser necessaria.
- Garantir que o banco H2 de desenvolvimento e o banco de testes continuem subindo corretamente.
- Documentar como zerar o banco local em desenvolvimento.

## Recomendacao Tecnica

### Flyway

Flyway tende a ser suficiente para este projeto neste momento porque:

- o schema ainda e simples;
- as migracoes podem ser SQL puro;
- o historico fica facil de revisar;
- integra bem com Quarkus.

Dependencia esperada:

```xml
<dependency>
    <groupId>io.quarkus</groupId>
    <artifactId>quarkus-flyway</artifactId>
</dependency>
```

Diretorio esperado:

```text
src/main/resources/db/migration
```

Exemplo de arquivo inicial:

```text
V1__initial_schema.sql
```

## Decisoes a Tomar

- Usar Flyway ou Liquibase.
- Definir se a primeira migracao cria todo o schema do zero ou apenas cobre deltas sobre o schema atual.
- Definir se `dev` deve continuar com `hibernate-orm.schema-management.strategy=update` ou passar para `none`/`validate` depois que as migracoes estiverem confiaveis.
- Definir estrategia para dados locais antigos: apagar banco local ou criar migracao compatibilidade.

## Criterios de Aceitacao

- Subir a aplicacao em dev com banco vazio cria o schema completo automaticamente.
- `mvn -Dskip.frontend=true test` continua passando.
- A importacao da planilha `.codex/Planilha_de_exemplo.xlsx` continua funcionando.
- A coluna `training_sessions.completed` existe com default `false` para sessoes novas/importadas.
- O projeto tem instrucao clara para apagar/recriar o banco local.
- Nao existe duplicidade perigosa entre migracao formal e `DatabaseSchemaMigration`.

## Comandos de Validacao

```bash
mvn -Dskip.frontend=true test
```

```bash
npm test -- --run
```

```bash
npm run build
```

## Documentacao Recomendada

Adicionar ao README principal ou ao README do frontend/backend uma secao curta:

```text
Banco local de desenvolvimento

O banco H2 fica em data/trainingbook-dev.mv.db.
Para recriar do zero, pare a aplicacao e remova:

data/trainingbook-dev.mv.db
data/trainingbook-dev.trace.db

Ao subir novamente, as migracoes recriam o schema.
```

## Fora de Escopo

- Migrar para PostgreSQL/MySQL em producao.
- Criar seed de dados.
- Criar historico de importacoes.
- Reestruturar entidades de dominio.
- Alterar o formato da planilha XLSX.
