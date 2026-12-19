import { validarVariaveisAmbiente } from './variaveis-ambiente';

describe('validarVariaveisAmbiente', () => {
  const configuracaoValida = {
    PORT: '3002',
    DATABASE_URL:
      'postgresql://raizes:senha@localhost:5433/raizes_do_nordeste?schema=public',
    JWT_SECRET: 'a'.repeat(32),
    JWT_EXPIRES_IN: '1h',
    PAGAMENTO_TEMPO_LIMITE_MS: '3000',
  };

  it('aceita uma configuração válida e converte os números', () => {
    const variaveis = validarVariaveisAmbiente(configuracaoValida);

    expect(variaveis.PORT).toBe(3002);
    expect(variaveis.PAGAMENTO_TEMPO_LIMITE_MS).toBe(3000);
    expect(variaveis.JWT_EXPIRES_IN).toBe('1h');
  });

  it('recusa quando falta uma variável obrigatória', () => {
    const semSegredo: Record<string, unknown> = { ...configuracaoValida };
    delete semSegredo.JWT_SECRET;

    expect(() => validarVariaveisAmbiente(semSegredo)).toThrow(/JWT_SECRET/);
  });
});
