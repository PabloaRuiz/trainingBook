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

Também é possível montar uma sessão manualmente em **Treinos → Montar treino**: adicione todos os exercícios na mesma tela e selecione as semanas em que deseja repetir a sessão.

A importação aceita arquivos `.xlsx` de até 5 MB baseados no modelo estruturado ou no modelo legado anterior. A prévia mostra as séries por semana; valores inválidos indicam linha e campo. A confirmação substitui as sessões do planejamento, e a tela avisa antes de prosseguir. Mantenha uma cópia da planilha original.

## Funcionalidades atuais

- Cadastro, login e isolamento dos planejamentos por usuário.
- Planejamentos com semanas e fases de treino.
- Cadastro manual de sessões com vários exercícios em uma tela, com opção de repetir a sessão em semanas escolhidas.
- Cadastro e edição de exercícios, com séries, repetições, carga e observações.
- Importação de planilha com prévia e validação de compatibilidade de semanas.
- Marcação de sessões concluídas e progresso do planejamento.
- Métricas de carga, repetições, aderência, volume e RPE filtradas por exercício e período.
- Registro de carga, repetições e RPE por série, separado da prescrição.
- Volume semanal e RPE médio calculados a partir dos registros disponíveis; ausências não são contadas como zero.
- O gráfico semanal de carga usa a média das cargas informadas nas séries do exercício naquela semana.
- Interface em creme ou grafite, à escolha de quem usa, no computador e no celular, com instalação na tela inicial (PWA). Áreas de planejamentos, treinos, métricas e técnicas.

## Aplicativo no celular

O uso no dia a dia não depende de servidor, VM nem Oracle. O aplicativo Android guarda planejamentos, treinos, séries e cargas no próprio aparelho. Não há conta: quem tem o celular já tem os dados.

Para gerar o APK de teste, no diretório `frontend`:

```shell
npm ci
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

O arquivo fica em `frontend/android/app/build/outputs/apk/debug/app-debug.apk`. Ele é assinado com a chave de debug e pode ser instalado por sideload. O modelo de planilha continua disponível no app, e a importação XLSX, com prévia, roda no celular.

O backend Java segue no repositório para quem quiser a versão com servidor. O aplicativo não o utiliza.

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

O banco de produção está configurado atualmente para H2 em arquivo sob `/data`. O schema usa migrações idempotentes numeradas durante a inicialização; faça cópias consistentes do arquivo H2 com a aplicação parada e teste a restauração antes de armazenar dados importantes. A persistência e a estratégia de backup de produção ainda precisam ser definidas antes da hospedagem.

Para gerar e executar a imagem Docker ARM64 com frontend e backend juntos, siga o [guia de operação e recuperação](docs/operacao-e-backup.md#imagem-docker-para-oci).

## Estado e proximos passos

O [plano de evolução e métricas](.codex/plano-evolucao-produto-metricas.md) descreve o estado atual e os critérios de aceite. O código está publicado no repositório privado `PabloaRuiz/trainingBook`.
