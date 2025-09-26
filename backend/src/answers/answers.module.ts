import { forwardRef, Module } from '@nestjs/common';
import { AnswersService } from './answers.service';
import { AnswersController } from './answers.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Answer } from '@/entities/answer.entity';
import { QuestionsModule } from '@/questions/questions.module';

@Module({
  imports:[TypeOrmModule.forFeature([Answer]),forwardRef(() => QuestionsModule)],
  controllers: [AnswersController],
  providers: [AnswersService],
  exports:[AnswersService]
})
export class AnswersModule {}
