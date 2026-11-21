# Retomada do TrainingBook

## Objetivo do produto

O fluxo principal e o usuario preencher uma planilha de treino padronizada, importar o XLSX e consultar o planejamento por semana, as sessoes, a execucao e as metricas de carga.

## Estado confirmado

- Planejamentos, semanas, fases, sessoes, exercicios, cadastro/login e isolamento por usuario estao implementados.
- A importacao faz previa, confere a quantidade de semanas, substitui as sessoes e preserva os detalhes semanais nas observacoes.
- A metrica implementada e progressao de carga quando o campo `Exercise.load` contem um valor numerico simples.
- O modelo tem colunas de semana para carga, repeticoes, RPE ou observacoes. Valores semanais comecando por uma carga numerica (por exemplo `80 kg x 8 reps`) passam a alimentar a metrica; texto livre continua preservado nas observacoes.
- O banco ainda usa atualizacao automatica do Hibernate e uma migracao manual na inicializacao. Nao ha migracoes versionadas.
- A migracao local deixou de criar automaticamente uma conta legada com senha conhecida; bases com planejamentos antigos sem dono exigem `TRAININGBOOK_LEGACY_PASSWORD`.

## Prioridades para a retomada

1. Validar importacao de uma planilha preenchida e conferir a progressao gerada no grafico.
2. Versionar o schema com Flyway ou Liquibase antes de adicionar tabelas/campos ou hospedar dados persistentes.
3. Revisar contas legadas ja existentes em bancos antigos e definir um processo seguro de recuperacao/migracao.
4. Evoluir as metricas para series, repeticoes, volume, aderencia e historico de execucao estruturados.
5. Automatizar verificacoes no GitHub e preparar a operacao de producao com banco, segredo, backups e recuperacao.

## Limites atuais das metricas

A metrica atual aceita apenas carga numerica simples, opcionalmente em kg. Series, repeticoes, RPE e observacoes importados nao sao normalizados em campos estruturados; ficam na prescricao/observacao. Volume de treino, aderencia a prescricoes e historico detalhado de execucao ainda nao estao implementados.

## Verificacao desta retomada

- Frontend atualizado para React 19, React Router 8, Vite 8 e Vitest 5; runtime definido como Node 24.22.3+.
- Quarkus atualizado para 3.40.1.2, Apache POI para 6.0.0 e Maven Wrapper para 3.10.1.
- Frontend: 17 testes passaram; lint e build passaram com Node 24.22.3.
- `npm ci` concluiu sem vulnerabilidades reportadas.
- Backend: `./mvnw -Dskip.frontend=true test` — 21 testes passaram com Quarkus 3.40.1.2.
- O repositorio privado `PabloaRuiz/trainingBook` foi criado e a branch `main` esta publicada; `.gitignore` exclui banco local, PDFs e planilha pessoal.
- A configuracao MCP do Quarkus foi habilitada em `~/.codex/config.toml`; as ferramentas nao foram carregadas nesta sessao e devem aparecer apos reinicio/recarregamento do ambiente.
