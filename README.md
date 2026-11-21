# TrainingBook

Aplicacao pessoal para planejar treinos, importar uma planilha preenchida e acompanhar a execucao e as metricas ao longo das semanas.

## Fluxo principal

1. Crie uma conta e entre no sistema.
2. Crie um planejamento com a quantidade de semanas desejada.
3. Baixe ou copie o modelo em [`.codex/Planilha_de_exemplo.xlsx`](.codex/Planilha_de_exemplo.xlsx) e preencha os exercicios, series, repeticoes, prescricoes e detalhes semanais. Para incluir um ponto no grafico de carga, comece a celula semanal com a carga numerica, por exemplo `80 kg x 8 reps`; observacoes livres continuam sendo importadas, mas nao viram pontos no grafico.
4. Na tela **Treinos**, selecione o planejamento e importe o arquivo XLSX. Confira a previa antes de substituir as sessoes existentes.
5. Marque as sessoes concluidas, acompanhe o progresso em **Planejamentos** e consulte a progressao de carga em **Metricas**.

A importacao aceita arquivos `.xlsx` de ate 5 MB, baseados no modelo. Ela substitui as sessoes das semanas do planejamento; mantenha uma copia da planilha original.

## Funcionalidades atuais

- Cadastro, login e isolamento dos planejamentos por usuario.
- Planejamentos com semanas e fases de treino.
- Cadastro de sessoes e exercicios, com series, repeticoes, carga e observacoes.
- Importacao de planilha com previa e validacao de compatibilidade de semanas.
- Marcacao de sessoes concluidas e progresso do planejamento.
- Metrica de progressao de carga por exercicio.
- Interface web responsiva com areas de planejamentos, treinos, metricas e tecnicas.

## Tecnologias

- Java 25, Quarkus 3.40 LTS e Maven.
- Hibernate ORM com Panache.
- H2 para desenvolvimento e testes; driver MySQL tambem esta incluido.
- React 19, TypeScript e Vite.
- Apache POI 6 para leitura de XLSX.

## Requisitos

- JDK 25.
- Node.js 24.22.3 ou superior e npm. O frontend atualizado usa ferramentas que exigem uma versao recente do Node 24.
- Maven Wrapper (o primeiro uso pode precisar baixar o Maven).

## Desenvolvimento

No diretorio `frontend`, instale as dependencias e inicie o Vite:

```shell
npm ci
npm run dev
```

Em outro terminal, na raiz do projeto:

```shell
./mvnw quarkus:dev -Dskip.frontend=true
```

O frontend fica no endereco mostrado pelo Vite e encaminha `/v1` para `http://localhost:8080`. A API e a Dev UI ficam em `http://localhost:8080` e `http://localhost:8080/q/dev/`.

O banco H2 de desenvolvimento fica em `data/trainingbook-dev.mv.db`. Para recria-lo, pare a aplicacao e remova esse arquivo e `data/trainingbook-dev.trace.db`; o Hibernate e a migracao de inicializacao reconstroem o schema. Isso apaga os dados locais.

## Build e validacao

```shell
cd frontend && npm test
cd frontend && npm run lint
cd frontend && npm run build
./mvnw -Dskip.frontend=true test
./mvnw package
```

O pacote Quarkus fica em `target/quarkus-app/`. O `package` compila o frontend e o incorpora aos recursos estaticos.

## Seguranca e configuracao

Em desenvolvimento, o perfil `dev` possui um segredo local para tokens. Em outros ambientes, defina `TRAININGBOOK_AUTH_SECRET` com um valor aleatorio e exclusivo, guardado fora do repositorio. Nunca reutilize o segredo de desenvolvimento em producao. Se uma base antiga tiver planejamentos sem usuario dono, defina tambem `TRAININGBOOK_LEGACY_PASSWORD` durante a primeira inicializacao para criar a conta que recebera esses dados; o projeto nao usa mais uma senha legada padrao.

O banco de producao esta configurado atualmente para H2 em arquivo sob `/data`. A migracao de schema ainda e implementada por codigo executado na inicializacao; antes de hospedar com dados importantes, migrar para Flyway/Liquibase e definir o banco de producao.

## Estado e proximos passos

Os testes do backend e frontend, o lint e o build do frontend foram validados durante a retomada. Ainda falta validar o fluxo completo com uma planilha real preenchida. O [plano de evolução e métricas](.codex/plano-evolucao-produto-metricas.md) descreve o estado atual, o resultado esperado e os critérios de aceite de cada etapa. O código está publicado no repositório privado `PabloaRuiz/trainingBook`.
