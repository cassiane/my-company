-- Entradas genéricas: título, sem aluno, data e forma de pagamento opcionais.
-- AlterTable
ALTER TABLE "Entrada" ADD COLUMN     "titulo" TEXT,
ALTER COLUMN "alunoId" DROP NOT NULL,
ALTER COLUMN "dataPagamento" DROP NOT NULL,
ALTER COLUMN "formaPagamento" DROP NOT NULL,
ALTER COLUMN "formaPagamento" DROP DEFAULT;

