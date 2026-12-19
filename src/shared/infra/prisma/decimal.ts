import { Prisma } from './gerado/client';

export function decimalParaCentavos(valor: Prisma.Decimal): number {
  return valor.mul(100).toNumber();
}

export function centavosParaDecimal(centavos: number): Prisma.Decimal {
  return new Prisma.Decimal(centavos).div(100);
}
