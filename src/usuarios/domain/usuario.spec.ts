import { Usuario } from './usuario';

describe('Usuario', () => {
  it('cria cliente com o e-mail normalizado', () => {
    const cliente = Usuario.criarCliente({
      nome: 'Maria',
      email: '  Maria@Email.COM.BR ',
      senhaHash: 'hash',
    });

    expect(cliente).toMatchObject({
      email: 'maria@email.com.br',
      perfil: 'CLIENTE',
      ativo: true,
    });
  });
});
