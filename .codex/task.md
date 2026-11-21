
  # Evolução Mobile, Progresso e Importação de Planilha

  ## Resumo

  Evoluir o TrainingBook em três frentes:

  - tornar a interface adequada para celulares;
  - permitir marcar sessões como concluídas e exibir o progresso nos cards de planejamento;
  - importar sessões e exercícios de uma planilha XLSX padronizada.

  A importação não será um bounded context separado nesta etapa. Ela será um caso de uso do contexto de Planejamento, implementado por um serviço de aplicação e um adaptador XLSX.
  Um bounded context próprio só será justificável quando houver histórico de importações, múltiplos formatos, processamento assíncrono ou reconciliação complexa.

  Ao iniciar a implementação, salvar este plano em:

  .codex/plano-evolucao-mobile-progresso-importacao.md

  ## Alterações Principais

  ### Progresso do planejamento

  - Adicionar completed com valor padrão false em TrainingSession.
  - Permitir marcar e desmarcar uma sessão como concluída na tela de Treinos.
  - Calcular o progresso dinamicamente:
      - sessões concluídas / total de sessões planejadas;
      - planejamento sem sessões terá progresso de 0%;
      - a porcentagem não será persistida.

  - Exibir barra, porcentagem e quantidade concluída somente nos cards da tela Planejamentos.
  - Adicionar à resposta de planejamento:
      - totalSessions;
      - completedSessions;
      - progressPercentage.

  - Adicionar endpoint:
      - PUT /v1/plannings/{planningId}/weeks/{weekId}/sessions/{sessionId}/completion
      - corpo: { "completed": true | false }.

  ### Importação XLSX

  - Usar .codex/Planilha_de_exemplo.xlsx como formato canônico.
  - Adicionar botão Importar planilha na tela Treinos.
  - Fluxo:
      1. selecionar arquivo XLSX;
      2. enviar para prévia;
      3. mostrar sessões, quantidade de exercícios, semanas e alertas;
      4. confirmar substituição;
      5. substituir atomicamente todas as sessões das semanas do planejamento.

  - Exigir que a quantidade de semanas da planilha seja igual à do planejamento.
  - Reconhecer blocos de sessão pelos cabeçalhos contendo o dia da semana.
  - Replicar cada sessão e seus exercícios em todas as semanas.
  - Montar as observações do exercício com:
      - categoria;
      - prescrição;
      - conteúdo da coluna da semana correspondente, quando preenchido.

  - Permitir sets e repetitions nulos para exercícios importados; exercícios criados manualmente continuam exigindo esses valores.
  - Aumentar o limite de observações para comportar prescrições completas.
  - Sessões importadas sempre começam como não concluídas.
  - Rejeitar arquivos inválidos sem alterar o planejamento.

  Endpoints:

  - POST /v1/plannings/{planningId}/spreadsheet-import/preview
      - multipart com campo file;
      - retorna compatibilidade, semanas encontradas, sessões, exercícios e alertas.

  - POST /v1/plannings/{planningId}/spreadsheet-import
      - multipart com campo file;
      - revalida, substitui as sessões e retorna o planejamento atualizado.

  Implementação DDD:

  - manter Planning, PlanningWeek, TrainingSession e Exercise no mesmo contexto;
  - criar um serviço de aplicação para orquestrar prévia e importação;
  - criar um adaptador de infraestrutura XLSX usando Apache POI;
  - impedir que detalhes de células, linhas ou Apache POI entrem nas entidades de domínio.

  ### Responsividade Mobile

  - Substituir a navegação superior móvel por uma barra fixa inferior.
  - Manter sidebar no desktop.
  - Adicionar espaço inferior ao conteúdo para evitar sobreposição com a barra móvel.
  - Em telas pequenas, substituir a tabela de exercícios por cards empilhados.
  - Empilhar cabeçalhos, seletores, ações e formulários.
  - Tornar botões e controles adequados para toque, com altura mínima próxima de 44px.
  - Fazer modais ocuparem praticamente toda a largura disponível no celular.
  - Garantir que nenhuma tela dependa de rolagem horizontal.
  - Preservar tabela e layout atual em desktop.

  ## Testes e Aceitação

  ### Backend

  - Calcular corretamente progresso com nenhuma, algumas e todas as sessões concluídas.
  - Recalcular progresso após adicionar, excluir ou substituir sessões.
  - Marcar e desmarcar conclusão pela nova API.
  - Importar a planilha de exemplo e validar sessões, semanas, exercícios e observações.
  - Bloquear planilha com quantidade de semanas incompatível.
  - Bloquear formato inválido ou arquivo corrompido.
  - Confirmar que falhas de importação não alteram dados existentes.
  - Confirmar substituição completa e conclusão reiniciada como false.

  ### Frontend

  - Exibir corretamente barra e porcentagem nos cards de planejamento.
  - Marcar e desmarcar uma sessão como concluída.
  - Abrir importação, enviar arquivo, mostrar prévia e confirmar substituição.
  - Exibir erros de validação da planilha.
  - Validar navegação inferior e disposição mobile.
  - Executar validação manual em larguras de 360px, 390px, 768px e desktop.

  ## Assumptions

  - A primeira versão aceita somente arquivos .xlsx, com limite de 5 MB.
  - A planilha possui uma única aba de treino e segue o padrão do exemplo.
  - A importação substitui todas as sessões do planejamento após confirmação.
  - Progresso representa sessões concluídas, sem registrar data, hora ou detalhes da execução.
  - Registro detalhado de carga, RPE e repetições executadas ficará para uma evolução futura, quando poderá justificar um contexto separado de Execução de Treino.