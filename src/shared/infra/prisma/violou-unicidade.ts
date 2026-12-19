import { Prisma } from './gerado/client';

export function violouUnicidade(erro: unknown, campo: string): boolean {
  return (
    erro instanceof Prisma.PrismaClientKnownRequestError &&
    erro.code === 'P2002' &&
    JSON.stringify(erro.meta ?? {}).includes(campo)
  );
}
