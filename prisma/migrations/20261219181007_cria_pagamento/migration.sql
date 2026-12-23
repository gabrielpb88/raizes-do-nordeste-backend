-- CreateEnum
CREATE TYPE "forma_pagamento" AS ENUM ('PIX', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'VOUCHER_PAT');

-- CreateEnum
CREATE TYPE "status_pagamento" AS ENUM ('PENDENTE', 'APROVADO', 'RECUSADO', 'ESTORNADO');

-- CreateTable
CREATE TABLE "pagamento" (
    "id" SERIAL NOT NULL,
    "pedido_id" INTEGER NOT NULL,
    "tentativa" INTEGER NOT NULL,
    "chave_idempotencia" UUID NOT NULL,
    "forma_pagamento" "forma_pagamento" NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,
    "status" "status_pagamento" NOT NULL DEFAULT 'PENDENTE',
    "id_transacao_externa" VARCHAR(100),
    "payload_resposta" JSONB,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pagamento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pagamento_chave_idempotencia_key" ON "pagamento"("chave_idempotencia");

-- CreateIndex
CREATE UNIQUE INDEX "pagamento_pedido_id_tentativa_key" ON "pagamento"("pedido_id", "tentativa");

-- AddForeignKey
ALTER TABLE "pagamento" ADD CONSTRAINT "pagamento_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddCheckConstraint
ALTER TABLE "pagamento" ADD CONSTRAINT "pagamento_tentativa_check" CHECK ("tentativa" >= 1);

-- AddCheckConstraint
ALTER TABLE "pagamento" ADD CONSTRAINT "pagamento_valor_check" CHECK ("valor" >= 0);
