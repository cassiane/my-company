-- Compromissos pessoais na agenda e observações das aulas.
-- CreateTable
CREATE TABLE "Compromisso" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "horaInicio" TEXT NOT NULL,
    "horaFim" TEXT NOT NULL,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Compromisso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ObservacaoAula" (
    "id" TEXT NOT NULL,
    "turmaId" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "hora" TEXT NOT NULL,
    "texto" TEXT NOT NULL,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ObservacaoAula_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Compromisso_usuarioId_data_idx" ON "Compromisso"("usuarioId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "ObservacaoAula_turmaId_data_hora_key" ON "ObservacaoAula"("turmaId", "data", "hora");

-- AddForeignKey
ALTER TABLE "Compromisso" ADD CONSTRAINT "Compromisso_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ObservacaoAula" ADD CONSTRAINT "ObservacaoAula_turmaId_fkey" FOREIGN KEY ("turmaId") REFERENCES "Turma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

