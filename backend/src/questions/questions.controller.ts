import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, Query } from '@nestjs/common';
import { QuestionsService } from './questions.service';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { Public } from '@/auth/decorator/public.decorator';
import { QuestionQueryDto } from '@/utils/query.dto';
import { Roles } from '@/auth/decorator/roles.decorator';
import { UserRole } from '@/entities/user.entity';

@Controller('questions')
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) { }

  @Roles(UserRole.ADMIN)
  @Post()
  create(@Body() createQuestionDto: CreateQuestionDto) {
    return this.questionsService.create(createQuestionDto);
  }
  @Roles(UserRole.ADMIN)
  @Get()
  findAll() {
    return this.questionsService.findAll();
  }

  @Public()
  @Get('exams/:examId')
  findByExam(@Param('examId', ParseIntPipe) examId: number, @Query() query: QuestionQueryDto,
  ) {
    return this.questionsService.findByExam(examId, query);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.questionsService.findOne(+id);
  }


  @Roles(UserRole.ADMIN)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateQuestionDto: UpdateQuestionDto) {
    return this.questionsService.update(id, updateQuestionDto);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.questionsService.remove(id);
  }
}
