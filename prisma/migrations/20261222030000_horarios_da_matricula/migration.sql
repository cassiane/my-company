-- Horários que o aluno frequenta em cada modalidade (vazio = todos).
-- CreateTable
CREATE TABLE "MatriculaHorario" (
    "alunoId" TEXT NOT NULL,
    "turmaId" TEXT NOT NULL,
    "horarioId" TEXT NOT NULL,

    CONSTRAINT "MatriculaHorario_pkey" PRIMARY KEY ("alunoId","turmaId","horarioId")
);

-- CreateIndex
CREATE INDEX "MatriculaHorario_horarioId_idx" ON "MatriculaHorario"("horarioId");

-- AddForeignKey
ALTER TABLE "MatriculaHorario" ADD CONSTRAINT "MatriculaHorario_alunoId_turmaId_fkey" FOREIGN KEY ("alunoId", "turmaId") REFERENCES "Matricula"("alunoId", "turmaId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatriculaHorario" ADD CONSTRAINT "MatriculaHorario_horarioId_fkey" FOREIGN KEY ("horarioId") REFERENCES "HorarioTurma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

