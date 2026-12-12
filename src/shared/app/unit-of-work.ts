export abstract class UnitOfWork {
  abstract execute<T>(trabalho: () => Promise<T>): Promise<T>;
}
