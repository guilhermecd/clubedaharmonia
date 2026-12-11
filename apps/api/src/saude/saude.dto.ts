import { ApiProperty } from '@nestjs/swagger';

export class SaudeRespostaDto {
  @ApiProperty({ example: 'ok', description: 'A API está no ar.' })
  status: 'ok';

  @ApiProperty({ enum: ['ok', 'fora'], example: 'ok', description: 'O banco de dados responde.' })
  banco: 'ok' | 'fora';
}
