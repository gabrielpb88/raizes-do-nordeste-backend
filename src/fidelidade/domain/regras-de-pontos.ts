export const VALOR_DO_PONTO_EM_CENTAVOS = 10;

export function pontosGanhos(valorPagoEmCentavos: number): number {
  return Math.floor(valorPagoEmCentavos / 100);
}

export function descontoDoResgate(pontos: number): number {
  return pontos * VALOR_DO_PONTO_EM_CENTAVOS;
}
