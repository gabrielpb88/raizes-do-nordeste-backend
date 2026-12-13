import { randomInt } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { GeradorMatricula } from '../domain/gerador-matricula';

@Injectable()
export class GeradorMatriculaAleatoria extends GeradorMatricula {
  gerar(): string {
    return randomInt(0, 10000).toString().padStart(4, '0');
  }
}
