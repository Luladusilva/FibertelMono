import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { IzipayIntegrationModule } from '../../integrations/izipay/izipay.module';
import { NubefactIntegrationModule } from '../../integrations/nubefact/nubefact.module';
import { ElectronicDocumentsModule } from '../electronic-documents/electronic-documents.module';

@Module({
  imports: [
    IzipayIntegrationModule,
    NubefactIntegrationModule,
    ElectronicDocumentsModule
  ],
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
  ],
  exports: [PaymentsService],
})
export class PaymentsModule { }