import { IsEmail, IsString } from "class-validator"
import {ApiProperty} from '@nestjs/swagger' 


export class LoginDto {
    @ApiProperty({example:'admin@fibertel.com'})
    @IsEmail()
    email:string;

    @ApiProperty({example: 'fibertel2026'})
    @IsString()
    password: string;
}