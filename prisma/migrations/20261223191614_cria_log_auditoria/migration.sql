-- CreateTable
CREATE TABLE "log_auditoria" (
    "id" SERIAL NOT NULL,
    "usuario_id" INTEGER,
    "acao" VARCHAR(50) NOT NULL,
    "entidade" VARCHAR(50) NOT NULL,
    "entidade_id" VARCHAR(50) NOT NULL,
    "dados" JSONB,
    "request_id" UUID NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "log_auditoria_entidade_entidade_id_idx" ON "log_auditoria"("entidade", "entidade_id");

-- CreateIndex
CREATE INDEX "log_auditoria_usuario_id_idx" ON "log_auditoria"("usuario_id");

-- CreateIndex
CREATE INDEX "log_auditoria_acao_criado_em_idx" ON "log_auditoria"("acao", "criado_em");

-- AddForeignKey
ALTER TABLE "log_auditoria" ADD CONSTRAINT "log_auditoria_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- BloqueiaAlteracaoEExclusao
CREATE FUNCTION "log_auditoria_somente_inclusao"() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'log_auditoria aceita apenas inclusão: % não é permitido', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "log_auditoria_somente_inclusao"
    BEFORE UPDATE OR DELETE ON "log_auditoria"
    FOR EACH ROW EXECUTE FUNCTION "log_auditoria_somente_inclusao"();

CREATE TRIGGER "log_auditoria_somente_inclusao_truncate"
    BEFORE TRUNCATE ON "log_auditoria"
    FOR EACH STATEMENT EXECUTE FUNCTION "log_auditoria_somente_inclusao"();
