# Modelo de dados e regra do rateio (passo 1)

## Cadastros

| Cadastro | O que guarda |
|---|---|
| **Aluno** | nome, data de nascimento, responsável, telefone, e-mail, observações, ativo, valor padrão da mensalidade |
| **Turma** | nome, categoria (o aluno repõe entre turmas da mesma categoria), descrição, dias/horário, ativa, profissional responsável (opcional) |
| **Matrícula** | liga aluno ↔ turma (um aluno pode estar em várias turmas) |
| **Profissional** | nome, função, CPF, telefone, e-mail, ativo |
| **Entrada** (mensalidade) | aluno, turma (opcional), mês de referência, data do pagamento, valor, forma de pagamento, observações |
| **Saída** (despesa geral) | descrição, categoria, data, valor, forma de pagamento, observações |
| **Usuário** | quem faz login no sistema (usado no passo 2) |

Valores em dinheiro ficam em **centavos** (R$ 150,00 = 15000) para não perder centavos em contas.

## Mensalidade

- Cada turma tem um valor só ou valores por aulas na semana (1x e 2x; de 3x em diante, o de 1x por aula), contadas pelos horários da matrícula. Turmas da mesma categoria contam juntas e dividem o valor (Kangoo 2x = R$ 220; uma aula com cada professora = R$ 110 em cada turma).
- Com 3 aulas ou mais na semana, há 10% de desconto sobre a soma das mensalidades (Kangoo 3x = 3 × R$ 145 − 10% = R$ 391,50). Uma turma só, de valor único, não tem desconto. Ele já entra no valor de cada mensalidade, antes do rateio.

## Relatório

1. Você escolhe o **período** em meses (mês inicial e final, inclusive). Ex.: dez/2026 a dez/2026.
2. O sistema soma:
   - **Entradas**: mensalidades cujo **mês de referência** está no período (mesmo que tenham sido pagas em outro mês).
   - **Saídas**: despesas com data dentro dos meses do período.
   - **Saldo** = entradas − saídas.
3. **Rateio (opcional)**: você marca os profissionais e digita o percentual de cada um na hora de gerar o relatório.
   - O rateio é calculado **somente sobre o total de entradas**, nunca sobre o saldo.
   - A soma dos percentuais pode ir até 100%. O que sobrar aparece como "não rateado".
   - Percentuais aceitam até 2 casas decimais (ex.: 33,33%).
   - Os centavos de arredondamento vão para quem teve a maior fração, então a soma sempre fecha.

### Exemplo

Período: dezembro/2026. Entradas R$ 10.000,00, saídas R$ 4.000,00.

| | Valor |
|---|---|
| Total de entradas | R$ 10.000,00 |
| Total de saídas | R$ 4.000,00 |
| Saldo | R$ 6.000,00 |

| Profissional | % | Rateio (sobre entradas) |
|---|---|---|
| Ana | 40% | R$ 4.000,00 |
| Bruno | 25% | R$ 2.500,00 |
| Não rateado | 35% | R$ 3.500,00 |
