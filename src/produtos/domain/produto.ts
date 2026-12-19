import { PrecoInvalido } from './preco-invalido.error';

export interface DadosCadastraisProduto {
  categoriaId: number;
  nome: string;
  descricao: string;
  precoEmCentavos: number;
}

export interface PropriedadesProduto extends DadosCadastraisProduto {
  id: number;
  ativo: boolean;
  criadoEm: Date;
}

function garantirPrecoValido(precoEmCentavos: number): void {
  if (!Number.isInteger(precoEmCentavos) || precoEmCentavos <= 0) {
    throw new PrecoInvalido();
  }
}

export class Produto {
  private constructor(
    private dados: DadosCadastraisProduto,
    private _ativo: boolean,
    readonly id?: number,
    readonly criadoEm?: Date,
  ) {}

  static criar(dados: DadosCadastraisProduto): Produto {
    garantirPrecoValido(dados.precoEmCentavos);

    return new Produto({ ...dados }, true);
  }

  static restaurar({
    id,
    ativo,
    criadoEm,
    ...dados
  }: PropriedadesProduto): Produto {
    return new Produto(dados, ativo, id, criadoEm);
  }

  get categoriaId(): number {
    return this.dados.categoriaId;
  }

  get nome(): string {
    return this.dados.nome;
  }

  get descricao(): string {
    return this.dados.descricao;
  }

  get precoEmCentavos(): number {
    return this.dados.precoEmCentavos;
  }

  get ativo(): boolean {
    return this._ativo;
  }

  substituirDadosCadastrais(dados: DadosCadastraisProduto): void {
    garantirPrecoValido(dados.precoEmCentavos);
    this.dados = { ...dados };
  }

  alterarAtivo(ativo: boolean): void {
    this._ativo = ativo;
  }
}
