import { Module } from '@nestjs/common';
import { ElectronicDocumentsService } from './electronic-documents.service';
import { ElectronicDocumentsController } from './electronic-documents.controller';
import { NubefactIntegrationModule } from '../../integrations/nubefact/nubefact.module';

@Module({
  imports: [
    NubefactIntegrationModule,
  ],
  controllers: [ElectronicDocumentsController],
  providers: [ElectronicDocumentsService],
  exports: [ElectronicDocumentsService]
})
export class ElectronicDocumentsModule { }