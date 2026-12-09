-- CreateEnum
CREATE TYPE "TipoPedido" AS ENUM ('CORRECAO', 'MELHORIA');

-- CreateEnum
CREATE TYPE "StatusPedido" AS ENUM ('NOVO', 'AGUARDANDO_CONFIRMACAO', 'PARA_DESENVOLVIMENTO', 'EM_DESENVOLVIMENTO', 'EM_TESTES', 'PRONTO_PRODUCAO', 'EM_PRODUCAO', 'CANCELADO');

-- CreateTable
CREATE TABLE "Pedido" (
    "id" TEXT NOT NULL,
    "numero" SERIAL NOT NULL,
    "tipo" "TipoPedido" NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "status" "StatusPedido" NOT NULL DEFAULT 'NOVO',
    "autorId" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MensagemPedido" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "autorId" TEXT,
    "texto" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MensagemPedido_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_numero_key" ON "Pedido"("numero");

-- CreateIndex
CREATE INDEX "Pedido_status_idx" ON "Pedido"("status");

-- CreateIndex
CREATE INDEX "Pedido_autorId_idx" ON "Pedido"("autorId");

-- CreateIndex
CREATE INDEX "MensagemPedido_pedidoId_criadoEm_idx" ON "MensagemPedido"("pedidoId", "criadoEm");

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensagemPedido" ADD CONSTRAINT "MensagemPedido_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MensagemPedido" ADD CONSTRAINT "MensagemPedido_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

