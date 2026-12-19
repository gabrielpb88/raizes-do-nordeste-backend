-- CreateEnum
CREATE TYPE "canal_pedido" AS ENUM ('APP', 'TOTEM', 'BALCAO', 'PICKUP', 'WEB');

-- CreateEnum
CREATE TYPE "status_pedido" AS ENUM ('AGUARDANDO_PAGAMENTO', 'PAGAMENTO_APROVADO', 'EM_PREPARO', 'PRONTO', 'ENTREGUE', 'CANCELADO', 'PAGAMENTO_RECUSADO');

-- AlterTable
ALTER TABLE "movimentacao_estoque" ADD COLUMN     "pedido_id" INTEGER;

-- CreateTable
CREATE TABLE "pedido" (
    "id" SERIAL NOT NULL,
    "unidade_id" INTEGER NOT NULL,
    "cliente_id" INTEGER,
    "registrado_por" INTEGER,
    "canal_pedido" "canal_pedido" NOT NULL,
    "status" "status_pedido" NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO',
    "subtotal" DECIMAL(10,2) NOT NULL,
    "desconto" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(10,2) NOT NULL,
    "pontos_resgatados" INTEGER NOT NULL DEFAULT 0,
    "motivo_cancelamento" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelado_em" TIMESTAMPTZ(3),

    CONSTRAINT "pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "item_pedido" (
    "id" SERIAL NOT NULL,
    "pedido_id" INTEGER NOT NULL,
    "produto_id" INTEGER NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "preco_unitario" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "item_pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pedido_status_historico" (
    "id" SERIAL NOT NULL,
    "pedido_id" INTEGER NOT NULL,
    "usuario_id" INTEGER,
    "status_anterior" "status_pedido",
    "status_novo" "status_pedido" NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pedido_status_historico_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pedido_unidade_id_status_criado_em_idx" ON "pedido"("unidade_id", "status", "criado_em");

-- CreateIndex
CREATE INDEX "pedido_unidade_id_canal_pedido_criado_em_idx" ON "pedido"("unidade_id", "canal_pedido", "criado_em");

-- CreateIndex
CREATE INDEX "pedido_cliente_id_criado_em_idx" ON "pedido"("cliente_id", "criado_em");

-- CreateIndex
CREATE INDEX "pedido_registrado_por_idx" ON "pedido"("registrado_por");

-- CreateIndex
CREATE INDEX "item_pedido_produto_id_idx" ON "item_pedido"("produto_id");

-- CreateIndex
CREATE UNIQUE INDEX "item_pedido_pedido_id_produto_id_key" ON "item_pedido"("pedido_id", "produto_id");

-- CreateIndex
CREATE INDEX "pedido_status_historico_pedido_id_criado_em_idx" ON "pedido_status_historico"("pedido_id", "criado_em");

-- CreateIndex
CREATE INDEX "pedido_status_historico_usuario_id_idx" ON "pedido_status_historico"("usuario_id");

-- CreateIndex
CREATE INDEX "movimentacao_estoque_pedido_id_idx" ON "movimentacao_estoque"("pedido_id");

-- AddForeignKey
ALTER TABLE "movimentacao_estoque" ADD CONSTRAINT "movimentacao_estoque_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedido"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_unidade_id_fkey" FOREIGN KEY ("unidade_id") REFERENCES "unidade"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_cliente_id_fkey" FOREIGN KEY ("cliente_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_registrado_por_fkey" FOREIGN KEY ("registrado_por") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_pedido" ADD CONSTRAINT "item_pedido_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_pedido" ADD CONSTRAINT "item_pedido_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "produto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_status_historico" ADD CONSTRAINT "pedido_status_historico_pedido_id_fkey" FOREIGN KEY ("pedido_id") REFERENCES "pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pedido_status_historico" ADD CONSTRAINT "pedido_status_historico_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddCheckConstraint
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_cliente_canal_check" CHECK ("cliente_id" IS NOT NULL OR "canal_pedido" IN ('BALCAO', 'TOTEM'));

-- AddCheckConstraint
ALTER TABLE "pedido" ADD CONSTRAINT "pedido_valores_check" CHECK ("subtotal" >= 0 AND "desconto" >= 0 AND "total" >= 0 AND "pontos_resgatados" >= 0);

-- AddCheckConstraint
ALTER TABLE "item_pedido" ADD CONSTRAINT "item_pedido_quantidade_check" CHECK ("quantidade" > 0);

-- AddCheckConstraint
ALTER TABLE "item_pedido" ADD CONSTRAINT "item_pedido_preco_unitario_check" CHECK ("preco_unitario" > 0);
