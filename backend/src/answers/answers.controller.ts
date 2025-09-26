import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, Put } from '@nestjs/common';
import { AnswersService } from './answers.service';
import { CreateAnswerDto, ReplaceAnswersDto } from './dto/create-answer.dto';
import { UpdateAnswerDto } from './dto/update-answer.dto';
import { Roles } from '@/auth/decorator/roles.decorator';
import { UserRole } from '@/entities/user.entity';
import { Public } from '@/auth/decorator/public.decorator';

@Controller('answers')
export class AnswersController {
  constructor(private readonly answersService: AnswersService) { }

  @Roles(UserRole.ADMIN)
  @Post()
  create(@Body() createAnswerDto: CreateAnswerDto) {
    return this.answersService.create(createAnswerDto);
  }

  @Public()
  @Get()
  findAll() {
    return this.answersService.findAll();
  }

  @Public()
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.answersService.findOne(+id);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateAnswerDto: UpdateAnswerDto) {
    return this.answersService.update(id, updateAnswerDto);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.answersService.remove(+id);
  }

  @Roles(UserRole.ADMIN)
  @Put('question-id/:id/replace')
  async replaceByQuestionId(@Param('id', ParseIntPipe) id: number, @Body() dto: ReplaceAnswersDto,
  ) {
    return this.answersService.replaceByQuestionId(id, dto.answers);
  }
}
