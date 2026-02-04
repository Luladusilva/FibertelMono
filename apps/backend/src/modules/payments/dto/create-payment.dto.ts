import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsString, IsUUID, IsOptional, IsObject, Min, IsEnum } from 'class-validator';

export class CreatePaymentDto {
    @ApiProperty({ description: 'ID del cliente (UUID de la tabla customers)' })
    @IsUUID()
    @IsNotEmpty()
    customer_id: string;

    @ApiProperty({ description: 'ID del servicio para aplicar el reparto de dinero' })
    @IsUUID()
    @IsNotEmpty()
    service_id: string;

    @ApiProperty({ example: 79.90, description: 'Monto real recibido' })
    @IsNumber()
    @Min(0.01)
    @IsNotEmpty()
    amount_received: number;

    @ApiProperty({ example: 'QR', enum: ['QR', 'YAPE'], description: 'Solo se permite pago por QR o Yape' })
    @IsEnum(['QR', 'YAPE']) 
    @IsNotEmpty()
    payment_method: string;

    @ApiProperty({ example: 'TXN-987654321', description: 'Referencia única de la pasarela' })
    @IsString()
    @IsNotEmpty()
    transaction_reference: string;

    @ApiProperty({ required: false, description: 'Cuerpo completo del Webhook para auditoría' })
    @IsObject()
    @IsOptional()
    raw_webhook_data?: any;
}