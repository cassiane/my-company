-- AlterTable
ALTER TABLE "Turma" ADD COLUMN "capacidade" INTEGER;

-- CreateTable
CREATE TABLE "HorarioTurma" (
    "id" TEXT NOT NULL,
    "turmaId" TEXT NOT NULL,
    "diaSemana" INTEGER NOT NULL,
    "horaInicio" TEXT NOT NULL,
    "horaFim" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HorarioTurma_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Presenca" (
    "id" TEXT NOT NULL,
    "turmaId" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "hora" TEXT NOT NULL,
    "alunoId" TEXT NOT NULL,
    "presente" BOOLEAN,
    "avulso" BOOLEAN NOT NULL DEFAULT false,
    "registradoPorId" TEXT,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Presenca_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HorarioTurma_diaSemana_idx" ON "HorarioTurma"("diaSemana");

-- CreateIndex
CREATE INDEX "HorarioTurma_turmaId_idx" ON "HorarioTurma"("turmaId");

-- CreateIndex
CREATE INDEX "Presenca_data_idx" ON "Presenca"("data");

-- CreateIndex
CREATE UNIQUE INDEX "Presenca_turmaId_data_hora_alunoId_key" ON "Presenca"("turmaId", "data", "hora", "alunoId");

-- AddForeignKey
ALTER TABLE "HorarioTurma" ADD CONSTRAINT "HorarioTurma_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Presenca" ADD CONSTRAINT "Presenca_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Presenca" ADD CONSTRAINT "Presenca_alunoId_fkey" FOREIGN KEY ("alunoId") REFERENCES "Aluno"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Presenca" ADD CONSTRAINT "Presenca_registradoPorId_fkey" FOREIGN KEY ("registradoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
