import { PedidoDetalhadoDto, PedidoDto } from '../src/pedidos/interfaces/pedido.dto';
import { CategoriaDto } from '../src/produtos/interfaces/categoria.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

const ID_INEXISTENTE = 2147483647;

describe('Status do pedido (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let unidade: UnidadeDto;
  let outraUnidade: UnidadeDto;
  let gerente: UsuarioDeTeste;
  let gerenteDeOutraUnidade: UsuarioDeTeste;
  let atendente: UsuarioDeTeste;
  let cozinha: UsuarioDeTeste;
  let cliente: UsuarioDeTeste;
  let categoria: CategoriaDto;
  let produto: ProdutoDto;

  function alterarStatus(pedidoId: number | string, dados: Record<string, unknown>, token?: string) {
    const requisicao = cenario.http().patch(`/pedidos/${pedidoId}/status`);

    return (token ? requisicao.auth(token, { type: 'bearer' }) : requisicao).send(dados);
  }

  async function novoPedido(status?: 'PAGAMENTO_APROVADO'): Promise<PedidoDto> {
    const resposta = await cenario
      .http()
      .post('/pedidos')
      .auth(cliente.token, { type: 'bearer' })
      .send({ unidadeId: unidade.id, canalPedido: 'APP', itens: [{ produtoId: produto.id, quantidade: 1 }] })
      .expect(201);
    const pedido = resposta.body as PedidoDto;

    if (status) {
      await cenario.prisma.client.pedido.update({ where: { id: pedido.id }, data: { status } });
    }

    return pedido;
  }

  function codigoDoErro(resposta: { body: unknown }): string {
    return (resposta.body as RespostaErroDto).error;
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidade = await cenario.criarUnidade(admin.token);
    outraUnidade = await cenario.criarUnidade(admin.token);
    await cenario.abrirUnidade(admin.token, unidade.id);
    gerente = await cenario.criarFuncionario(admin.token, 'GERENTE', unidade.id);
    gerenteDeOutraUnidade = await cenario.criarFuncionario(admin.token, 'GERENTE', outraUnidade.id);
    atendente = await cenario.criarFuncionario(admin.token, 'ATENDENTE', unidade.id);
    cozinha = await cenario.criarFuncionario(admin.token, 'COZINHA', unidade.id);
    cliente = await cenario.criarCliente();
    categoria = await cenario.criarCategoria(admin.token);
    produto = await cenario.criarProduto(admin.token, categoria.id, { preco: 10 });

    await cenario
      .http()
      .post('/estoque/movimentacoes')
      .auth(admin.token, { type: 'bearer' })
      .send({ unidadeId: unidade.id, produtoId: produto.id, tipo: 'ENTRADA', quantidade: 50 })
      .expect(201);
    await cenario
      .http()
      .patch(`/unidades/${unidade.id}/produtos/${produto.id}/ativo`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ativo: true })
      .expect(200);
  });

  afterAll(() => cenario.encerrar());

  it('a cozinha prepara e marca pronto, o atendente entrega, e cada passo entra no histórico e na auditoria', async () => {
    const pedido = await novoPedido('PAGAMENTO_APROVADO');

    const emPreparo = await alterarStatus(pedido.id, { status: 'EM_PREPARO' }, cozinha.token).expect(200);
    expect(emPreparo.body).toMatchObject({ id: pedido.id, status: 'EM_PREPARO' });
    await alterarStatus(pedido.id, { status: 'PRONTO' }, cozinha.token).expect(200);
    await alterarStatus(pedido.id, { status: 'ENTREGUE' }, atendente.token).expect(200);

    const detalhe = await cenario
      .http()
      .get(`/pedidos/${pedido.id}`)
      .auth(cliente.token, { type: 'bearer' })
      .expect(200);
    expect((detalhe.body as PedidoDetalhadoDto).historicoStatus.map((mudanca) => mudanca.statusNovo)).toEqual([
      'AGUARDANDO_PAGAMENTO',
      'EM_PREPARO',
      'PRONTO',
      'ENTREGUE',
    ]);

    const historico = await cenario.prisma.client.pedidoStatusHistorico.findMany({
      where: { pedidoId: pedido.id, statusAnterior: { not: null } },
      orderBy: { id: 'asc' },
    });
    expect(historico.map((mudanca) => [mudanca.statusAnterior, mudanca.statusNovo, mudanca.usuarioId])).toEqual([
      ['PAGAMENTO_APROVADO', 'EM_PREPARO', cozinha.id],
      ['EM_PREPARO', 'PRONTO', cozinha.id],
      ['PRONTO', 'ENTREGUE', atendente.id],
    ]);

    const auditoria = await cenario.prisma.client.logAuditoria.findMany({
      where: { entidade: 'pedido', entidadeId: String(pedido.id), acao: 'STATUS_PEDIDO_ALTERADO' },
      orderBy: { id: 'asc' },
    });
    expect(auditoria.map((registro) => [registro.usuarioId, registro.dados])).toEqual([
      [cozinha.id, { statusAnterior: 'PAGAMENTO_APROVADO', statusNovo: 'EM_PREPARO' }],
      [cozinha.id, { statusAnterior: 'EM_PREPARO', statusNovo: 'PRONTO' }],
      [atendente.id, { statusAnterior: 'PRONTO', statusNovo: 'ENTREGUE' }],
    ]);
  });

  it('GERENTE e ADMIN fazem qualquer uma das transições', async () => {
    const pedido = await novoPedido('PAGAMENTO_APROVADO');

    await alterarStatus(pedido.id, { status: 'EM_PREPARO' }, gerente.token).expect(200);
    await alterarStatus(pedido.id, { status: 'PRONTO' }, admin.token).expect(200);
    const entregue = await alterarStatus(pedido.id, { status: 'ENTREGUE' }, gerente.token).expect(200);

    expect((entregue.body as PedidoDto).status).toBe('ENTREGUE');
  });

  it('recusa transições fora da ordem sem registrar nada', async () => {
    const aguardando = await novoPedido();
    const semPagamento = await alterarStatus(aguardando.id, { status: 'EM_PREPARO' }, cozinha.token).expect(409);
    expect(codigoDoErro(semPagamento)).toBe('TRANSICAO_DE_STATUS_INVALIDA');

    const aprovado = await novoPedido('PAGAMENTO_APROVADO');
    const pulandoEtapa = await alterarStatus(aprovado.id, { status: 'PRONTO' }, cozinha.token).expect(409);
    expect(codigoDoErro(pulandoEtapa)).toBe('TRANSICAO_DE_STATUS_INVALIDA');

    const mudancas = await cenario.prisma.client.pedidoStatusHistorico.count({
      where: { pedidoId: { in: [aguardando.id, aprovado.id] } },
    });
    expect(mudancas).toBe(2);
  });

  it('só um de dois pedidos simultâneos para o mesmo status é aceito', async () => {
    const pedido = await novoPedido('PAGAMENTO_APROVADO');

    const respostas = await Promise.all([
      alterarStatus(pedido.id, { status: 'EM_PREPARO' }, cozinha.token),
      alterarStatus(pedido.id, { status: 'EM_PREPARO' }, gerente.token),
    ]);

    expect(respostas.map((resposta) => resposta.status).sort()).toEqual([200, 409]);
    expect(
      await cenario.prisma.client.pedidoStatusHistorico.count({
        where: { pedidoId: pedido.id, statusNovo: 'EM_PREPARO' },
      }),
    ).toBe(1);
  });

  it('recusa perfil sem permissão para o status, pedido de outra unidade, cliente e falta de token', async () => {
    const pedido = await novoPedido('PAGAMENTO_APROVADO');

    const atendentePreparando = await alterarStatus(pedido.id, { status: 'EM_PREPARO' }, atendente.token).expect(403);
    expect(codigoDoErro(atendentePreparando)).toBe('ACESSO_NEGADO');

    const deOutraUnidade = await alterarStatus(pedido.id, { status: 'EM_PREPARO' }, gerenteDeOutraUnidade.token).expect(
      403,
    );
    expect(codigoDoErro(deOutraUnidade)).toBe('ACESSO_NEGADO');

    await alterarStatus(pedido.id, { status: 'EM_PREPARO' }, cozinha.token).expect(200);
    await alterarStatus(pedido.id, { status: 'PRONTO' }, cozinha.token).expect(200);
    const cozinhaEntregando = await alterarStatus(pedido.id, { status: 'ENTREGUE' }, cozinha.token).expect(403);
    expect(codigoDoErro(cozinhaEntregando)).toBe('ACESSO_NEGADO');

    const doCliente = await alterarStatus(pedido.id, { status: 'ENTREGUE' }, cliente.token).expect(403);
    expect(codigoDoErro(doCliente)).toBe('FORBIDDEN');

    await alterarStatus(pedido.id, { status: 'ENTREGUE' }).expect(401);
  });

  it('valida o status e o id e recusa pedido inexistente', async () => {
    const pedido = await novoPedido('PAGAMENTO_APROVADO');

    const casos: { dados: Record<string, unknown>; issue: string }[] = [
      { dados: {}, issue: 'status é obrigatório' },
      { dados: { status: 'CANCELADO' }, issue: 'status deve ser EM_PREPARO, PRONTO ou ENTREGUE' },
      { dados: { status: 'PAGAMENTO_APROVADO' }, issue: 'status deve ser EM_PREPARO, PRONTO ou ENTREGUE' },
    ];

    for (const caso of casos) {
      const resposta = await alterarStatus(pedido.id, caso.dados, gerente.token).expect(422);
      expect((resposta.body as RespostaErroDto).details).toEqual([{ field: 'status', issue: caso.issue }]);
    }

    const inexistente = await alterarStatus(ID_INEXISTENTE, { status: 'EM_PREPARO' }, admin.token).expect(404);
    expect(codigoDoErro(inexistente)).toBe('PEDIDO_NAO_ENCONTRADO');

    await alterarStatus('abc', { status: 'EM_PREPARO' }, admin.token).expect(422);
  });
});
