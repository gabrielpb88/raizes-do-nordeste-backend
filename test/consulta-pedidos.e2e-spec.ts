import {
  FilaPaginadaDto,
  PedidoDetalhadoDto,
  PedidoDto,
  PedidosPaginadosDto,
} from '../src/pedidos/interfaces/pedido.dto';
import { CategoriaDto } from '../src/produtos/interfaces/categoria.dto';
import { ProdutoDto } from '../src/produtos/interfaces/produto.dto';
import { RespostaErroDto } from '../src/shared/interfaces/erros/resposta-erro.dto';
import { UnidadeDto } from '../src/unidades/interfaces/unidade.dto';
import { Cenario, UsuarioDeTeste } from './apoio/cenario';

const ID_INEXISTENTE = 2147483647;

describe('Consulta de pedidos (e2e)', () => {
  let cenario: Cenario;
  let admin: UsuarioDeTeste;
  let unidade: UnidadeDto;
  let outraUnidade: UnidadeDto;
  let gerente: UsuarioDeTeste;
  let cozinha: UsuarioDeTeste;
  let cliente: UsuarioDeTeste;
  let outroCliente: UsuarioDeTeste;
  let categoria: CategoriaDto;
  let pedidoNoApp: PedidoDto;
  let pedidoAprovado: PedidoDto;
  let pedidoNoTotem: PedidoDto;
  let pedidoNaOutraUnidade: PedidoDto;

  function consultar(rota: string, token?: string) {
    const requisicao = cenario.http().get(rota);

    return token ? requisicao.auth(token, { type: 'bearer' }) : requisicao;
  }

  async function produtoNoCardapio(unidadeId: number): Promise<ProdutoDto> {
    const produto = await cenario.criarProduto(admin.token, categoria.id, { preco: 10 });

    await cenario
      .http()
      .post('/estoque/movimentacoes')
      .auth(admin.token, { type: 'bearer' })
      .send({ unidadeId, produtoId: produto.id, tipo: 'ENTRADA', quantidade: 10 })
      .expect(201);
    await cenario
      .http()
      .patch(`/unidades/${unidadeId}/produtos/${produto.id}/ativo`)
      .auth(admin.token, { type: 'bearer' })
      .send({ ativo: true })
      .expect(200);

    return produto;
  }

  async function pedir(unidadeId: number, produtoId: number, canalPedido: string, token?: string): Promise<PedidoDto> {
    const requisicao = cenario.http().post('/pedidos');
    const resposta = await (token ? requisicao.auth(token, { type: 'bearer' }) : requisicao)
      .send({ unidadeId, canalPedido, itens: [{ produtoId, quantidade: 1 }] })
      .expect(201);

    return resposta.body as PedidoDto;
  }

  function ids(resposta: { body: unknown }): number[] {
    return (resposta.body as PedidosPaginadosDto).itens.map((pedido) => pedido.id);
  }

  beforeAll(async () => {
    cenario = await Cenario.iniciar();
    admin = await cenario.criarAdmin();
    unidade = await cenario.criarUnidade(admin.token);
    outraUnidade = await cenario.criarUnidade(admin.token);
    await cenario.abrirUnidade(admin.token, unidade.id);
    await cenario.abrirUnidade(admin.token, outraUnidade.id);
    gerente = await cenario.criarFuncionario(admin.token, 'GERENTE', unidade.id);
    cozinha = await cenario.criarFuncionario(admin.token, 'COZINHA', unidade.id);
    cliente = await cenario.criarCliente();
    outroCliente = await cenario.criarCliente();
    categoria = await cenario.criarCategoria(admin.token);

    const produto = await produtoNoCardapio(unidade.id);
    const produtoDaOutraUnidade = await produtoNoCardapio(outraUnidade.id);

    pedidoNoApp = await pedir(unidade.id, produto.id, 'APP', cliente.token);
    pedidoAprovado = await pedir(unidade.id, produto.id, 'WEB', outroCliente.token);
    pedidoNoTotem = await pedir(unidade.id, produto.id, 'TOTEM');
    pedidoNaOutraUnidade = await pedir(outraUnidade.id, produtoDaOutraUnidade.id, 'PICKUP', cliente.token);

    await cenario.prisma.client.pedido.update({
      where: { id: pedidoAprovado.id },
      data: { status: 'PAGAMENTO_APROVADO' },
    });
    await cenario.prisma.client.pedido.update({ where: { id: pedidoNoTotem.id }, data: { status: 'EM_PREPARO' } });
  });

  afterAll(() => cenario.encerrar());

  it('CLIENTE lista só os próprios pedidos, de qualquer unidade, do mais recente para o mais antigo', async () => {
    const resposta = await consultar('/pedidos', cliente.token).expect(200);

    expect(ids(resposta)).toEqual([pedidoNaOutraUnidade.id, pedidoNoApp.id]);
    expect(resposta.body).toMatchObject({ pagina: 1, limite: 20, total: 2, totalPaginas: 1 });

    const porCanal = await consultar('/pedidos?canalPedido=APP', cliente.token).expect(200);
    expect(ids(porCanal)).toEqual([pedidoNoApp.id]);
  });

  it('a equipe vê os pedidos da própria unidade e não os de outra', async () => {
    const daUnidade = await consultar('/pedidos', gerente.token).expect(200);
    expect(ids(daUnidade)).toEqual([pedidoNoTotem.id, pedidoAprovado.id, pedidoNoApp.id]);

    const porStatus = await consultar('/pedidos?status=EM_PREPARO', cozinha.token).expect(200);
    expect(ids(porStatus)).toEqual([pedidoNoTotem.id]);

    const outra = await consultar(`/pedidos?unidadeId=${outraUnidade.id}`, gerente.token).expect(403);
    expect((outra.body as RespostaErroDto).error).toBe('ACESSO_NEGADO');
  });

  it('ADMIN filtra qualquer unidade; filtros inválidos e unidade inexistente são recusados', async () => {
    const daOutra = await consultar(`/pedidos?unidadeId=${outraUnidade.id}`, admin.token).expect(200);
    expect(ids(daOutra)).toEqual([pedidoNaOutraUnidade.id]);

    const inexistente = await consultar(`/pedidos?unidadeId=${ID_INEXISTENTE}`, admin.token).expect(404);
    expect((inexistente.body as RespostaErroDto).error).toBe('UNIDADE_NAO_ENCONTRADA');

    const invalida = await consultar('/pedidos?canalPedido=DRIVE&status=PAGO', admin.token).expect(422);
    expect((invalida.body as RespostaErroDto).details).toEqual([
      { field: 'canalPedido', issue: 'canalPedido deve ser APP, TOTEM, BALCAO, PICKUP ou WEB' },
      {
        field: 'status',
        issue:
          'status deve ser AGUARDANDO_PAGAMENTO, PAGAMENTO_APROVADO, EM_PREPARO, PRONTO, ENTREGUE, CANCELADO ou PAGAMENTO_RECUSADO',
      },
    ]);

    await consultar('/pedidos').expect(401);
  });

  it('a fila da cozinha traz os pedidos pagos e em preparo, do mais antigo para o mais novo, sem valores nem cliente', async () => {
    const resposta = await consultar('/pedidos/fila', cozinha.token).expect(200);
    const fila = resposta.body as FilaPaginadaDto;

    expect(fila.itens.map((pedido) => [pedido.id, pedido.status])).toEqual([
      [pedidoAprovado.id, 'PAGAMENTO_APROVADO'],
      [pedidoNoTotem.id, 'EM_PREPARO'],
    ]);
    expect(Object.keys(fila.itens[0]).sort()).toEqual([
      'canalPedido',
      'criadoEm',
      'id',
      'itens',
      'status',
      'unidadeId',
    ]);
    expect(Object.keys(fila.itens[0].itens[0]).sort()).toEqual(['nome', 'produtoId', 'quantidade']);

    const daOutra = await consultar(`/pedidos/fila?unidadeId=${outraUnidade.id}`, admin.token).expect(200);
    expect((daOutra.body as FilaPaginadaDto).itens).toEqual([]);

    const doCliente = await consultar('/pedidos/fila', cliente.token).expect(403);
    expect((doCliente.body as RespostaErroDto).error).toBe('FORBIDDEN');
  });

  it('o dono e a equipe da unidade consultam o pedido com o histórico de status', async () => {
    const resposta = await consultar(`/pedidos/${pedidoNoApp.id}`, cliente.token).expect(200);
    const pedido = resposta.body as PedidoDetalhadoDto;

    expect(pedido).toMatchObject({ id: pedidoNoApp.id, clienteId: cliente.id, canalPedido: 'APP', total: 10 });
    expect(pedido.historicoStatus).toEqual([
      { statusAnterior: null, statusNovo: 'AGUARDANDO_PAGAMENTO', criadoEm: expect.any(String) as string },
    ]);

    const doTotem = await consultar(`/pedidos/${pedidoNoTotem.id}`, gerente.token).expect(200);
    expect(doTotem.body).toMatchObject({ id: pedidoNoTotem.id, clienteId: null, status: 'EM_PREPARO' });
  });

  it('recusa o pedido de outro cliente ou de outra unidade, o inexistente e o id inválido', async () => {
    const deOutroCliente = await consultar(`/pedidos/${pedidoNoApp.id}`, outroCliente.token).expect(403);
    expect((deOutroCliente.body as RespostaErroDto).error).toBe('ACESSO_NEGADO');

    const deOutraUnidade = await consultar(`/pedidos/${pedidoNaOutraUnidade.id}`, cozinha.token).expect(403);
    expect((deOutraUnidade.body as RespostaErroDto).error).toBe('ACESSO_NEGADO');

    const inexistente = await consultar(`/pedidos/${ID_INEXISTENTE}`, admin.token).expect(404);
    expect((inexistente.body as RespostaErroDto).error).toBe('PEDIDO_NAO_ENCONTRADO');

    await consultar('/pedidos/abc', admin.token).expect(422);
    await consultar(`/pedidos/${pedidoNoTotem.id}`).expect(401);
  });
});
