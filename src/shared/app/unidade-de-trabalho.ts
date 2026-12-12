export abstract class UnidadeDeTrabalho {
  abstract executar<T>(trabalho: () => Promise<T>): Promise<T>;
}
