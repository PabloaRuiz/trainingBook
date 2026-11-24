# Observabilidade inicial

Esta primeira etapa é passiva: Micrometer expõe métricas Prometheus e o Quarkus grava logs diários no volume persistente `/data`. Não há alertas, ações automáticas, Prometheus armazenando séries históricas ou Grafana nesta fase.

## Métricas

O endpoint `/q/metrics` publica métricas de runtime e HTTP em formato Prometheus pela interface de gerenciamento do Quarkus, na porta interna 9000. Essa interface fica separada da porta da aplicação e não deve ser publicada para a rede pública nem encaminhada pelo Caddy. Para a consulta manual, publique a porta somente no loopback da VM e acesse-a por túnel SSH. O registry mantém os valores em memória desde a inicialização; para análise entre dias, é preciso salvar snapshots fora da aplicação.

As métricas são mantidas fora do endereço público do site pela separação de rede. Não exponha a porta 9000 à internet. O token de integração descrito abaixo protege o endpoint de download dos logs.

Para coletar um snapshot manualmente, publique a porta 9000 somente no loopback da VM com `--publish 127.0.0.1:9000:9000` e abra um túnel SSH:

```sh
ssh -N -L 9000:127.0.0.1:9000 \
  -i ~/.ssh/trainingbook_oci_ed25519 \
  ubuntu@trainingbook.zanas.com.br
```

Em outro terminal, salve a saída Prometheus do dia:

```sh
curl --fail http://127.0.0.1:9000/q/metrics \
  --output "trainingbook-metrics-$(date +%F).prom"
```

Os contadores são cumulativos desde a inicialização da aplicação; comparar snapshots permite calcular diferenças entre coletas, mas uma reinicialização zera esses contadores. Ainda não há armazenamento histórico automático.

## Logs diários

O Quarkus grava logs em `TRAININGBOOK_LOG_DIR/trainingbook.log`, com `/data` como diretório padrão. A rotação diária usa o sufixo `yyyy-MM-dd`; os arquivos anteriores ficam como `trainingbook.log.yyyy-MM-dd`. Na OCI, o bind mount em `/data` aponta para `/data/trainingbook` no host, no mesmo volume persistente do H2. Portanto, os logs consomem o armazenamento em bloco da VM. A rotação por data, sozinha, não apaga arquivos antigos.

O endpoint `GET /v1/integration/logs/{date}` baixa o log de uma data no formato ISO, por exemplo `2026-11-23`. Envie o token no header `Authorization: Bearer <token>`. A data de hoje aponta para o arquivo ativo; uma data anterior aponta para o arquivo rotacionado. Datas sem arquivo retornam `404`.

Exemplo:

```sh
curl --fail --header "Authorization: Bearer $TRAININGBOOK_INTEGRATION_TOKEN" \
  --output trainingbook-2026-11-23.log \
  https://trainingbook.zanas.com.br/v1/integration/logs/2026-11-23
```

O token deve ser aleatório, guardado fora do repositório e enviado apenas por HTTPS. Os logs não devem conter senhas, tokens de usuário ou conteúdo pessoal. A rotina [cleanup-trainingbook-logs.sh](../ops/cleanup-trainingbook-logs.sh) remove arquivos rotacionados anteriores à data de ontem e mantém a janela de ontem disponível durante o dia para o download manual. Ela deixa o arquivo ativo intacto. A rotina ainda precisa ser instalada no cron da VM; downloads locais também devem ter sua própria política de retenção.

## Configuração na OCI

Adicione `TRAININGBOOK_INTEGRATION_TOKEN` ao arquivo `/etc/trainingbook/app.env` na VM, com permissão restrita, e recrie o contêiner para aplicar a configuração. O volume persistente `/data` já é montado pela configuração atual da aplicação, portanto os arquivos de log acompanham o volume. Não publique a porta 8080 nem configure o proxy para servir os arquivos diretamente; o download deve passar pelo endpoint autenticado.

Após copiar o script para `/usr/local/sbin/trainingbook-log-retention` na VM e torná-lo executável, instale a rotina diária no cron do host. O horário 03:05 UTC corresponde a 00:05 em São Paulo:

```cron
CRON_TZ=UTC
5 3 * * * root /usr/local/sbin/trainingbook-log-retention
```

O diretório padrão usado pelo script é `/data/trainingbook`, que corresponde ao caminho de host montado em `/data` dentro do contêiner. A limpeza mantém o log rotacionado de ontem até o fim do dia seguinte para dar tempo ao download manual; arquivos mais antigos são removidos.

Para gerar um token forte na máquina administrativa:

```sh
openssl rand -hex 32
```
