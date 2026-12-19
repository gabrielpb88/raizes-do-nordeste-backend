export interface PropriedadesItemPedido {
  produtoId: number;
  nome: string;
  quantidade: number;
  precoUnitarioEmCentavos: number;
}

export class ItemPedido {
  private constructor(private readonly dados: PropriedadesItemPedido) {}

  static criar(dados: PropriedadesItemPedido): ItemPedido {
    return new ItemPedido({ ...dados });
  }

  static restaurar(dados: PropriedadesItemPedido): ItemPedido {
    return new ItemPedido({ ...dados });
  }

  get produtoId(): number {
    return this.dados.produtoId;
  }

  get nome(): string {
    return this.dados.nome;
  }

  get quantidade(): number {
    return this.dados.quantidade;
  }

  get precoUnitarioEmCentavos(): number {
    return this.dados.precoUnitarioEmCentavos;
  }

  get valorEmCentavos(): number {
    return this.dados.precoUnitarioEmCentavos * this.dados.quantidade;
  }

  somarQuantidade(quantidade: number): ItemPedido {
    return new ItemPedido({
      ...this.dados,
      quantidade: this.dados.quantidade + quantidade,
    });
  }
}
