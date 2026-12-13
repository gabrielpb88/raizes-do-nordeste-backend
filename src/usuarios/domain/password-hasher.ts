export abstract class PasswordHasher {
  abstract hash(senha: string): Promise<string>;

  abstract verify(senha: string, hash: string): Promise<boolean>;
}
