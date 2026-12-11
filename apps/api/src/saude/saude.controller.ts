import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SaudeRespostaDto } from './saude.dto.js';
import { SaudeService } from './saude.service.js';

@ApiTags('saúde')
@Controller('saude')
export class SaudeController {
  constructor(private readonly saude: SaudeService) {}

  @Get()
  @ApiOperation({ summary: 'Verifica se a API e o banco estão no ar' })
  @ApiOkResponse({ type: SaudeRespostaDto })
  verificar(): Promise<SaudeRespostaDto> {
    return this.saude.verificar();
  }
}
