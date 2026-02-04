// src/modules/tasks/tasks.module.ts
import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { InvoicesModule } from '../invoices/invoices.module';
import { UispIntegrationModule } from '../../integrations/uisp/uisp.module';
import { NotificationModule } from '../../integrations/notifications/notifications.module';
import { IzipayIntegrationModule } from '../../integrations/izipay/izipay.module';
import { PaymentsModule } from '../payments/payments.module';

@Module({
    imports: [
        PaymentsModule,
        InvoicesModule,
        UispIntegrationModule,
        NotificationModule,
        IzipayIntegrationModule,
    ],
    providers: [TasksService],
})
export class TasksModule { }