-- Foto de apresentação da modalidade, mostrada na tela inicial do aluno.
-- CreateTable
CREATE TABLE "FotoTurma" (
    "turmaId" TEXT NOT NULL,
    "arquivo" BYTEA NOT NULL,
    "tipo" TEXT NOT NULL,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FotoTurma_pkey" PRIMARY KEY ("turmaId")
);

-- AddForeignKey
ALTER TABLE "FotoTurma" ADD CONSTRAINT "FotoTurma_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma"("id") ON DELETE CASCADE ON UPDATE CASCADE;
