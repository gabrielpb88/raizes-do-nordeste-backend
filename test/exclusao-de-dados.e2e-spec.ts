import { PedidoDto } from '../src/pedidos/interfaces/pedido.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { UsuarioDto } from '../src/usuarios/interfaces/usuario.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import { Cenario, SENHA_TESTE, UsuarioDeTeste } from './apoio/cenario';

const CPF_VALIDO = '529.982.247-25';

describe('Exclusão de dados pessoais (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let atendente: UsuarioDeTeste;
  let unidade: UnidadeDto;
  let produto: ProdutoDto;

  function excluir(dados: Record<string, unknown>, token?: string) {
    const requisicao = cenario.http().post('/usuarios/me/exclusao');

    return (token ? requisicao.auth(token, { type: 'bearer' }) : requisicao).send(dados);
  }

  function enviar(rota: string, dados: Record<string, unknown>, token: string) {
    return cenario.http().post(rota).auth(token, { type: 'bearer' }).send(dados);
  }

  function codigoDoErro(resposta: { body: unknown }): string {
    return (resposta.body as RespostaErroDto).error;
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidade = await cenario.criarUnidade(admin.token);
    await cenario.abrirUnidade(admin.token, unidade.id);
    atendente = await cenario.criarFuncionario(admin.token, 'ATENDENTE', unidade.id);
    const categoria = await cenario.criarCategoria(admin.token);
    produto = await cenario.criarProduto(admin.token, categoria.id);

    await enviar(
      '/estoque/movimentacoes',
      { unidadeId: unidade.id, produtoId: produto.id, tipo: 'ENTRADA', quantidade: 50 },
      admin.token,
    ).expect(201);
    await cenario
      .http()
      .patch(`/unidades/${unidade.id}/produtos/${produto.id}/ativo`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ativo: true })
      .expect(200);
  });

  afterAll(() => cenario.encerrar());

  it('recusa a exclusão para outros perfis, sem token, sem senha ou com a senha errada', async () => {
    const cliente = await cenario.criarCliente();

    const casos: { dados: Record<string, unknown>; token?: string; status: number; erro: string }[] = [
      { dados: { senha: SENHA_TESTE }, token: atendente.token, status: 403, erro: 'FORBIDDEN' },
      { dados: { senha: SENHA_TESTE }, token: admin.token, status: 403, erro: 'FORBIDDEN' },
      { dados: { senha: SENHA_TESTE }, status: 401, erro: 'UNAUTHORIZED' },
      { dados: {}, token: cliente.token, status: 422, erro: 'VALIDATION_ERROR' },
      { dados: { senha: 'Errada@2026' }, token: cliente.token, status: 422, erro: 'SENHA_ATUAL_INCORRETA' },
    ];

    for (const caso of casos) {
      const resposta = await excluir(caso.dados, caso.token).expect(caso.status);
      expect(codigoDoErro(resposta)).toBe(caso.erro);
    }

    const semSenha = await excluir({}, cliente.token).expect(422);
    expect((semSenha.body as RespostaErroDto).details).toEqual([{ field: 'senha', issue: 'senha é obrigatória' }]);

    const usuario = await cenario.prisma.client.usuario.findUniqueOrThrow({ where: { id: cliente.id } });
    expect(usuario).toMatchObject({ email: cliente.email, ativo: true, anonimizadoEm: null });
  });

  it('anonimiza o cliente, apaga o CPF, descarta os pontos e preserva os pedidos sem identificação', async () => {
    const cliente = await cenario.criarCliente();
    await enviar('/fidelidade/adesao', { cpf: CPF_VALIDO, aceiteFidelidade: true }, cliente.token).expect(201);
    await cenario.prisma.client.contaFidelidade.update({ where: { usuarioId: cliente.id }, data: { saldoPontos: 70 } });

    const pedido = (
      await enviar(
        '/pedidos',
        { unidadeId: unidade.id, canalPedido: 'APP', itens: [{ produtoId: produto.id, quantidade: 1 }] },
        cliente.token,
      ).expect(201)
    ).body as PedidoDto;

    const emAndamento = await excluir({ senha: SENHA_TESTE }, cliente.token).expect(409);
    expect(codigoDoErro(emAndamento)).toBe('PEDIDOS_EM_ANDAMENTO');
    expect((await cenario.prisma.client.usuario.findUniqueOrThrow({ where: { id: cliente.id } })).ativo).toBe(true);

    await enviar(`/pedidos/${pedido.id}/cancelamento`, {}, cliente.token).expect(200);
    await excluir({ senha: SENHA_TESTE }, cliente.token).expect(204);

    const usuario = await cenario.prisma.client.usuario.findUniqueOrThrow({ where: { id: cliente.id } });
    expect(usuario).toMatchObject({ nome: 'Cliente anonimizado', email: null, ativo: false, perfil: 'CLIENTE' });
    expect(usuario.anonimizadoEm).toBeInstanceOf(Date);

    const conta = await cenario.prisma.client.contaFidelidade.findUniqueOrThrow({ where: { usuarioId: cliente.id } });
    expect(conta).toMatchObject({ cpf: null, saldoPontos: 0 });
    const descarte = await cenario.prisma.client.movimentoPontos.findMany({
      where: { usuarioId: cliente.id, tipo: 'ANONIMIZACAO' },
    });
    expect(descarte).toMatchObject([{ pontos: -70, pedidoId: null }]);

    const consentimentos = await cenario.prisma.client.consentimento.findMany({ where: { usuarioId: cliente.id } });
    expect(consentimentos).toHaveLength(1);
    expect(consentimentos[0].revogadoEm).not.toBeNull();

    const pedidoPreservado = await cenario.prisma.client.pedido.findUniqueOrThrow({ where: { id: pedido.id } });
    expect(pedidoPreservado).toMatchObject({ clienteId: cliente.id, status: 'CANCELADO' });

    expect(
      await cenario.prisma.client.logAuditoria.findMany({
        where: { acao: 'CLIENTE_ANONIMIZADO', entidadeId: String(cliente.id) },
      }),
    ).toMatchObject([
      {
        usuarioId: cliente.id,
        entidade: 'usuario',
        dados: { consentimentosRevogados: 1, pontosDescartados: 70 },
      },
    ]);

    await cenario.http().get('/usuarios/me').auth(cliente.token, { type: 'bearer' }).expect(401);
    const login = await cenario
      .http()
      .post('/auth/login')
      .send({ email: cliente.email, senha: SENHA_TESTE })
      .expect(401);
    expect(codigoDoErro(login)).toBe('CREDENCIAIS_INVALIDAS');

    const novoCadastro = await cenario
      .http()
      .post('/usuarios')
      .send({ nome: 'Cliente que voltou', email: cliente.email, senha: SENHA_TESTE })
      .expect(201);
    cenario.registrarUsuario((novoCadastro.body as UsuarioDto).id);
    const novoCliente = { token: await cenario.entrar({ email: cliente.email!, senha: SENHA_TESTE }) };
    await enviar('/fidelidade/adesao', { cpf: CPF_VALIDO, aceiteFidelidade: true }, novoCliente.token).expect(201);
  });

  it('a exclusão de um cliente sem conta de fidelidade não registra movimentos de pontos', async () => {
    const cliente = await cenario.criarCliente();

    await excluir({ senha: SENHA_TESTE }, cliente.token).expect(204);

    expect(await cenario.prisma.client.contaFidelidade.count({ where: { usuarioId: cliente.id } })).toBe(0);
    const [registro] = await cenario.prisma.client.logAuditoria.findMany({
      where: { acao: 'CLIENTE_ANONIMIZADO', entidadeId: String(cliente.id) },
    });
    expect(registro.dados).toEqual({ consentimentosRevogados: 0, pontosDescartados: 0 });
  });
});
