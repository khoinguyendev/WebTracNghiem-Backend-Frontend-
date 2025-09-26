import { Module } from '@nestjs/common';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { UsersModule } from '@/users/users.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '@/entities/user.entity';
import { AuthModule } from '@/auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { RolesGuard } from '@/auth/guard/roles.guard';
import { JwtAuthGuard } from '@/auth/guard/jwt-auth.guard';
import { Exam } from '@/entities/exam.entity';
import { Answer } from '@/entities/answer.entity';
import { Question } from '@/entities/question.entity';
import { ExamsModule } from '@/exams/exams.module';
import { QuestionsModule } from '@/questions/questions.module';
import { AnswersModule } from '@/answers/answers.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { CacheModule } from '@nestjs/cache-manager';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 15,
        },
      ],
    })
    ,
    CacheModule.register({
      isGlobal: true,
      max: 100,
    }),
    UsersModule,
    AuthModule,
    ExamsModule,
    QuestionsModule,
    AnswersModule,
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DATABASE_HOST,
      port: Number(process.env.DATABASE_PORT),
      username: process.env.DATABASE_USER,
      password: process.env.DATABASE_PASSWORD,
      database: process.env.DATABASE_NAME,
      entities: [User,Exam,Answer,Question],
      synchronize: Boolean(process.env.DATABASE_SYNC),
      charset: 'utf8mb4',

    }),

  ],
  controllers: [AppController],
  providers: [AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },

  ],
})
export class AppModule { }
