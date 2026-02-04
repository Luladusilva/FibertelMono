import { Module } from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CustomersController } from './customers.controller';

import { UispIntegrationModule } from '../../integrations/uisp/uisp.module';

@Module({
  imports: [
    UispIntegrationModule,
  ],
  controllers: [CustomersController],
  providers: [CustomersService],
  exports: [CustomersService]
})
export class CustomersModule { }