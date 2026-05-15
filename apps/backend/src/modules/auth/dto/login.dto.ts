import { IsEmail, IsString, IsNotEmpty } from 'class-validator';
import { Transform } from 'class-transformer';

export class LoginDto {
  @IsEmail({}, { message: 'Informe um endereço de email válido' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value?.toLowerCase().trim() : value,
  )
  email!: string;

  @IsString()
  @IsNotEmpty({ message: 'A senha é obrigatória' })
  password!: string;
}
