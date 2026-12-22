-- Área do aluno: registro, check-in, reposição no mesmo mês e comprovantes.
-- CreateEnum
CREATE TYPE "StatusComprovante" AS ENUM ('ENVIADO', 'ACEITO', 'RECUSADO');

-- AlterEnum
ALTER TYPE "Papel" ADD VALUE 'ALUNO';

-- AlterTable
ALTER TABLE "Aluno" ADD COLUMN     "usuarioId" TEXT;

-- AlterTable
ALTER TABLE "Presenca" ADD COLUMN     "checkinEm" TIMESTAMP(3),
ADD COLUMN     "reposicaoId" TEXT;

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "dataNascimento" DATE,
ADD COLUMN     "telefone" TEXT;

-- CreateTable
CREATE TABLE "Reposicao" (
    "id" TEXT NOT NULL,
    "alunoId" TEXT NOT NULL,
    "turmaId" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "hora" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Reposicao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComprovanteAluno" (
    "id" TEXT NOT NULL,
    "alunoId" TEXT NOT NULL,
    "competencia" DATE NOT NULL,
    "observacoes" TEXT,
    "arquivoNome" TEXT NOT NULL,
    "arquivoTipo" TEXT NOT NULL,
    "arquivo" BYTEA NOT NULL,
    "status" "StatusComprovante" NOT NULL DEFAULT 'ENVIADO',
    "motivoRecusa" TEXT,
    "renovacaoId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ComprovanteAluno_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Reposicao_turmaId_data_idx" ON "Reposicao"("turmaId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "Reposicao_alunoId_turmaId_data_hora_key" ON "Reposicao"("alunoId", "turmaId", "data", "hora");

-- CreateIndex
CREATE INDEX "ComprovanteAluno_status_idx" ON "ComprovanteAluno"("status");

-- CreateIndex
CREATE INDEX "ComprovanteAluno_alunoId_competencia_idx" ON "ComprovanteAluno"("alunoId", "competencia");

-- CreateIndex
CREATE INDEX "Aluno_usuarioId_idx" ON "Aluno"("usuarioId");

-- CreateIndex
CREATE UNIQUE INDEX "Presenca_reposicaoId_key" ON "Presenca"("reposicaoId");

-- AddForeignKey
ALTER TABLE "Aluno" ADD CONSTRAINT "Aluno_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Presenca" ADD CONSTRAINT "Presenca_reposicaoId_fkey" FOREIGN KEY ("reposicaoId") REFERENCES "Reposicao"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reposicao" ADD CONSTRAINT "Reposicao_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reposicao" ADD CONSTRAINT "Reposicao_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComprovanteAluno" ADD CONSTRAINT "ComprovanteAluno_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComprovanteAluno" ADD CONSTRAINT "ComprovanteAluno_renovacaoId_fkey" FOREIGN KEY ("renovacaoId") REFERENCES "Renovacao"("id") ON DELETE SET NULL ON UPDATE CASCADE;

