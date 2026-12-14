import { ApiProperty } from '@nestjs/swagger';
import { ChordStyle, Instrument, NoteNaming, Theme, UserKind } from '../../generated/prisma/enums.js';
import type { User } from '../../generated/prisma/client.js';

/** A user as returned by the API. Never includes password or PIN hashes. */
export class UserDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ enum: UserKind, enumName: 'UserKind' })
  kind: UserKind;

  @ApiProperty({ type: String, nullable: true, example: 'Renan Souza' })
  name: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Lia' })
  nickname: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'renan@escola.com.br' })
  email: string | null;

  @ApiProperty({ enum: Instrument, enumName: 'Instrument', nullable: true })
  instrument: Instrument | null;

  @ApiProperty({ enum: NoteNaming, enumName: 'NoteNaming' })
  noteNaming: NoteNaming;

  @ApiProperty({ enum: ChordStyle, enumName: 'ChordStyle' })
  chordStyle: ChordStyle;

  @ApiProperty()
  colorblindMode: boolean;

  @ApiProperty({ enum: Theme, enumName: 'Theme', description: 'auto follows the device' })
  theme: Theme;

  @ApiProperty({ description: 'false: the app plays no sound' })
  soundOn: boolean;

  static from(user: User): UserDto {
    return {
      id: user.id,
      kind: user.kind,
      name: user.name,
      nickname: user.nickname,
      email: user.email,
      instrument: user.instrument,
      noteNaming: user.noteNaming,
      chordStyle: user.chordStyle,
      colorblindMode: user.colorblindMode,
      theme: user.theme,
      soundOn: user.soundOn,
    };
  }
}
