export interface Paginacao {
  pagina: number;
  limite: number;
}

export interface ResultadoPaginado<T> {
  itens: T[];
  pagina: number;
  limite: number;
  total: number;
  totalPaginas: number;
}

export function calcularDeslocamento({ pagina, limite }: Paginacao): number {
  return (pagina - 1) * limite;
}

export function montarResultadoPaginado<T>(
  itens: T[],
  total: number,
  { pagina, limite }: Paginacao,
): ResultadoPaginado<T> {
  return {
    itens,
    pagina,
    limite,
    total,
    totalPaginas: Math.ceil(total / limite),
  };
}
