import { Module } from '@nestjs/common';
import { PlansService } from './plans.service';
import { PlansController } from './plans.controller';
import { SupabaseModule } from '../../supabase.module';
import { UispIntegrationModule } from '../../integrations/uisp/uisp.module';


@Module({
  imports: [
    SupabaseModule,
    UispIntegrationModule, 
  ],
  controllers: [PlansController],
  providers: [PlansService],
})
export class PlansModule { }
