import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, ValidateIf } from 'class-validator';
import { Theme } from '../../generated/prisma/enums.js';

/** Configurações to change; what is left out stays as it is. */
export class UpdateSettingsDto {
  @ApiPropertyOptional({ enum: Theme, enumName: 'Theme', description: 'auto follows the device' })
  // left out is fine, null is not
  @ValidateIf((dto: UpdateSettingsDto) => dto.theme !== undefined)
  @IsEnum(Theme)
  theme?: Theme;

  @ApiPropertyOptional({ description: 'false: the app plays no sound' })
  @ValidateIf((dto: UpdateSettingsDto) => dto.soundOn !== undefined)
  @IsBoolean()
  soundOn?: boolean;
}
