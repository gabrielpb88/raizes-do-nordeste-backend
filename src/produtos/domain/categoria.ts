import { CategoriaInativa } from './categoria-inativa.error';

export interface PropriedadesCategoria {
  id: number;
  nome: string;
  ativo: boolean;
}

export class Categoria {
  private constructor(
    private _nome: string,
    private _ativo: boolean,
    readonly id?: number,
  ) {}

  static criar(nome: string): Categoria {
    return new Categoria(nome, true);
  }

  static restaurar({ id, nome, ativo }: PropriedadesCategoria): Categoria {
    return new Categoria(nome, ativo, id);
  }

  get nome(): string {
    return this._nome;
  }

  get ativo(): boolean {
    return this._ativo;
  }

  renomear(nome: string): void {
    this._nome = nome;
  }

  alterarAtivo(ativo: boolean): void {
    this._ativo = ativo;
  }

  garantirQueRecebeProdutos(): void {
    if (!this._ativo) {
      throw new CategoriaInativa(this._nome);
    }
  }
}
