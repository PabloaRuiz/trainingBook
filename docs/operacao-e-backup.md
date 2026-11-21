# Operação e recuperação

## Configuração atual

O perfil de produção usa H2 em arquivo no caminho `/data/trainingbook`. O diretório precisa ser persistente e acessível pelo processo do app. `TRAININGBOOK_AUTH_SECRET` deve ser um segredo exclusivo do ambiente, configurado fora da imagem e do repositório.

O CI executa testes e builds a cada push para `main` e pull request direcionado à branch.

## Imagem Docker para OCI

O `Dockerfile` compila o frontend e o backend e os coloca na mesma imagem. As etapas de compilação usam a arquitetura da máquina de build; a imagem final pode ser gerada para a VM Arm64 Ampere A1:

```sh
docker buildx build --platform linux/arm64 --load -t trainingbook:oci-arm64 .
```

A imagem não define `TRAININGBOOK_AUTH_SECRET`. No servidor, mantenha esse valor em `/etc/trainingbook/app.env`, fora do repositório e da imagem, com permissões restritas. Monte o volume persistente da OCI em `/data/trainingbook` e execute:

```sh
docker run -d \
  --name trainingbook \
  --restart unless-stopped \
  --env-file /etc/trainingbook/app.env \
  -p 8080:8080 \
  --mount type=bind,source=/data/trainingbook,target=/data \
  trainingbook:oci-arm64
```

O arquivo de ambiente contém apenas `TRAININGBOOK_AUTH_SECRET=<valor-aleatorio>`. Não habilite o perfil `dev` no servidor; ele usa um valor de desenvolvimento conhecido. A imagem inclui o modelo XLSX e os arquivos estáticos do frontend.

## Cópia de segurança

O app deve ser parado antes de copiar o banco para obter uma cópia consistente. Preserve permissões e armazene a cópia fora de `/data`, com acesso restrito:

```sh
install -d -m 700 /backup/trainingbook
cp -a /data/trainingbook.mv.db "/backup/trainingbook/trainingbook-$(date +%F-%H%M%S).mv.db"
```

Defina e documente a frequência, retenção e destino remoto conforme o ambiente antes de hospedar com dados importantes. Esta configuração do produto não escolhe uma conta ou destino de backup.

## Restauração em ambiente de teste

1. Pare a instância de teste e preserve o banco de teste atual como cópia separada.
2. Copie a cópia selecionada para o caminho de banco configurado no ambiente de teste. Não restaure sobre o banco de produção durante um teste.
3. Inicie o app com segredo de teste e, se os dados forem de uma base sem dono, defina `TRAININGBOOK_LEGACY_PASSWORD` conforme as instruções do README.
4. Confira login, planejamentos, semanas, sessões, exercícios e séries importadas; compare contagens com a cópia de origem.
5. Registre versão da cópia, resultado e eventuais erros. Um teste automatizado já copiou um banco H2 parado para outro caminho e recuperou um registro; o mesmo procedimento ainda precisa ser exercitado no ambiente final.

## Limites atuais

- H2 em arquivo permanece a configuração de produção existente; disponibilidade e estratégia de persistência ainda dependem da hospedagem escolhida.
- A cópia manual descrita aqui não cria agendamento nem cópia remota.
- As migrações novas são numeradas em `trainingbook_schema_version` e reaplicações são ignoradas após registro da versão. DDLs idempotentes permitem retomar após falha antes do registro.
