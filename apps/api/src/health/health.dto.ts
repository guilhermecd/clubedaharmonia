import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ example: 'ok', description: 'The API is up.' })
  status: 'ok';

  @ApiProperty({ enum: ['ok', 'down'], example: 'ok', description: 'The database answers.' })
  database: 'ok' | 'down';
}
