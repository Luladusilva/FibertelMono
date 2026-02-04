import { Controller, Get} from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('test-db')
  getTest() {
    return this.appService.testConnection();
  }

  @Get('health')
  health() {
    return { status: 'ok', service: 'cerlum-backend' };
    }
  }
