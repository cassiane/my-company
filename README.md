# Cadastro de Alunos

App web para cadastrar alunos, turmas, profissionais, entradas (mensalidades) e saídas (despesas gerais), com relatório por período e rateio opcional das entradas entre profissionais.

## Stack

- **Next.js + TypeScript**: telas e servidor no mesmo projeto, fácil de publicar (Vercel).
- **PostgreSQL** (Neon ou Supabase, plano gratuito) com **Prisma** para o banco.
- **Vitest** para testes da regra do rateio.

## Situação

- [x] Passo 1: modelo de dados (`prisma/schema.prisma`) e regra do rateio (`src/lib/rateio.ts`). Detalhes em [docs/modelo-de-dados.md](docs/modelo-de-dados.md).
- [ ] Passo 2: telas de cadastro com login
- [ ] Passo 3: relatório com rateio e PDF
- [ ] Passo 4: publicar e testar

## Rodar os testes

```bash
npm install
npm test
```
