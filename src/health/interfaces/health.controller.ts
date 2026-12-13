import { Controller, Get } from '@nestjs/common';
import { Publica } from '../../shared/interfaces/auth/publica.decorator';

export interface HealthResponse {
  status: 'ok';
  timestamp: string;
}

@Publica()
@Controller('health')
export class HealthController {
  @Get()
  check(): HealthResponse {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
