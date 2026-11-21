# Plano de evolução do TrainingBook e suas métricas

## Objetivo

O TrainingBook deve transformar uma planilha preenchida em um registro confiável do treino. O fluxo esperado é planejar, registrar o que foi executado, importar sem perder informação e consultar uma evolução que corresponda aos dados da planilha.

Este plano acompanha duas coisas diferentes: a qualidade e evolução do produto, e a evolução dos treinos registrados. Não vamos misturá-las em um único número. No início, não há uma linha de base medida com uma planilha preenchida de ponta a ponta; ela será estabelecida na primeira validação.

## Como medir a evolução do produto

A métrica principal será a **integridade da importação**:

> Valores preenchidos que chegam ao campo correto no TrainingBook ÷ total de valores preenchidos que deveriam ser importados × 100.

O objetivo é chegar a 100% nos formatos de planilha oficialmente suportados. Valores inválidos precisam ser rejeitados ou mostrados com um aviso claro, mas um aviso não conta como valor importado corretamente. Assim, a integridade mede a qualidade do mapeamento e a detecção mede se o sistema encontrou os problemas. A medição começa com arquivos de validação preparados para cobrir o uso normal e situações inválidas. Não é necessário enviar dados pessoais nem coletar telemetria para calcular esses indicadores.

Indicadores complementares:

| Indicador | Como medir | Meta de aceite |
| --- | --- | --- |
| Integridade da importação | Valores preenchidos mapeados ao campo correto ÷ valores esperados | 100% nos arquivos de validação suportados |
| Detecção de problemas | Campos inválidos identificados ÷ campos inválidos preparados para o teste | 100%; nenhum erro silencioso |
| Fidelidade das métricas | Pontos e cálculos exibidos corretamente ÷ pontos e cálculos esperados | 100% nos cenários de validação |
| Segurança da substituição | Importações inválidas ou canceladas que deixam o planejamento intacto | 100%; zero alteração indevida |
| Progresso da etapa | Critérios de aceite concluídos ÷ critérios definidos para a etapa | Relatado junto ao resultado de cada etapa; não substitui os indicadores de qualidade |

As metas se aplicam a cenários controlados e ao formato de planilha documentado. Quando esse formato mudar, os arquivos de validação e seus resultados também serão atualizados.

## Estado atual do fluxo da planilha

O modelo de exemplo contém sessões por dia, categoria, exercício, prescrição e colunas semanais. O usuário pode preencher uma semana com carga, repetições, RPE ou observações.

O importador atualmente:

- aceita `.xlsx` de até 5 MB e exige que as semanas da planilha correspondam às do planejamento;
- reconhece sessões pelo dia da semana e lê categoria, exercício, prescrição e colunas `Semana N`;
- mostra uma prévia com sessões, exercícios, prescrições, contagens, compatibilidade de semanas e alertas;
- pede confirmação antes de substituir as sessões existentes;
- preserva a prescrição e o conteúdo semanal nas observações do exercício;
- extrai uma carga numérica de formatos como `80 kg x 8 reps` para alimentar o gráfico de carga;
- alerta quando um conteúdo semanal não pode ser interpretado como carga.

Hoje, séries e repetições da prescrição não são armazenadas em campos estruturados na importação. Carga, repetições e RPE executados também não têm campos semanais próprios. O gráfico mostra cargas numéricas por exercício e semana, enquanto as observações livres não viram pontos. O fluxo ainda não foi validado de ponta a ponta com uma planilha preenchida pelo usuário.

## Etapas

### Quadro de situação

| Etapa | Estado atual | Próximo resultado verificável |
| --- | --- | --- |
| 1. Formato e linha de base | A iniciar | Contrato da planilha definido e primeira linha de base registrada |
| 2. Importação confiável | Parcial | Prévia e importação comparadas com uma planilha preenchida, sem perda silenciosa |
| 3. Dados estruturados e migrações | A iniciar | Séries executadas persistidas e migração testada com dados existentes |
| 4. Métricas de treino | Parcial | Cálculos de carga, volume, aderência e RPE conferidos com dados conhecidos |
| 5. Experiência de uso | Parcial | Fluxo completo concluído em desktop e celular |
| 6. Qualidade contínua e operação | Parcial | Verificações automatizadas e processo de recuperação validados |

O estado “parcial” indica que já existem funcionalidades nessa área, mas os critérios desta etapa ainda não foram todos verificados. Percentuais de avanço serão calculados a partir dos critérios de aceite, depois que cada etapa tiver uma lista de verificação fechada.

### 1. Definir o formato de treino e medir a linha de base

**Situação atual:** há um modelo funcional de sete semanas, mas o campo semanal mistura carga, repetições, RPE e observações. A prescrição também fica como texto livre.

**O que precisa ser feito:** decidir e documentar quais dados são prescritos e quais são resultados executados. Para calcular volume e comparar séries, o formato deve permitir registrar cada série executada com carga e repetições; RPE e observações devem ser opcionais. Preparar arquivos de validação com treino normal, campos em branco, valores inválidos, carga decimal, semanas incompatíveis e variação de séries.

**Como ficará:** o usuário saberá exatamente onde preencher o treino planejado e onde anotar o que fez. O formato será uma especificação estável para a planilha, o importador e o modelo de dados.

**Como medir:** registrar a primeira linha de base dos indicadores de integridade, detecção, fidelidade e segurança usando os arquivos de validação. A linha de base ainda está pendente.

**Critérios de aceite:** cada campo tem definição, exemplo e regra de validação; os arquivos de teste representam as situações esperadas; nenhuma informação relevante fica sem destino definido.

### 2. Fechar e tornar confiável a importação

**Situação atual:** a prévia apresenta sessões e exercícios, mas não mostra todos os valores semanais por campo. O importador grava carga reconhecida e guarda os demais detalhes nas observações.

**O que precisa ser feito:** atualizar o modelo para download e suas instruções; mostrar na prévia os valores que serão importados e os avisos ligados a cada exercício e semana; validar campos obrigatórios, tipos e limites; garantir que erros e cancelamentos não substituam o planejamento; testar a planilha inteira antes de confirmar a importação. Nesta etapa, os dados ficam restritos aos campos que o modelo atual suporta; a etapa seguinte estrutura séries e resultados executados.

**Como ficará:** antes da confirmação, o usuário consegue conferir o que será criado em cada semana e corrigir erros na planilha. Ao confirmar, cada dado do formato atual chega ao campo previsto ou a importação é interrompida com uma explicação; o usuário não precisa descobrir depois que um valor ficou escondido nas observações.

**Como medir:** integridade da importação e detecção de problemas chegam a 100% nos arquivos de validação; rejeições e cancelamentos mantêm o planejamento inalterado; os pontos de carga esperados aparecem no gráfico.

**Critérios de aceite:** testar arquivos válidos e inválidos; conferir campos de origem e destino; confirmar substituição e cancelamento; importar a planilha de exemplo preenchida e comparar os resultados com a prévia.

### 3. Estruturar os registros do treino e as migrações

**Situação atual:** o sistema guarda séries e repetições no exercício criado manualmente, mas importações permitem esses campos vazios. A sessão pode ser marcada como concluída. Não há registro estruturado de cada série executada nem migrações versionadas do banco.

**O que precisa ser feito:** versionar o schema antes de ampliar o modelo; guardar a prescrição separada do resultado executado; registrar cada série com carga, repetições e, quando informado, RPE; definir como dados antigos serão mantidos nas migrações.

**Como ficará:** o histórico preservará o que foi planejado e o que realmente aconteceu, inclusive quando séries diferentes tiverem cargas ou repetições diferentes. Atualizações do banco poderão ser aplicadas e verificadas sem depender apenas da inicialização da aplicação.

**Como medir:** 100% dos dados antigos cobertos por cenários de migração permanecem acessíveis; cada série importada ou registrada corresponde ao dado de origem; nenhuma migração de validação perde registros.

**Critérios de aceite:** migração testada em banco vazio e em banco com dados existentes; histórico antigo preservado; novo registro de séries visível após reiniciar a aplicação.

### 4. Evoluir as métricas de treino

**Situação atual:** há progressão de carga numérica por exercício e progresso baseado em sessões concluídas. Repetições, séries, volume e RPE não são usados nas métricas.

**O que precisa ser feito:** calcular volume a partir das séries executadas; comparar resultado e prescrição; permitir analisar carga, repetições, volume, RPE e frequência de sessões por período e exercício.

**Como ficará:** o usuário poderá responder perguntas como “estou aumentando a carga?”, “estou fazendo o volume planejado?” e “com que frequência concluí meus treinos?”. Cada visualização explicará período, unidade e origem do cálculo.

**Como medir:** 100% de fidelidade nos cálculos preparados para os casos de validação; valores ausentes permanecem identificados como ausentes, sem serem tratados como zero; o progresso de sessões concluídas corresponde ao histórico registrado.

**Critérios de aceite:** conferir manualmente exemplos com várias séries, cargas e repetições; validar filtros de período; garantir que cada ponto do gráfico possa ser relacionado ao registro que o originou.

### 5. Melhorar a experiência de uso

**Situação atual:** existem áreas de planejamento, treinos, métricas e técnicas, além de uma interface responsiva. O modelo de planilha está no repositório; o fluxo não oferece ainda uma orientação completa para quem começa do zero.

**O que precisa ser feito:** facilitar o acesso ao modelo e às instruções; explicar os avisos com exemplos de correção; tornar claro quando a importação substituirá dados; revisar navegação, formulários e gráficos em telas pequenas; adicionar ao README capturas atuais das telas de Planejamentos, Treinos, prévia de importação e Métricas, usando dados fictícios e imagens otimizadas em `docs/screenshots/`.

**Como ficará:** uma pessoa poderá começar pela planilha, entender os campos, corrigir erros e chegar ao primeiro gráfico sem depender de instruções externas. O README também mostrará uma visão rápida das telas principais do aplicativo.

**Como medir:** todos os arquivos inválidos dos cenários de teste recebem uma explicação acionável; validar o fluxo completo em desktop e celular; registrar problemas encontrados e corrigidos antes de considerar a etapa aceita.

**Critérios de aceite:** concluir o fluxo de cadastro, planejamento, preenchimento, prévia, importação e leitura das métricas em desktop e celular; revisar as capturas para garantir legibilidade, dados fictícios e links corretos no README.

### 6. Preparar qualidade contínua e operação

**Situação atual:** o código está no repositório privado do GitHub e os testes do backend e frontend, o lint e o build do frontend passaram na retomada. Ainda não há verificação automática do projeto em cada alteração nem processo de produção definido.

**O que precisa ser feito:** automatizar testes e builds no GitHub; documentar configuração de produção, segredo de autenticação, banco, backups e recuperação; escolher a hospedagem só depois de definir a persistência dos dados.

**Como ficará:** cada alteração terá verificações reproduzíveis, e uma instalação poderá ser recuperada sem depender de um banco local ou de segredos guardados no código.

**Como medir:** verificações automáticas passam na branch principal; um exercício documentado de backup e restauração recupera os dados de teste; configurações sensíveis não ficam no repositório.

**Critérios de aceite:** pipeline verde para backend e frontend; procedimento de backup e restauração executado; configuração de produção documentada e revisada.

## Métricas de evolução dos treinos

As métricas abaixo descrevem o treino do usuário, não a qualidade do software. As que dependem de registros por série só serão calculadas depois da etapa de dados estruturados.

| Métrica | Definição | Disponibilidade |
| --- | --- | --- |
| Progressão de carga | Carga registrada para o mesmo exercício ao longo das semanas | Já existe para cargas numéricas reconhecidas |
| Aderência às sessões | Sessões concluídas ÷ sessões planejadas no período | Parcialmente disponível pela conclusão de sessões |
| Volume realizado | Soma de carga × repetições de cada série executada | Depende do registro estruturado de séries |
| Aderência à prescrição | Séries e repetições executadas comparadas às prescritas | Depende de separar prescrição e execução |
| RPE ao longo do tempo | RPE registrado por série ou exercício ao longo das semanas | Depende do campo estruturado de RPE |

Esses valores descrevem o histórico informado no TrainingBook. O aplicativo não deve inferir dados ausentes nem apresentar tendências como avaliação médica.

## Acompanhamento do plano

Uma etapa só será considerada concluída quando seus critérios de aceite forem verificados e os indicadores forem registrados. O percentual de critérios concluídos mostra avanço de implementação; integridade, detecção, fidelidade e segurança mostram a qualidade do resultado. O plano começa sem linha de base da importação preenchida, então esse primeiro resultado será anotado após a etapa 1.
