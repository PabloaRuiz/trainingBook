# TrainingBook

Aplicação pessoal para planejar treinos, registrar cada série e acompanhar a evolução ao longo das semanas.

## Capturas de tela

As imagens usam a conta e os dados fictícios de demonstração. Clique em uma captura para abri-la em tamanho original.

<table>
  <tr>
    <td><strong>Login</strong><br /><a href="docs/screenshots/login.png"><img src="docs/screenshots/login.png" alt="Tela de login do TrainingBook" width="460" /></a></td>
    <td><strong>Planejamentos</strong><br /><a href="docs/screenshots/planejamentos.png"><img src="docs/screenshots/planejamentos.png" alt="Lista de planejamentos e progresso do ciclo" width="460" /></a></td>
  </tr>
  <tr>
    <td><strong>Treinos</strong><br /><a href="docs/screenshots/treinos.png"><img src="docs/screenshots/treinos.png" alt="Sessões de treino com exercícios e execução por série" width="460" /></a></td>
    <td><strong>Métricas</strong><br /><a href="docs/screenshots/metricas.png"><img src="docs/screenshots/metricas.png" alt="Métricas de treino e gráfico de progressão de carga" width="460" /></a></td>
  </tr>
  <tr>
    <td><strong>Técnicas</strong><br /><a href="docs/screenshots/tecnicas.png"><img src="docs/screenshots/tecnicas.png" alt="Biblioteca de técnicas de treino" width="460" /></a></td>
    <td><strong>Prévia de importação</strong><br /><a href="docs/screenshots/previa-importacao.png"><img src="docs/screenshots/previa-importacao.png" alt="Prévia de importação com semanas e aviso de substituição" width="460" /></a><br /><a href="docs/screenshots/previa-importacao-mobile.png">Ver a mesma prévia no celular</a></td>
  </tr>
</table>

## Fluxo principal

1. Crie uma conta e entre no sistema.
2. Crie um planejamento com a quantidade de semanas desejada.
3. Baixe o [modelo de planilha](.codex/Planilha_de_exemplo.xlsx) e registre uma linha por série e semana. Mantenha prescrição e execução em colunas distintas; carga e repetições executadas devem ser preenchidas juntas. RPE e observações são opcionais. Campo vazio significa sem registro, não zero. A aba **Orientações** explica cada coluna.
4. Na tela **Treinos**, escolha o planejamento, baixe o modelo se necessário e envie o XLSX. Confira a prévia e o aviso de substituição antes de confirmar.
5. Marque as sessões concluídas, acompanhe o progresso em **Planejamentos** e filtre as métricas por exercício e intervalo de semanas.

A importação aceita arquivos `.xlsx` de até 5 MB baseados no modelo estruturado ou no modelo legado anterior. A prévia mostra as séries por semana; valores inválidos indicam linha e campo. A confirmação substitui as sessões do planejamento, e a tela avisa antes de prosseguir. Mantenha uma cópia da planilha original.

## Funcionalidades atuais

- Cadastro, login e isolamento dos planejamentos por usuário.
- Planejamentos com semanas e fases de treino.
- Cadastro de sessoes e exercicios, com series, repeticoes, carga e observacoes.
- Importação de planilha com prévia e validação de compatibilidade de semanas.
- Marcação de sessões concluídas e progresso do planejamento.
- Métricas de carga, repetições, aderência, volume e RPE filtradas por exercício e período.
- Registro de carga, repetições e RPE por série, separado da prescrição.
- Volume semanal e RPE médio calculados a partir dos registros disponíveis; ausências não são contadas como zero.
- O gráfico semanal de carga usa a média das cargas informadas nas séries do exercício naquela semana.
- Interface web responsiva com identidade visual própria, áreas de planejamentos, treinos, métricas e técnicas.

## Tecnologias

- Java 25, Quarkus 3.40 LTS e Maven.
- Hibernate ORM com Panache.
- H2 para desenvolvimento e testes; driver MySQL também está incluído.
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

O banco de produção usa H2 em arquivo sob `/data`, persistido no volume da VM OCI. O schema usa migrações idempotentes numeradas durante a inicialização; faça cópias consistentes do arquivo H2 com a aplicação parada e teste a restauração antes de armazenar dados importantes. O backup permanece manual e ainda não tem agendamento nem cópia remota.

### Observabilidade inicial

Esta etapa é passiva e manual: a aplicação coleta métricas Micrometer de runtime e HTTP e grava seus logs, sem alertas nem ações automáticas. As métricas Prometheus ficam disponíveis em `/q/metrics`, na interface interna de gerenciamento do Quarkus. Elas permanecem em memória desde a inicialização e ainda não são armazenadas em uma série histórica; para análise diária, é preciso consultar e salvar snapshots.

Os logs são gravados e rotacionados por data em `/data/trainingbook.log`. Na OCI, `/data` está no volume persistente da VM, junto do banco H2, então os arquivos ocupam espaço do armazenamento em bloco. O endpoint autenticado `/v1/integration/logs/{data}` permite baixar o arquivo de uma data para análise local. O fluxo inicial é baixar e revisar os logs diariamente e consultar/salvar snapshots das métricas pela interface administrativa, acessível por túnel SSH. A rotação sozinha não apaga arquivos antigos. O script `ops/cleanup-trainingbook-logs.sh` prepara uma limpeza diária que conserva o arquivo de ontem durante o dia para download e remove arquivos mais antigos; ele ainda precisa ser instalado no cron da VM. Downloads automatizados, armazenamento histórico das métricas e dashboards ficam para uma etapa posterior.

O [guia de observabilidade inicial](docs/observabilidade-inicial.md) descreve endpoints, armazenamento e rotina operacional.

A implantação atual na OCI usa uma VM E2 Micro amd64; consulte o [guia de hospedagem OCI](docs/hospedagem-oci.md). Para operação, backup e a alternativa de build ARM64 para A1, veja o [guia de operação e recuperação](docs/operacao-e-backup.md#imagem-docker-para-oci).

## Estado e proximos passos

O [plano de evolução e métricas](.codex/plano-evolucao-produto-metricas.md) descreve o estado atual e os critérios de aceite. O código está publicado no repositório privado `PabloaRuiz/trainingBook`.
