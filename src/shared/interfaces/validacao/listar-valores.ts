export function listarValores(enumeracao: Record<string, string>): string {
  const valores = Object.values(enumeracao);

  return valores.length > 1 ? `${valores.slice(0, -1).join(', ')} ou ${valores.at(-1)}` : valores.join('');
}
