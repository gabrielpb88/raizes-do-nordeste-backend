function digitoDoCpf(digitos: string, pesoInicial: number): number {
  const soma = [...digitos].reduce((total, digito, indice) => total + Number(digito) * (pesoInicial - indice), 0);
  const resto = (soma * 10) % 11;

  return resto === 10 ? 0 : resto;
}

export function gerarCpf(): string {
  const base = String(Math.floor(100000000 + Math.random() * 899999999));
  const comPrimeiro = base + String(digitoDoCpf(base, 10));
  const cpf = comPrimeiro + String(digitoDoCpf(comPrimeiro, 11));

  return `${cpf.slice(0, 3)}.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-${cpf.slice(9)}`;
}
