# Plano - Aba de Metricas e Progressao de Carga

## Objetivo

Adicionar uma aba de metricas para permitir que o usuario acompanhe a evolucao de um planejamento ao longo das semanas.

A metrica principal sera a progressao de carga por exercicio: o sistema deve percorrer os treinos de um planejamento, agrupar os exercicios por nome e montar uma serie temporal com semana, exercicio e carga.

## Escopo Principal

### Nova aba

Criar uma rota no frontend:

- `/metricas`

Adicionar o item "Metricas" na navegacao lateral e na navegacao mobile.

### Selecao de planejamento

A tela deve permitir escolher um planejamento, seguindo o mesmo criterio usado nas telas atuais:

- carregar planejamentos disponiveis
- usar o planejamento salvo em `planningSelection`, se existir
- permitir trocar o planejamento via select

### Grafico de progressao de carga

Exibir um grafico com:

- eixo X: semanas do planejamento
- eixo Y: carga
- filtro por exercicio
- uma linha por exercicio selecionado ou uma visualizacao focada em um exercicio por vez

Recomendacao para o MVP:

- comecar com um exercicio por vez
- usar select de exercicio
- mostrar a linha de carga por semana
- exibir tabela auxiliar abaixo do grafico com semana, treino, dia, carga e observacoes

Essa abordagem reduz poluicao visual e evita que muitos exercicios deixem o grafico dificil de ler.

## Dados Necessarios

Hoje o dominio ja possui:

- planejamento
- semanas
- sessoes
- exercicios
- carga textual em `Exercise.load`

O ponto tecnico importante e que `load` e uma string. Para graficos, sera necessario extrair um valor numerico.

Exemplos:

- `100 kg` -> `100`
- `80kg` -> `80`
- `2x24 kg` -> possivel valor composto, nao trivial
- `RPE 8`, `leve`, `progressivo` -> nao deve entrar como ponto numerico

## Decisao Tecnica Recomendada

### Backend

Criar um endpoint especifico para metricas:

- `GET /v1/plannings/{planningId}/metrics/load-progression`

Resposta sugerida:

```json
{
  "planningId": "uuid",
  "exercises": [
    {
      "exerciseName": "Agachamento",
      "points": [
        {
          "weekNumber": 1,
          "sessionName": "Treino A",
          "dayOfWeek": "MONDAY",
          "rawLoad": "100 kg",
          "numericLoad": 100.0,
          "unit": "kg"
        }
      ]
    }
  ],
  "ignoredLoads": [
    {
      "exerciseName": "Supino",
      "weekNumber": 2,
      "rawLoad": "RPE 8",
      "reason": "Carga sem valor numerico"
    }
  ]
}
```

Racional:

- mantem a regra de normalizacao no backend
- evita duplicar parser de carga no frontend
- deixa a API pronta para outros clientes
- facilita testes unitarios da regra de extracao de carga

### Parser de carga

Criar uma regra simples para o MVP:

- aceitar valores no formato `numero`, `numero kg`, `numero,decimal kg`, `numero.decimal kg`
- normalizar virgula decimal para ponto
- ignorar valores compostos ou nao numericos

Nao tentar resolver todos os formatos no primeiro passo. A importacao atual permite cargas textuais, entao tentar inferir demais pode gerar grafico enganoso.

### Frontend

Criar:

- `frontend/src/pages/MetricsPage.tsx`
- tipos em `frontend/src/types.ts`
- metodos em `frontend/src/services/api.ts`
- rota em `frontend/src/App.tsx`
- item de menu em `frontend/src/components/Layout.tsx`

Sobre biblioteca de grafico:

- opcao simples: implementar um grafico SVG pequeno sem dependencia externa
- opcao mais produtiva: adicionar uma dependencia como `recharts`

Recomendacao:

- para este projeto, usar SVG proprio no MVP e evitar dependencia nova
- se a tela crescer com multiplas metricas, considerar biblioteca depois

## Outras Metricas Interessantes

### 1. Volume total por semana

Calculo aproximado:

`series * repeticoes * carga`

Valor:

- mostra carga de trabalho semanal
- ajuda a identificar saltos bruscos de volume
- complementa a progressao de carga, porque aumentar peso nao e o unico sinal de evolucao

Limitacao:

- exercicios importados podem nao ter series/repeticoes numericas
- cargas textuais podem impedir calculo preciso

Recomendacao:

- incluir como segunda metrica quando os dados forem suficientes
- no MVP, mostrar apenas quando todos os campos forem numericos

### 2. Aderencia ao planejamento

Usar sessoes concluidas:

- total de sessoes
- sessoes concluidas
- percentual por semana

Valor:

- mostra consistencia
- conecta diretamente com o progresso ja implementado
- ajuda o usuario a entender se a evolucao de carga esta ligada a execucao real

Recomendacao:

- boa candidata para o MVP, porque os dados ja existem

### 3. Frequencia por exercicio

Contar quantas vezes cada exercicio aparece no planejamento.

Valor:

- mostra quais movimentos estao sendo priorizados
- ajuda a identificar exercicios pouco treinados
- pode revelar desequilibrio entre padroes de movimento

Recomendacao:

- incluir como card ou tabela simples

### 4. Maiores cargas registradas

Mostrar o maior valor numerico encontrado por exercicio.

Valor:

- facil de entender
- util para acompanhar recordes dentro do planejamento

Risco:

- pode incentivar olhar so para carga maxima e ignorar volume, tecnica e contexto

Recomendacao:

- incluir como dado secundario, nao como metrica principal

### 5. Exercicios sem carga numerica

Listar exercicios com carga nao parseavel.

Valor:

- melhora transparencia
- ajuda o usuario a corrigir dados
- evita grafico aparentemente incompleto sem explicacao

Recomendacao:

- incluir no MVP como alerta ou secao discreta

## MVP Recomendado

Implementar primeiro:

1. Aba "Metricas"
2. Select de planejamento
3. Select de exercicio
4. Grafico de progressao de carga por semana
5. Tabela dos pontos usados no grafico
6. Card de aderencia do planejamento
7. Lista de cargas ignoradas por nao serem numericas

Deixar para depois:

1. Volume total por semana
2. Comparacao entre exercicios
3. Filtro por grupo muscular ou categoria
4. Recordes e tendencias
5. Exportacao de metricas

## Testes

### Backend

Adicionar testes para:

- parser de carga numerica
- carga com `kg`
- carga com virgula decimal
- carga invalida ignorada
- agrupamento por nome de exercicio
- ordenacao por semana
- planejamento sem exercicios

### Frontend

Adicionar testes para:

- renderizar aba de metricas
- carregar planejamentos
- selecionar exercicio
- exibir pontos do grafico
- exibir cargas ignoradas
- lidar com planejamento sem dados numericos

## Observacao de Produto

Progressao de carga e uma metrica muito boa para comecar, mas sozinha pode gerar uma leitura incompleta.

Para treino, as metricas mais uteis em conjunto sao:

- carga por exercicio
- aderencia
- volume semanal
- frequencia por exercicio

A recomendacao pratica e implementar carga + aderencia no primeiro passo. Isso entrega valor rapido e cria uma base tecnica boa para evoluir para volume e tendencias depois.
