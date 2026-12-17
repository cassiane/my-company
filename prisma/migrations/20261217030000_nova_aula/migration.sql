-- AlterTable
ALTER TABLE "HorarioTurma" ADD COLUMN     "dataFim" DATE,
ADD COLUMN     "dataInicio" DATE,
ADD COLUMN     "quinzenal" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "vagas" INTEGER,
ADD COLUMN     "vagasExperimentais" INTEGER;

-- CreateTable
CREATE TABLE "_InstrutoresHorario" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_InstrutoresHorario_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_InstrutoresHorario_B_index" ON "_InstrutoresHorario"("B");

-- AddForeignKey
ALTER TABLE "_InstrutoresHorario" ADD CONSTRAINT "_InstrutoresHorario_A_fkey" FOREIGN KEY ("A") REFERENCES "HorarioTurma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_InstrutoresHorario" ADD CONSTRAINT "_InstrutoresHorario_B_fkey" FOREIGN KEY ("B") REFERENCES "Profissional"("id") ON DELETE CASCADE ON UPDATE CASCADE;

