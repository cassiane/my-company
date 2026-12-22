-- Acesso do professor ligado ao cadastro de profissional e relatórios enviados a ele.
-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "profissionalId" TEXT;

-- CreateTable
CREATE TABLE "RelatorioEnviado" (
    "id" TEXT NOT NULL,
    "profissionalId" TEXT NOT NULL,
    "periodo" TEXT NOT NULL,
    "mesInicio" DATE NOT NULL,
    "dados" JSONB NOT NULL,
    "enviadoPorId" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RelatorioEnviado_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RelatorioEnviado_profissionalId_criadoEm_idx" ON "RelatorioEnviado"("profissionalId", "criadoEm");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_profissionalId_key" ON "Usuario"("profissionalId");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_profissionalId_fkey" FOREIGN KEY ("profissionalId") REFERENCES "Profissional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RelatorioEnviado" ADD CONSTRAINT "RelatorioEnviado_profissionalId_fkey" FOREIGN KEY ("profissionalId") REFERENCES "Profissional"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RelatorioEnviado" ADD CONSTRAINT "RelatorioEnviado_enviadoPorId_fkey" FOREIGN KEY ("enviadoPorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

