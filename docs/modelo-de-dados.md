# Modelo de dados e regra do rateio (passo 1)

## Cadastros

| Cadastro | O que guarda |
|---|---|
| **Aluno** | nome, data de nascimento, responsável, telefone, e-mail, observações, ativo, valor padrão da mensalidade |
| **Turma** | nome, descrição, dias/horário, ativa, profissional responsável (opcional) |
| **Matrícula** | liga aluno ↔ turma (um aluno pode estar em várias turmas) |
| **Profissional** | nome, função, CPF, telefone, e-mail, ativo, percentual padrão de rateio (sugestão) |
| **Entrada** (mensalidade) | aluno, turma (opcional), mês de referência, data do pagamento, valor, forma de pagamento, observações |
| **Saída** (despesa geral) | descrição, categoria, data, valor, forma de pagamento, observações |
| **Usuário** | quem faz login no sistema (usado no passo 2) |

Valores em dinheiro ficam em **centavos** (R$ 150,00 = 15000) para não perder centavos em contas.

## Relatório

1. Você escolhe o **período** (data inicial e final, inclusive).
2. O sistema soma:
   - **Entradas**: mensalidades com data de pagamento no período.
   - **Saídas**: despesas com data no período.
   - **Saldo** = entradas − saídas.
3. **Rateio (opcional)**: você marca os profissionais e informa o percentual de cada um.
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

## Pontos para confirmar

- O período do relatório usa a **data do pagamento** da mensalidade (não o mês de referência).
- Profissionais podem ter um **percentual padrão** que já vem preenchido no relatório e pode ser alterado.
