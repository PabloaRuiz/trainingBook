# TrainingBook Frontend

Frontend React + TypeScript + Vite para gerenciar planejamentos, semanas, sessões e exercícios.

## Executar

```bash
npm install
npm run dev
```

O servidor Vite encaminha requisições `/v1` para `http://localhost:8080`.

## Verificar

```bash
npm test
npm run lint
npm run build
```

Para gerar os arquivos estáticos consumidos pelo Quarkus:

```bash
npm run build:quarkus
```

Esse comando publica o bundle em `../src/main/resources/META-INF/resources`.

## API

A API base é `/v1/plannings`. Recursos de treino usam caminhos aninhados:

```text
/v1/plannings/{planningId}/weeks/{weekId}
/v1/plannings/{planningId}/weeks/{weekId}/sessions/{sessionId}
/v1/plannings/{planningId}/weeks/{weekId}/sessions/{sessionId}/exercises/{exerciseId}
```
