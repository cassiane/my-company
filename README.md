# Cadastro de Alunos

App web para cadastrar alunos, modalidades, profissionais, entradas (mensalidades) e saídas (despesas gerais), com relatório por período e rateio opcional das entradas entre profissionais.

## Stack

- **Next.js + TypeScript**: telas e servidor no mesmo projeto, fácil de publicar (Vercel).
- **PostgreSQL** (Neon ou Supabase, plano gratuito) com **Prisma** para o banco.
- **Vitest** para testes da regra do rateio.

## Situação

- [x] Passo 1: modelo de dados (`prisma/schema.prisma`) e regra do rateio (`src/lib/rateio.ts`). Detalhes em [docs/modelo-de-dados.md](docs/modelo-de-dados.md).
- [x] Passo 2: telas de cadastro com login e papéis (administração, financeiro, professor)
- [ ] Passo 3: relatório com rateio e PDF
- [ ] Passo 4: publicar e testar

## Quem acessa o quê

| Papel | Acessa |
|---|---|
| Administração | Tudo, inclusive a tela **Acessos** (criar logins e definir papéis) |
| Financeiro | Alunos, modalidades, profissionais, entradas, saídas e relatório |
| Professor | Página inicial (aulas de hoje e os valores das modalidades dele), agenda (chamada das próprias aulas) e os relatórios enviados a ele |
| Aluno | Só a área do aluno (`/aluno`): próprias aulas, check-in, remarcação no mesmo mês e comprovantes. Registra-se em `/registro` e a equipe libera em Alunos > Acessos de alunos |

No primeiro uso, a tela de login oferece **Criar o primeiro acesso**, que vira a administração.

## Rodar localmente

```bash
cp .env.example .env   # e preencha DATABASE_URL e SESSION_SECRET
npm install
npx prisma migrate deploy
npm run dev            # http://localhost:3000
npm test
```

## Publicar (Vercel)

Variáveis de ambiente: `DATABASE_URL` (criada ao conectar o Neon) e `SESSION_SECRET`.
O comando de build já aplica as migrações do banco.

Só `main` (produção) e `staging` (testes) precisam ser publicados. O `vercel.json` desliga a prévia nos ramos de trabalho `claude/**`.
