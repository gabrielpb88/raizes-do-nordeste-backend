import { GatewayDePagamentoTimeout } from '../domain/gateway-pagamento';

export async function comTimeout<T>(chamada: Promise<T>, timeoutMs: number): Promise<T> {
  let temporizador: NodeJS.Timeout | undefined;

  const limite = new Promise<never>((_resolver, rejeitar) => {
    temporizador = setTimeout(() => rejeitar(new GatewayDePagamentoTimeout()), timeoutMs);
  });

  try {
    return await Promise.race([chamada, limite]);
  } finally {
    clearTimeout(temporizador);
  }
}
