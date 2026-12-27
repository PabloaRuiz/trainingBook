# TrainingBook

Aplicativo pessoal de treino para o celular. Planeje o ciclo, registre cada série e acompanhe a evolução sem conta e sem servidor.

O uso no Android é 100% offline. Planejamentos, treinos, séries e cargas ficam no próprio aparelho, na chave `trainingbook.device.v1`. A importação de planilhas `.xlsx` também roda no celular.

## Capturas de tela

Os prints usam dados fictícios de um ciclo de hipertrofia. A interface foi capturada no viewport de celular. Toque em uma imagem para abri-la em tamanho original.

<table>
  <tr>
    <td align="center"><strong>Planos</strong><br /><a href="docs/screenshots/planos-dark.png"><img src="docs/screenshots/planos-dark.png" alt="Aba Planos no tema escuro, com progresso do ciclo" width="180" /></a></td>
    <td align="center"><strong>Treinos</strong><br /><a href="docs/screenshots/treinos-dark.png"><img src="docs/screenshots/treinos-dark.png" alt="Aba Treinos com o exercício aberto e o registro anterior" width="180" /></a></td>
    <td align="center"><strong>Cardio</strong><br /><a href="docs/screenshots/cardio-dark.png"><img src="docs/screenshots/cardio-dark.png" alt="Exercício de cardio com FC média, esforço e zonas Z1 a Z5" width="180" /></a></td>
  </tr>
  <tr>
    <td align="center"><strong>Métricas · Evolução</strong><br /><a href="docs/screenshots/metricas-evolucao-dark.png"><img src="docs/screenshots/metricas-evolucao-dark.png" alt="Aba Métricas na visão Evolução, com o gráfico de carga por semana" width="180" /></a></td>
    <td align="center"><strong>Métricas · Recordes</strong><br /><a href="docs/screenshots/metricas-recordes-dark.png"><img src="docs/screenshots/metricas-recordes-dark.png" alt="Aba Métricas na visão Recordes, com PRs por exercício" width="180" /></a></td>
    <td align="center"><strong>Tema cinza</strong><br /><a href="docs/screenshots/metricas-recordes-cinza.png"><img src="docs/screenshots/metricas-recordes-cinza.png" alt="Recordes no tema cinza com destaque laranja" width="180" /></a></td>
  </tr>
</table>

## Visual e navegação

A barra inferior tem três abas: **Planos**, **Treinos** e **Métricas**. A barra superior mostra o nome da aba e as ações da tela. Seletores e menus abrem em painéis que sobem de baixo.

Há dois temas, trocados pelo botão de sol ou lua na barra superior:

- **Escuro**, o padrão: fundo grafite `#121212` e destaque amarelo `#F2E205`.
- **Cinza**: fundo `#E5E7EB` e destaque laranja `#EA580C`.

A escolha fica salva em `trainingbook.theme`. O ícone do aplicativo é o emblema amarelo da Tríade sobre fundo `#111111`.

## Fluxo principal

1. Crie um planejamento em **Planos**, com o número de semanas do ciclo.
2. Toque no card para abrir os treinos. O menu `⋮` edita ou exclui o planejamento.
3. Em **Treinos**, escolha a semana e o dia. A faixa mostra só os dias que têm sessão, por exemplo SEG, QUA e SEX.
4. Abra o exercício e registre cada série. O app mostra o último registro daquele exercício, como `Anterior: 80 kg × 8`.
5. Marque o exercício e a sessão como feitos. O progresso aparece em **Planos**.
6. Em **Métricas**, acompanhe a evolução da carga e os recordes de cada exercício.

Também é possível montar uma sessão na própria aba **Treinos**: adicione os exercícios e repita a sessão nas semanas escolhidas.

## Planilha `.xlsx`

Baixe o [modelo de planilha](.codex/Planilha_de_exemplo.xlsx) e registre uma linha por série e semana. Mantenha prescrição e execução em colunas distintas. Carga e repetições executadas devem ser preenchidas juntas. RPE e observações são opcionais. Campo vazio significa sem registro, não zero. A aba **Orientações** explica cada coluna.

Na aba **Treinos**, abra **Planilha e fase**, baixe o modelo se precisar e envie o `.xlsx`. Confira a prévia e o aviso de substituição antes de confirmar. A importação aceita arquivos de até 5 MB no modelo atual ou no modelo legado. A quantidade de semanas da planilha precisa coincidir com a do planejamento. Valores inválidos indicam linha e campo. A confirmação substitui as sessões do planejamento.

O mesmo modelo também está no aplicativo, em `modelo-treino.xlsx`.

## Funcionalidades

- Planejamentos com semanas, fases e progresso das sessões.
- Cadastro manual de treinos com vários exercícios, com opção de repetir a sessão em semanas escolhidas.
- Registro de carga, repetições e RPE por série, separado da prescrição.
- Último registro visível em **Treinos**, tanto no card fechado quanto no exercício aberto.
- Exercícios de cardio com FC média, esforço (%) e zona Z1–Z5. A detecção usa a categoria, o nome ou a marcação manual ao criar ou editar o exercício. No cardio, o registro anterior aparece como `Anterior: 142 bpm · 70% · Z2`.
- Importação `.xlsx` com prévia, validação e aviso antes de substituir as sessões.
- **Métricas → Evolução**: aderência, cobertura, maior carga e gráfico de carga média por semana, filtrados por planejamento, intervalo de semanas e exercício.
- **Métricas → Recordes**: maior carga, 1RM estimado pela fórmula de Epley, maior volume, quando o recorde foi batido e a tendência (subiu, estável ou caiu).
- Volume semanal e RPE médio calculados só com os registros preenchidos. Ausências não entram como zero.
- Temas escuro e cinza, ícone da Tríade e uso offline no Android.

## Aplicativo no celular

Não há login. Quem tem o celular já tem os dados. O aplicativo Android não depende de servidor, VM nem Oracle.

Para gerar o APK de teste, no diretório `frontend`:

```shell
npm ci
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```

O arquivo fica em `frontend/android/app/build/outputs/apk/debug/app-debug.apk`. Ele é assinado com a chave de debug e pode ser instalado por sideload.

O backend Java continua no repositório para quem quiser a versão com servidor. O aplicativo Android não o utiliza.

## Tecnologias

- React 19, TypeScript, Vite e Capacitor 7.
- Java 25, Quarkus 3.40 LTS e Maven, no backend opcional.
- Hibernate ORM com Panache.
- H2 para desenvolvimento e testes; driver MySQL também está incluído.
- Apache POI 6 para leitura de XLSX no servidor. No aplicativo, a leitura da planilha acontece no próprio aparelho.

## Requisitos

- Node.js 24.22.3 ou superior e npm. O frontend atualizado usa ferramentas que exigem uma versão recente do Node 24.
- JDK 25, se for rodar o backend.
- Maven Wrapper (o primeiro uso pode precisar baixar o Maven).
- Android SDK 35, para gerar o APK.

## Desenvolvimento

No diretório `frontend`, instale as dependências e inicie o Vite:

```shell
npm ci
npm run dev
```

O frontend de desenvolvimento já grava os dados no navegador e não precisa do backend para o fluxo do aplicativo.

Para subir o backend opcional, em outro terminal, na raiz do projeto:

```shell
./mvnw quarkus:dev -Dskip.frontend=true
```

A API e a Dev UI ficam em `http://localhost:8080` e `http://localhost:8080/q/dev/`. O banco H2 de desenvolvimento fica em `data/trainingbook-dev.mv.db`. Para recriá-lo, pare a aplicação e remova esse arquivo e `data/trainingbook-dev.trace.db`; o Hibernate e a migração de inicialização reconstroem o schema. Isso apaga os dados locais do servidor.

## Build e validação

```shell
cd frontend && npm test
cd frontend && npm run lint
cd frontend && npm run build
./mvnw -Dskip.frontend=true test
./mvnw package
```

O pacote Quarkus fica em `target/quarkus-app/`. O `package` compila o frontend e o incorpora aos recursos estáticos.

## Segurança e configuração

Em desenvolvimento, o perfil `dev` possui um segredo local para tokens. Em outros ambientes, defina `TRAININGBOOK_AUTH_SECRET` com um valor aleatório e exclusivo, guardado fora do repositório. Nunca reutilize o segredo de desenvolvimento em produção. Se uma base antiga tiver planejamentos sem usuário dono, defina também `TRAININGBOOK_LEGACY_PASSWORD` durante a primeira inicialização para criar a conta que receberá esses dados; o projeto não usa mais uma senha legada padrão.

O banco de produção está configurado atualmente para H2 em arquivo sob `/data`. O schema usa migrações idempotentes numeradas durante a inicialização; faça cópias consistentes do arquivo H2 com a aplicação parada e teste a restauração antes de armazenar dados importantes. A persistência e a estratégia de backup de produção ainda precisam ser definidas antes da hospedagem.

Para gerar e executar a imagem Docker ARM64 com frontend e backend juntos, siga o [guia de operação e recuperação](docs/operacao-e-backup.md#imagem-docker-para-oci).

## Estado e próximos passos

O [plano de evolução e métricas](.codex/plano-evolucao-produto-metricas.md) descreve o estado atual e os critérios de aceite. O código está publicado no repositório `PabloaRuiz/trainingBook`.
