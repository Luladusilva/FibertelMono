import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'; 
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Configuración de CORS corregida
  app.enableCors({
    origin: [
      'http://localhost:5173', // Frontend Cliente
      'http://localhost:5174', // Frontend Admin (ESTE FALTABA)
      'http://127.0.0.1:5174', // Por si el navegador usa IP
      'http://192.168.100.20:8081',      // Tu PC servida por Expo
      'http://192.168.100.20:3000',
      /\.expo\.dev$/,                   // Permite túneles de Expo Go
      /exp:\/\/.*/,                       // Permite túneles de Expo Go
    ],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // Validación de DTOs
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // Swagger y Puerto
  const config = new DocumentBuilder()
    .setTitle('CERLUM API')
    .setDescription('Sistema de Gestión para Fibertel')
    .setVersion('1.0')
    .addBearerAuth() 
    .build();
  
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
bootstrap();