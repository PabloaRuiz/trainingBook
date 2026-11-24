# Hospedagem do TrainingBook na OCI

## Estado atual

- Aplicação publicada em [`https://trainingbook.zanas.com.br`](https://trainingbook.zanas.com.br), com HTTPS automático pelo Caddy e certificado Let's Encrypt.
- O usuário confirmou que conseguiu criar uma conta. A base foi criada para esta instalação; ainda falta validar a criação de um treino.
- A aplicação está em uma VM `VM.Standard.E2.1.Micro` (1 GB), na região `sa-saopaulo-1`, com Ubuntu 24.04 e Docker.
- A tentativa de criar uma VM Ampere A1 Always Free foi recusada pela OCI por falta de capacidade física na região. Não ficou nenhuma VM A1 criada; foi usada a E2 Micro, que está coberta pelo Always Free.
- A VM anterior `eleicoes-2026-runtime` foi encerrada a pedido do usuário. Seu boot volume de 50 GB foi preservado. A VM do TrainingBook tem outro boot volume de 50 GB; os dois somam 100 GB dos 200 GB Always Free para armazenamento em bloco.
- Foi reutilizada a VCN/subnet existente, que já tinha rota para a internet. A regra SSH da lista de segurança foi atualizada para permitir acesso somente do IP administrativo atual. As portas 80 e 443 estão abertas para o site; a porta 8080 da aplicação fica acessível apenas na rede Docker interna.
- A OCI pode reclamar instâncias Always Free consideradas ociosas quando CPU e rede ficam abaixo dos limites publicados durante sete dias consecutivos. Consulte a [política de recursos Always Free da Oracle](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm#idle-compute-instances).

## Imagem e contêineres

O registry de contêineres não foi usado. A imagem foi construída localmente para `linux/amd64`, transferida por SSH e carregada diretamente na VM.

- `trainingbook`: aplicação Quarkus em perfil `prod`, escutando na porta interna 8080.
- `trainingbook-proxy`: Caddy nas portas 80/443, fazendo proxy reverso para `trainingbook:8080` e gerenciando o certificado HTTPS.
- Os dois contêineres usam `restart unless-stopped`.
- O banco H2 fica em `/data/trainingbook`, persistido no boot volume da VM.
- A interface de métricas do Quarkus usa a porta 9000 do contêiner; publique-a somente no loopback da VM (`127.0.0.1:9000:9000`) para consulta por túnel SSH. Não abra a porta 9000 na rede pública da OCI.
- O segredo de autenticação foi gerado dentro da VM e está em `/etc/trainingbook/app.env`, com permissão restrita. Ele não está na imagem nem no repositório.
- O token de integração (`TRAININGBOOK_INTEGRATION_TOKEN`) também deve ficar somente em `/etc/trainingbook/app.env`; ele protege o download de logs diários. As métricas ficam na interface de gerenciamento interna do Quarkus, porta 9000, publicada somente no loopback da VM e acessível por túnel SSH. Consulte o [guia de observabilidade inicial](observabilidade-inicial.md).
- Os logs da aplicação ficam no volume persistente: `/data` dentro do contêiner corresponde a `/data/trainingbook` no host. Eles compartilham o boot volume de 50 GB com o banco. A rotação cria arquivos diários, mas não os apaga; a rotina de retenção em `ops/cleanup-trainingbook-logs.sh` precisa ser instalada no cron da VM para remover arquivos antigos.
- Os dados do Caddy ficam em `/data/caddy` e `/data/caddy-config`; a configuração do domínio está em `/etc/trainingbook/Caddyfile`.
- O endereço IPv4 atual é efêmero. O registro DNS A `trainingbook` na Hostinger aponta para ele. Se uma VM for recriada, será necessário conferir o IP e atualizar o DNS.

## Acesso e credenciais nesta máquina

O OCI CLI já está instalado e configurado nesta máquina. A configuração e a sessão ficam fora do projeto:

- Perfil OCI: `MODEL_AI`, região `sa-saopaulo-1`.
- Configuração: `~/.oci/config`.
- Arquivos da sessão OCI: `~/.oci/sessions/MODEL_AI/` (token e chave de sessão). Nesta máquina, os arquivos estão com permissão `600`.
- Chave privada SSH da VM: `~/.ssh/trainingbook_oci_ed25519` (permissão `600`). A chave pública correspondente foi instalada na VM.
- Binário OCI CLI: `/home/pablo/.local/bin/oci`.

Os arquivos de sessão OCI são temporários e não devem ser copiados para o Git. Para renovar a sessão, se o CLI informar que ela expirou, faça o login pelo fluxo de navegador:

```sh
oci session authenticate --profile-name MODEL_AI --region sa-saopaulo-1
```

As chamadas OCI feitas nesta implantação usaram a autenticação da sessão:

```sh
oci --profile MODEL_AI --auth security_token ...
```

Exemplo para listar as instâncias do compartimento raiz sem colocar o OCID no documento:

```sh
TENANCY_OCID="$(awk -F= '/^tenancy[[:space:]]*=/{gsub(/[[:space:]]/, "", $2); print $2; exit}' ~/.oci/config)"
oci --profile MODEL_AI --auth security_token compute instance list \
  --compartment-id "$TENANCY_OCID" --all \
  --query 'data[].{"nome":"display-name","estado":"lifecycle-state","shape":shape}'
```

Para acessar a VM por SSH:

```sh
ssh -i ~/.ssh/trainingbook_oci_ed25519 ubuntu@trainingbook.zanas.com.br
```

O SSH é aceito somente a partir do IP administrativo cadastrado na regra de segurança. Se o IP de saída desta máquina mudar, essa regra precisa ser atualizada no OCI. Não salve o token OCI, a chave SSH privada nem o segredo de autenticação nos arquivos do projeto.

## Operação básica

Na VM:

```sh
sudo docker ps
sudo docker logs --tail 100 trainingbook
sudo docker logs --tail 100 trainingbook-proxy
```

Para atualizar a aplicação, a imagem precisa continuar sendo transferida diretamente por SSH:

```sh
# No diretório do projeto, nesta máquina
docker buildx build --platform linux/amd64 --load -t trainingbook:oci-amd64 .
docker save trainingbook:oci-amd64 | gzip -1 > /tmp/trainingbook-oci-amd64.tar.gz
scp -i ~/.ssh/trainingbook_oci_ed25519 /tmp/trainingbook-oci-amd64.tar.gz \
  ubuntu@trainingbook.zanas.com.br:/tmp/
ssh -i ~/.ssh/trainingbook_oci_ed25519 ubuntu@trainingbook.zanas.com.br \
  'sudo docker load -i /tmp/trainingbook-oci-amd64.tar.gz'
```

Depois de carregar a imagem, remova e recrie somente o contêiner `trainingbook`, preservando o bind mount e o arquivo de segredo:

```sh
sudo docker stop trainingbook
sudo docker rm trainingbook
sudo docker run -d \
  --name trainingbook \
  --restart unless-stopped \
  --network trainingbook \
  --publish 127.0.0.1:9000:9000 \
  --env-file /etc/trainingbook/app.env \
  --mount type=bind,source=/data/trainingbook,target=/data \
  trainingbook:oci-amd64
```

Faça cópias de segurança consistentes do H2 com a aplicação parada. O procedimento manual existente está em [Operação e backup](operacao-e-backup.md); ainda não há agendamento nem cópia remota configurados.

## Kubernetes

Esta VM está rodando Docker diretamente; ela **não faz parte de um cluster Kubernetes**. Portanto, `kubectl` não consegue listar nem controlar seus contêineres nesta configuração. O acesso administrativo atual é por SSH e OCI CLI/Console.

Para administrar a aplicação com Kubernetes, seria necessário criar/configurar um cluster OKE e implantá-la como workload, ou configurar a VM como nó apropriado de um cluster. Isso é uma arquitetura separada e não foi feito. O OKE distingue control plane, nós de trabalho e workloads; o Basic Cluster aparece como gratuito na tabela de preços da Oracle, mas os nós de trabalho e outros recursos OCI continuam sujeitos às cotas e regras de cobrança. Referências: [conceitos do OKE](https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengclustersnodes.htm) e [preços OCI](https://www.oracle.com/cloud/price-list/).
