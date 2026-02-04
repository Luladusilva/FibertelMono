import { IsUUID, IsEnum, IsString, IsNumber, IsOptional, IsNotEmpty, IsEmail } from 'class-validator';

export class CreateElectronicDocumentDto {
  @IsUUID()
  @IsNotEmpty()
  invoice_id: string;

  @IsUUID()
  @IsOptional()
  payment_id?: string;

  @IsEnum(['BOLETA', 'FACTURA', 'PROFORMA'])
  type: 'BOLETA' | 'FACTURA' | 'PROFORMA';

  @IsString()
  @IsNotEmpty()
  customer_document: string; // DNI o RUC

  @IsString()
  @IsNotEmpty()
  customer_name: string;


  @IsString()
  @IsOptional()
  customer_address?: string; 

  @IsEmail()
  @IsOptional()
  customer_email?: string;
  

  @IsNumber()
  @IsNotEmpty()
  total: number;

  @IsString()
  @IsNotEmpty()
  period: string;

  @IsNumber()
  @IsOptional() 
  next_number?: number;
  
  @IsString()
  @IsNotEmpty()
  customer_phone: string;
}