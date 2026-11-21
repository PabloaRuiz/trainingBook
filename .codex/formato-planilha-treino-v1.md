# Formato de planilha de treino — proposta v1

## Objetivo e estado

Este contrato separa **prescrição** (o que foi planejado) de **execução** (o que aconteceu). É a referência para a evolução do modelo e do importador nas etapas 2 e 3. O XLSX atual continua sendo o formato legado até que a importação estruturada esteja implementada; esta especificação não afirma que o aplicativo já suporta as colunas novas.

## Estrutura proposta

Uma tabela simples com **uma linha por série prescrita em cada semana**. Identificação da sessão e do exercício repete-se em cada linha para facilitar filtros e importação. A tabela é normalizada e evita criar colunas para cada combinação de semana e série.

| Campo | Tipo/unidade | Obrigatório | Regra e exemplo |
| --- | --- | --- | --- |
| Dia | Texto enumerado | Sim | Segunda-feira a domingo. |
| Sessão | Texto | Sim | Nome estável dentro do dia, por exemplo `A — empurrar`. |
| Categoria | Texto | Não | Grupo muscular ou categoria livre. |
| Exercício | Texto | Sim | Nome legível; deve ser preenchido. |
| Séries prescritas | Inteiro | Sim | Maior que zero; `3`. |
| Repetições prescritas | Texto | Sim | Número ou faixa; `8` ou `8–10`. Não interpretar faixa como número único. |
| Carga prescrita | Número decimal em kg | Não | Vazio quando não prescrita; `72,5`. Não incluir `kg` na célula. |
| Notas da prescrição | Texto | Não | Pausa, tempo, variação ou instrução. Não misturar com execução. |
| Semana | Inteiro | Sim | Uma linha por semana, sequência de 1 até a duração do planejamento. |
| Série | Inteiro | Sim | Ordem da série dentro do exercício e semana; inicia em 1. Linhas sem execução também identificam a série prescrita. |
| Carga executada | Número decimal em kg | Não | `0` inválido; `70`. Vazio significa não informado, nunca zero. |
| Repetições executadas | Inteiro | Não | Inteiro maior que zero; `8`. Vazio significa não informado. |
| RPE | Número decimal, escala 1–10 | Não | Entre 1 e 10; `8` ou `8,5`. Opcional por série. |
| Observações da execução | Texto | Não | Dor, interrupção, equipamento ou contexto. Não substitui valores estruturados. |

### Organização das semanas

Cada combinação sessão/exercício/semana/série tem uma linha. Campos de prescrição repetem-se em suas linhas para que a tabela possa ser filtrada e ordenada. Para representar uma série prescrita sem execução, preencha Semana e Série e deixe carga, repetições e RPE vazios. Séries adicionais executadas podem ser informadas com número de série acima da quantidade prescrita.

Exemplo prescrito: `Agachamento | 3 séries | 8–10 reps | 70 kg`. Para semana 1, três linhas: `1 | 70 | 10 | 7`; `2 | 70 | 9 | 8`; `3 | 67,5 | 8 | 9`.

## Regras de validação

- Células numéricas são números Excel, não strings formatadas. A exibição pode usar vírgula decimal conforme a localidade; `kg` pertence ao cabeçalho.
- Campo opcional vazio não equivale a zero. Não estimar nem completar resultados ausentes.
- Prescrição: séries > 0; repetições positivas ou faixa positiva (`8–10`); carga prescrita, quando presente, > 0.
- Execução: quando carga ou repetições de uma série forem informadas, ambas devem estar presentes e ser > 0. RPE, se informado, deve estar entre 1 e 10.
- Variação do número de séries executadas é válida: séries adicionais podem ser registradas; séries prescritas sem execução ficam vazias. A comparação com prescrição será feita por série e sem apagar nenhuma das duas.
- Dia, sessão e exercício são necessários para localizar o dado. Semanas devem ser sequenciais e compatíveis com o planejamento importado.
- Observações são texto livre preservado; nunca geram pontos de carga ou volume.
- Erro estrutural ou dado numérico inválido deve ser apontado com linha, semana, exercício e campo. Nenhum valor inválido pode ser descartado silenciosamente.

## Destino dos dados e métricas

Prescrição e execução serão armazenadas separadamente. Cada execução de série terá carga, repetições e RPE opcionais; volume por série será `carga executada × repetições executadas` somente quando ambos existirem. A soma semanal será identificada como parcial se alguma série executada não tiver carga ou repetições. RPE ausente permanece ausente. Etapa 3 definirá a migração de dados legados sem reinterpretar observações como execução estruturada.

O gráfico de progressão recebe a média das cargas executadas informadas no exercício naquela semana; séries sem carga não entram na média. A métrica de volume usa cada par carga/repetições e não depende dessa média. O indicador `volumeMayBePartial` é verdadeiro quando o número de séries com carga e repetições registradas fica abaixo do total prescrito; o volume continua sendo a soma dos registros disponíveis, e ausências nunca são tratadas como zero.

## Casos de validação da etapa 1

Conjunto mínimo para a etapa 2, todos sintéticos, sem dados pessoais:

1. Treino normal: várias sessões, exercícios, semanas e séries; decimal e RPE por série.
2. Campos em branco: semana sem execução, RPE opcional e exercício com série planejada não realizada.
3. Valores inválidos: carga zero/negativa/textual, repetição decimal/zero e RPE fora de 1–10; precisa haver alerta/rejeição identificável.
4. Carga decimal: por exemplo `72,5 kg` exibido e importado como número `72.5`.
5. Semanas incompatíveis: cabeçalho ausente, duplicado, fora de sequência ou contagem diferente do planejamento.
6. Variação de séries: execução com menos e com mais séries do que a prescrição, preservando todas as séries informadas.

## Limites de compatibilidade

O modelo atual tem `Categoria`, `Exercício`, `Prescrição` e colunas `Semana N`. Ele aceita uma célula semanal em texto; carga numérica pode alimentar o gráfico, enquanto outros detalhes são guardados em observações. Esse legado não distingue execução por série. Durante a etapa 2, deve haver uma versão explícita do modelo e uma estratégia de rejeição/compatibilidade; até lá, não preencher o formato proposto como se já fosse importável.
