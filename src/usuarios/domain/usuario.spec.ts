import { Usuario } from './usuario';

describe('Usuario', () => {
  it('cria cliente ativo, com e-mail normalizado e sem matrícula ou unidade', () => {
    const cliente = Usuario.criarCliente({
      nome: 'Maria',
      email: '  Maria@Email.COM.BR ',
      senhaHash: 'hash',
    });

    expect(cliente).toMatchObject({
      nome: 'Maria',
      email: 'maria@email.com.br',
      matricula: null,
      unidadeId: null,
      perfil: 'CLIENTE',
      ativo: true,
    });
    expect(cliente.ehFuncionario()).toBe(false);
  });

  it('cria funcionário com matrícula e unidade, sem e-mail', () => {
    const funcionario = Usuario.criarFuncionario({
      nome: 'José',
      matricula: '0042',
      perfil: 'COZINHA',
      unidadeId: 3,
      senhaHash: 'hash',
    });

    expect(funcionario).toMatchObject({
      email: null,
      matricula: '0042',
      unidadeId: 3,
      perfil: 'COZINHA',
      ativo: true,
    });
    expect(funcionario.ehFuncionario()).toBe(true);
  });

  it('desativa, reativa e troca a senha', () => {
    const usuario = Usuario.restaurar({
      id: 5,
      nome: 'Ana',
      email: null,
      matricula: '1234',
      senhaHash: 'antigo',
      perfil: 'ATENDENTE',
      unidadeId: 2,
      ativo: true,
      criadoEm: new Date(),
    });

    usuario.alterarAtivo(false);
    expect(usuario.ativo).toBe(false);
    usuario.alterarAtivo(true);
    expect(usuario.ativo).toBe(true);

    usuario.trocarSenhaHash('novo');
    expect(usuario.senhaHash).toBe('novo');
    expect(usuario.paraAutenticado()).toEqual({
      id: 5,
      perfil: 'ATENDENTE',
      unidadeId: 2,
    });
  });
});
