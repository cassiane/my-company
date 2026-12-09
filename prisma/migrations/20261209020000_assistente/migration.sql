-- AlterTable
ALTER TABLE "MensagemPedido" ADD COLUMN     "doAssistente" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "ChaveAssistente" (
    "id" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "criadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "criadaPor" TEXT NOT NULL,
    "usadaEm" TIMESTAMP(3),

    CONSTRAINT "ChaveAssistente_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ChaveAssistente_hash_key" ON "ChaveAssistente"("hash");

