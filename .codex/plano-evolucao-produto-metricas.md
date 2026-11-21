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

O modelo atual contém uma tabela com uma linha por série prescrita em cada semana. O contrato está em [formato-planilha-treino-v1.md](formato-planilha-treino-v1.md). O importador também mantém compatibilidade com o XLSX legado.

O importador atualmente:

- aceita `.xlsx` de até 5 MB e exige que as semanas da planilha correspondam às do planejamento;
- reconhece o formato estruturado e o legado;
- valida campos numéricos, RPE, semanas, duplicidade de série e prescrição repetida entre linhas;
- mostra uma prévia com exercícios, valores semanais e séries antes da confirmação;
- pede confirmação antes de substituir as sessões existentes;
- persiste categorias e prescrição separadas dos resultados estruturados por série no novo formato;
- extrai uma carga numérica de formatos como `80 kg x 8 reps` para alimentar o gráfico de carga;
- alerta quando um conteúdo semanal não pode ser interpretado como carga.

No formato legado, séries e repetições da prescrição e a execução continuam em texto/observações. No formato v1, a prescrição é separada e cada série importada tem carga, repetições e RPE opcionais em campos próprios. O gráfico legado ainda usa a primeira carga numérica do exercício; as métricas semanais de volume e RPE leem as séries estruturadas. Ainda falta um fluxo validado por usuário em desktop e celular.

## Etapas

### Quadro de situação

| Etapa | Estado atual | Próximo resultado verificável |
| --- | --- | --- |
| 1. Formato e linha de base | Concluída | Contrato, modelo editável e cenários sintéticos versionados |
| 2. Importação confiável | Concluída | Formatos novo e legado, prévia, validações, rejeição segura e leitura após importação cobertos por testes |
| 3. Dados estruturados e migrações | Concluída | Migração de banco legado idempotente e séries verificadas após reabertura do banco |
| 4. Métricas de treino | Concluída | Carga, repetições, volume e RPE filtrados por exercício e intervalo; tabelas de métricas acessíveis em telas estreitas |
| 5. Experiência de uso | Concluída | Marca, modelo acessível, aviso de substituição e seis capturas incluídos; prévia conferida em desktop e celular, com sobreposição do menu corrigida |
| 6. Qualidade contínua e operação | Parcial | Workflow de CI e smoke test local de backup/restauração implementados; execução no GitHub e ensaio no ambiente final pendentes |

O estado “parcial” indica que já existem funcionalidades nessa área, mas os critérios desta etapa ainda não foram todos verificados. Percentuais de avanço serão calculados a partir dos critérios de aceite, depois que cada etapa tiver uma lista de verificação fechada.

### 1. Definir o formato de treino e medir a linha de base

**Situação atual:** o contrato e o modelo XLSX foram definidos para séries por semana, com prescrição e execução separadas.

**O que precisa ser feito:** revisar o contrato apenas se o fluxo de treino exigir novos campos ou unidades e atualizar os casos da suíte junto com qualquer alteração.

**Como ficará:** o usuário saberá exatamente onde preencher o treino planejado e onde anotar o que fez. O formato será uma especificação estável para a planilha, o importador e o modelo de dados.

**Como medir:** separar a referência do importador legado do resultado do novo formato, medido pela suíte com planilhas XLSX sintéticas.

**Critérios de aceite:** cada campo tem definição, exemplo e regra de validação; o modelo editável e os XLSX sintéticos cobrem cenários normais e inválidos; os resultados têm destino definido e a linha de base está registrada.

#### Linha de base inicial — 21/11/2026

Escopo: leitura estática do modelo `Planilha_de_exemplo.xlsx`, do parser/importador e dos testes existentes. Ainda não houve validação ponta a ponta com um XLSX preenchido; estes números são a referência funcional inicial, não um resultado de importação em runtime.

Para tornar a integridade reproduzível, a amostra sintética contém sete valores semânticos: nome do exercício, categoria, séries prescritas, repetições prescritas, carga executada, repetições executadas e RPE. Considera-se correto somente o valor que chega ao campo de destino definido pelo contrato, não apenas o que sobrevive concatenado em observações.

| Indicador | Linha de base | Evidência/limite |
| --- | --- | --- |
| Integridade de destino estruturado | 2/7 = 28,6% | Nome chega ao campo exercício e carga reconhecível chega ao campo de carga; categoria/prescrição/execução textual ficam em observações, séries e RPE não têm campo importado. Amostra de referência sintética, inferida do comportamento implementado. |
| Detecção de inválidos preparada | Não medida (0 arquivos executados) | A cobertura de valores inválidos não está nos testes existentes. O parser exige exercício e prescrição não vazios; não valida os componentes numéricos de cada série. |
| Fidelidade de métricas | Parcial, sem taxa ponta a ponta | Há extração da carga em formatos `80 kg x 8 reps`, `72,5 kg` e `60 x 10 reps`; texto livre não gera ponto. Não existem testes cobrindo séries/repetições/RPE ou volume. |
| Segurança da substituição | Não medida | Importação compatível substitui sessões; não há cenário de arquivo inválido/cancelamento que compare o estado persistido antes e depois. |
| Progresso da etapa 1 | Concluída | Modelo XLSX e cenários sintéticos cobrem treino normal, campos em branco, valores inválidos, decimal, lacuna semanal e variação/duplicidade de séries. |

#### Resultado de validação do contrato v1 — 21/11/2026

A suíte backend terminou com 32 testes passando. O parser foi conferido com a planilha oficial e arquivos XLSX sintéticos; a integração também comparou prévia e importação e registrou séries por exercício/semana.

| Indicador | Resultado observado | Escopo |
| --- | --- | --- |
| Integridade do mapeamento | 26/26 valores esperados conferidos no cenário normal | Dia/sessão/exercício, categoria, prescrição, carga por série, repetições, RPE, semana, série e observação. XLSX legado também continua reconhecido. |
| Detecção de inválidos | 4/4 cenários preparados rejeitados com erro | Carga sem repetições correspondentes, RPE acima de 10, carga com precisão excedente e RPE com precisão excedente. |
| Fidelidade das métricas | 14/14 resultados conferidos | Volume 950 kg e RPE médio 8,5; ausências permanecem nulas; volume da API confere 1.660 kg e é marcado parcial; média de carga semanal confere 69,167 kg. |
| Segurança da substituição | 2/2 rejeições deixam a estrutura existente intacta | Arquivo XLSX corrompido e planejamento com contagem de semanas incompatível. Cancelar a prévia não envia uma importação. |
| Migração de dados | 1/1 cenário legado migra e reexecuta sem duplicar usuários/versões | Registros de planejamento e exercício continuam presentes; migração de schema vazio é exercitada pelo perfil Quarkus de teste. |

Estes percentuais descrevem apenas os cenários preparados, não todos os XLSX que possam ser produzidos por terceiros. A integridade estrutural melhorou da referência legada de 2/7 (28,6%) para 26/26 no cenário v1 conferido.

### 2. Fechar e tornar confiável a importação

**Situação atual:** a prévia inclui valores semanais por série no formato v1. A compatibilidade com o XLSX anterior permanece. Valores inválidos do novo formato interrompem a prévia com indicação de linha/campo antes da substituição. A suíte cobre treino normal, campos vazios, decimal, precisão/RPE inválidos, duplicidade, lacunas semanais e substituição recusada.

**O que precisa ser feito:** atualizar os casos de regressão junto com novas versões do formato; o fluxo base já foi comparado em prévia, confirmação e consulta posterior.

**Como ficará:** antes da confirmação, o usuário consegue conferir o que será criado em cada semana e corrigir erros na planilha. Ao confirmar, os dados chegam a seus campos estruturados ou a importação é interrompida com uma explicação.

**Como medir:** integridade da importação e detecção de problemas chegam a 100% nos arquivos de validação; rejeições e cancelamentos mantêm o planejamento inalterado; valores de séries, volume e carga conferem com os dados de origem.

**Critérios de aceite:** testar formatos válido e inválido; conferir origem e destino; confirmar substituição e cancelamento; comparar importação persistida com a prévia.

### 3. Estruturar os registros do treino e as migrações

**Situação atual:** as séries executadas têm entidade própria, e `trainingbook_schema_version` registra migrações 1 e 2. O teste cobre a atualização repetida de um schema legado com dados de planejamento e exercício.

**Validação concluída:** o teste de migração aplica o schema atualizado a uma base legada com dados e confirma que reexecutar não duplica versões nem usuários. O perfil Quarkus de testes cobre a criação do schema vazio. Um teste com H2 em arquivo fecha e reabre a conexão e valida prescrição, observações e séries executadas com seus valores.

**Como ficará:** o histórico preservará o que foi planejado e o que realmente aconteceu, inclusive quando séries diferentes tiverem cargas ou repetições diferentes. Migrações aplicadas ficam registradas por versão.

**Como medir:** 100% dos dados antigos cobertos por cenários de migração permanecem acessíveis; cada série importada ou registrada corresponde ao dado de origem; nenhuma migração de validação perde registros.

**Critérios de aceite:** atendidos para schema vazio e uma base legada representativa; histórico antigo preservado; duas séries estruturadas lidas depois de fechar e reabrir o banco. As versões 1 e 2 ficam registradas em `trainingbook_schema_version`.

### 4. Evoluir as métricas de treino

**Situação atual:** há progressão de carga numérica por exercício, aderência de sessão, volume semanal e RPE médio para séries estruturadas.

**Progresso:** API calcula repetições prescritas e executadas e percentual de aderência por semana e exercício (executadas ÷ prescritas; valores ausentes não viram zero). A tela mostra essa tendência, permite escolher exercício e intervalo de semanas e aplica o intervalo ao gráfico de carga e às tabelas semanais.

**Validação concluída:** API agrega repetições, aderência, séries, volume e RPE por exercício e semana. A tela aplica exercício e intervalo às séries, e os controles podem ser usados em tela estreita; as tabelas mantêm rolagem horizontal para preservar a leitura sem remover dados.

**Como ficará:** o usuário poderá responder perguntas como “estou aumentando a carga?”, “estou fazendo o volume planejado?” e “com que frequência concluí meus treinos?”. Cada visualização explicará período, unidade e origem do cálculo.

**Como medir:** 100% de fidelidade nos cálculos preparados para os casos de validação; valores ausentes permanecem identificados como ausentes, sem serem tratados como zero; o progresso de sessões concluídas corresponde ao histórico registrado.

**Critérios de aceite:** cálculo/agregação cobertos por testes backend; filtro por exercício e período validado no frontend; 33 testes backend e 17 testes frontend passaram, junto com lint e build. A avaliação estética completa fica na etapa 5.

### 5. Melhorar a experiência de uso

**Concluído nesta etapa:** marca vetorial e favicon novos, tema visual aplicado, acesso ao modelo pela tela Treinos, aviso explícito antes da substituição, instruções de correção para avisos comuns da planilha e capturas das seis telas principais. A prévia foi conferida em 1440 px e 390 px; o menu inferior que cobria o modal e as ações foi corrigido, assim como a pluralização das contagens.

**Validação concluída:** o layout da prévia não ultrapassa a largura de 390 px, o modal fica acima da navegação inferior e pode ser rolado até as ações. A captura desktop da prévia compatível está em `docs/screenshots/previa-importacao.png` e aparece no README junto às cinco imagens fornecidas.

**Como ficará:** uma pessoa poderá começar pela planilha, entender os campos, corrigir erros e chegar ao primeiro gráfico sem depender de instruções externas. O README também mostrará uma visão rápida das telas principais do aplicativo.

**Como medir:** todos os arquivos inválidos dos cenários de teste recebem uma explicação acionável; validar o fluxo completo em desktop e celular; registrar problemas encontrados e corrigidos antes de considerar a etapa aceita.

**Critérios de aceite:** fluxo de cadastro, planejamento, preenchimento, prévia, importação e leitura das métricas cobertos funcionalmente pelas validações das etapas 2–4; revisão visual responsiva da prévia concluída; captura da prévia incluída no README com dados fictícios.

### 6. Preparar qualidade contínua e operação

**Situação atual:** o código está no repositório privado do GitHub e os testes do backend e frontend, o lint e o build do frontend passaram na retomada. Ainda não há verificação automática do projeto em cada alteração nem processo de produção definido.

**O que precisa ser feito:** confirmar o workflow rodando na branch principal; executar o procedimento de recuperação no ambiente final e definir frequência/retenção/destino das cópias de segurança com a hospedagem escolhida.

**Como ficará:** cada alteração terá verificações reproduzíveis, e uma instalação poderá ser recuperada sem depender de um banco local ou de segredos guardados no código.

**Como medir:** verificações automáticas passam na branch principal; um exercício documentado de backup e restauração recupera os dados de teste; configurações sensíveis não ficam no repositório.

**Critérios de aceite:** pipeline verde para backend e frontend; procedimento de backup e restauração executado; configuração de produção documentada e revisada.

## Métricas de evolução dos treinos

As métricas abaixo descrevem o treino do usuário, não a qualidade do software. Volume e RPE usam registros estruturados por série; a aderência de repetições compara a soma executada à meta estruturada.

| Métrica | Definição | Disponibilidade |
| --- | --- | --- |
| Progressão de carga | Média das cargas executadas registradas para o mesmo exercício na semana | Já existe para cargas numéricas reconhecidas |
| Aderência às sessões | Sessões concluídas ÷ sessões planejadas no período | Parcialmente disponível pela conclusão de sessões |
| Volume realizado | Soma de carga × repetições das séries com os dois valores registrados | Disponível; volume ausente permanece nulo e séries registradas abaixo da prescrição são sinalizadas como parciais |
| Aderência à prescrição | Repetições executadas ÷ (séries prescritas × repetições prescritas), por semana/exercício | Disponível para prescrição estruturada e repetições registradas; percentual pode passar de 100% |
| RPE ao longo do tempo | Média de RPE por série informado no período | RPE médio semanal disponível; filtro de semanas na tela; filtro de exercício pendente |

Esses valores descrevem o histórico informado no TrainingBook. O aplicativo não deve inferir dados ausentes nem apresentar tendências como avaliação médica.

## Acompanhamento do plano

Uma etapa só será considerada concluída quando seus critérios de aceite forem verificados e os indicadores forem registrados. O percentual de critérios concluídos mostra avanço de implementação; integridade, detecção, fidelidade e segurança mostram a qualidade do resultado. A linha de base inicial e os resultados dos cenários v1 estão registrados na etapa 1.
