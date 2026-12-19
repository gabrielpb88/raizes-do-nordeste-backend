export interface PropriedadesProdutoUnidade {
  unidadeId: number;
  produtoId: number;
  ativo: boolean;
  saldo: number;
  atualizadoEm: Date;
}

export class ProdutoUnidade {
  private constructor(
    readonly unidadeId: number,
    readonly produtoId: number,
    private _ativo: boolean,
    readonly saldo: number,
    readonly atualizadoEm?: Date,
  ) {}

  static criar(unidadeId: number, produtoId: number): ProdutoUnidade {
    return new ProdutoUnidade(unidadeId, produtoId, false, 0);
  }

  static restaurar({
    unidadeId,
    produtoId,
    ativo,
    saldo,
    atualizadoEm,
  }: PropriedadesProdutoUnidade): ProdutoUnidade {
    return new ProdutoUnidade(unidadeId, produtoId, ativo, saldo, atualizadoEm);
  }

  get ativo(): boolean {
    return this._ativo;
  }

  alterarAtivo(ativo: boolean): void {
    this._ativo = ativo;
  }
}
