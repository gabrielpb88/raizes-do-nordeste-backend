-- CreateEnum
CREATE TYPE "tipo_movimentacao_estoque" AS ENUM ('ENTRADA', 'SAIDA', 'ESTORNO');

-- CreateTable
CREATE TABLE "movimentacao_estoque" (
    "id" SERIAL NOT NULL,
    "unidade_id" INTEGER NOT NULL,
    "produto_id" INTEGER NOT NULL,
    "usuario_id" INTEGER,
    "tipo" "tipo_movimentacao_estoque" NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimentacao_estoque_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "movimentacao_estoque_unidade_id_produto_id_criado_em_idx" ON "movimentacao_estoque"("unidade_id", "produto_id", "criado_em");

-- CreateIndex
CREATE INDEX "movimentacao_estoque_usuario_id_idx" ON "movimentacao_estoque"("usuario_id");

-- AddForeignKey
ALTER TABLE "movimentacao_estoque" ADD CONSTRAINT "movimentacao_estoque_unidade_id_produto_id_fkey" FOREIGN KEY ("unidade_id", "produto_id") REFERENCES "produto_unidade"("unidade_id", "produto_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimentacao_estoque" ADD CONSTRAINT "movimentacao_estoque_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddCheckConstraint
ALTER TABLE "movimentacao_estoque" ADD CONSTRAINT "movimentacao_estoque_quantidade_check" CHECK ("quantidade" > 0);
