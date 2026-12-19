export interface CategoriaDoItem {
  id: number;
  nome: string;
}

export interface PropriedadesItemCardapio {
  produtoId: number;
  nome: string;
  descricao: string;
  precoEmCentavos: number;
  categoria: CategoriaDoItem;
  saldo: number;
}

export class ItemCardapio {
  readonly produtoId: number;
  readonly nome: string;
  readonly descricao: string;
  readonly precoEmCentavos: number;
  readonly categoria: CategoriaDoItem;
  readonly disponivel: boolean;

  constructor(propriedades: PropriedadesItemCardapio) {
    this.produtoId = propriedades.produtoId;
    this.nome = propriedades.nome;
    this.descricao = propriedades.descricao;
    this.precoEmCentavos = propriedades.precoEmCentavos;
    this.categoria = { ...propriedades.categoria };
    this.disponivel = propriedades.saldo > 0;
  }
}
