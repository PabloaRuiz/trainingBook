# Operação e recuperação

## Configuração atual

O perfil de produção usa H2 em arquivo no caminho `/data/trainingbook`. O diretório precisa ser persistente e acessível pelo processo do app. `TRAININGBOOK_AUTH_SECRET` deve ser um segredo exclusivo do ambiente, configurado fora da imagem e do repositório.

O CI executa testes e builds a cada push para `main` e pull request direcionado à branch.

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
