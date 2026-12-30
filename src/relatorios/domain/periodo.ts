import moment from 'moment';

import { PeriodoInvalido } from './periodo-invalido.error';

export const FUSO_DOS_RELATORIOS = '-03:00';

const FORMATO_DA_DATA = 'YYYY-MM-DD';

export interface Periodo {
  de: string;
  ate: string;
  inicio: Date;
  fim: Date;
}

function inicioDoDia(data: string): moment.Moment {
  return moment.utc(data, FORMATO_DA_DATA, true).utcOffset(FUSO_DOS_RELATORIOS, true);
}

export function definirPeriodo(de: string | undefined, ate: string | undefined, agora: Date): Periodo {
  const hoje = moment(agora).utcOffset(FUSO_DOS_RELATORIOS);
  const inicial = de ?? hoje.clone().startOf('month').format(FORMATO_DA_DATA);
  const final = ate ?? hoje.format(FORMATO_DA_DATA);
  const inicio = inicioDoDia(inicial);
  const inicioDoUltimoDia = inicioDoDia(final);

  if (inicio.isAfter(inicioDoUltimoDia)) {
    throw new PeriodoInvalido(inicial, final);
  }

  return {
    de: inicial,
    ate: final,
    inicio: inicio.toDate(),
    fim: inicioDoUltimoDia.add(1, 'day').toDate(),
  };
}
