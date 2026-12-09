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

  it('usa a porta 3000 quando PORT não é informada', () => {
    const semPorta: Record<string, unknown> = { ...configuracaoValida };
    delete semPorta.PORT;

    expect(validarVariaveisAmbiente(semPorta).PORT).toBe(3000);
  });

  it('recusa quando falta uma variável obrigatória', () => {
    const semSegredo: Record<string, unknown> = { ...configuracaoValida };
    delete semSegredo.JWT_SECRET;

    expect(() => validarVariaveisAmbiente(semSegredo)).toThrow(/JWT_SECRET/);
  });

  it('recusa JWT_SECRET com menos de 32 caracteres', () => {
    expect(() =>
      validarVariaveisAmbiente({ ...configuracaoValida, JWT_SECRET: 'curto' }),
    ).toThrow(/pelo menos 32 caracteres/);
  });

  it('recusa DATABASE_URL que não é do PostgreSQL', () => {
    expect(() =>
      validarVariaveisAmbiente({
        ...configuracaoValida,
        DATABASE_URL: 'mysql://localhost/banco',
      }),
    ).toThrow(/DATABASE_URL/);
  });

  it('recusa JWT_EXPIRES_IN em formato inválido', () => {
    expect(() =>
      validarVariaveisAmbiente({
        ...configuracaoValida,
        JWT_EXPIRES_IN: 'uma hora',
      }),
    ).toThrow(/JWT_EXPIRES_IN/);
  });

  it('recusa PAGAMENTO_TEMPO_LIMITE_MS que não é número', () => {
    expect(() =>
      validarVariaveisAmbiente({
        ...configuracaoValida,
        PAGAMENTO_TEMPO_LIMITE_MS: 'abc',
      }),
    ).toThrow(/PAGAMENTO_TEMPO_LIMITE_MS/);
  });
});
