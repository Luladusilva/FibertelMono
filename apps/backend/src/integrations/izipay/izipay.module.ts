import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { IzipayService } from './izipay.service';
import { izipayConfig } from './izipay.config';

@Module({
  imports: [ConfigModule.forFeature(izipayConfig)],
  providers: [IzipayService],
  exports: [IzipayService],
})
export class IzipayIntegrationModule {}