export class CreateUserDto {
  name!: string;
  email!: string;
  password!: string; // already hashed by the time it reaches UsersService
}
