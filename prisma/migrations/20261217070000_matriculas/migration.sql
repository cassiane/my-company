-- Matrículas com situação (ativa/pausada/cancelada), renovação mensal com comprovante e aula experimental com valor.
-- CreateEnum
CREATE TYPE "SituacaoMatricula" AS ENUM ('ATIVA', 'PAUSADA', 'CANCELADA');

-- AlterTable
ALTER TABLE "Matricula" ADD COLUMN     "situacao" "SituacaoMatricula" NOT NULL DEFAULT 'ATIVA';

-- AlterTable
ALTER TABLE "Entrada" ADD COLUMN     "renovacaoId" TEXT;

-- AlterTable
ALTER TABLE "Presenca" ADD COLUMN     "entradaId" TEXT,
ADD COLUMN     "experimental" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "valorCentavos" INTEGER;

-- CreateTable
CREATE TABLE "Renovacao" (
    "id" TEXT NOT NULL,
    "alunoId" TEXT NOT NULL,
    "competencia" DATE NOT NULL,
    "dataPagamento" DATE NOT NULL,
    "formaPagamento" "FormaPagamento" NOT NULL DEFAULT 'PIX',
    "observacoes" TEXT,
    "comprovanteNome" TEXT,
    "comprovanteTipo" TEXT,
    "comprovante" BYTEA,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Renovacao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Renovacao_competencia_idx" ON "Renovacao"("competencia");

-- CreateIndex
CREATE INDEX "Renovacao_alunoId_competencia_idx" ON "Renovacao"("alunoId", "competencia");

-- CreateIndex
CREATE INDEX "Matricula_situacao_idx" ON "Matricula"("situacao");

-- CreateIndex
CREATE UNIQUE INDEX "Presenca_entradaId_key" ON "Presenca"("entradaId");

-- AddForeignKey
ALTER TABLE "Renovacao" ADD CONSTRAINT "Renovacao_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entrada" ADD CONSTRAINT "Entrada_renovacaoId_fkey" FOREIGN KEY ("renovacaoId") REFERENCES "Renovacao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Presenca" ADD CONSTRAINT "Presenca_entradaId_fkey" FOREIGN KEY ("entradaId") REFERENCES "Entrada"("id") ON DELETE SET NULL ON UPDATE CASCADE;

