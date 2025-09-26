import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { CreateQuestionDto } from './dto/create-question.dto';
import { UpdateQuestionDto } from './dto/update-question.dto';
import { Question } from '@/entities/question.entity';
import { EntityManager, IsNull, Like, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Answer } from '@/entities/answer.entity';
import { ExamsService } from '@/exams/exams.service';
import { QuestionQueryDto } from '@/utils/query.dto';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';

@Injectable()
export class QuestionsService {
  public listCacheKeys: Set<string> = new Set();

  constructor(
    @InjectRepository(Question)
    private questionsRepository: Repository<Question>,
    private readonly examsService:ExamsService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache

  ) { }
  private generateKey = (examId:number,query: QuestionQueryDto) => {
    const {order = 'createdAt', direction = 'DESC',search } = query
    if (search) return "";
    return `examid:${examId}:lists_question_order=${order}_direction=${direction}`;
  }
  async create(createQuestionDto: CreateQuestionDto) {
    const { examId } = createQuestionDto;
  
    // kiểm tra exam tồn tại
    const exam = await this.examsService.findOne(examId);
    if (!exam) {
      throw new BadRequestException(`Không tìm thấy đề với id ${examId}`);
    }
  
    return this.questionsRepository.manager.transaction(async (manager) => {
      return this.createQuestionWithRelations(manager, createQuestionDto, null, examId);
    });
  } 
  private async createQuestionWithRelations(
    manager: EntityManager,
    dto: CreateQuestionDto,
    parentId: number | null,
    examId: number,
  ): Promise<Question> {
    const { content, type, description, orderIndex, contentType, answers, children } = dto;
  
    // tạo question
    const question = manager.create(Question, {
      content,
      exam: { id: examId },
      type,
      orderIndex,
      description,
      contentType,
      parent: parentId ? { id: parentId } : null,
    });
  
    const savedQuestion = await manager.save(question);
  
    // tạo answers
    if (answers?.length) {
      const arrayAnswers = answers.map((a) =>
        manager.create(Answer, {
          question: { id: savedQuestion.id },
          content: a.content,
          matchKey: a.matchKey,
          isCorrect: a.isCorrect,
        }),
      );
      await manager.save(arrayAnswers);
      savedQuestion.answers = arrayAnswers;
    }
  
    // tạo children (đệ quy)
    if (children?.length) {
      const childQuestions: Question[] = [];
      for (const childDto of children) {
        const child = await this.createQuestionWithRelations(
          manager,
          childDto,
          savedQuestion.id,
          examId,
        );
        childQuestions.push(child);
      }
      savedQuestion.children = childQuestions;
    }
    await this.clearQuestionByExamIdListCache(savedQuestion.exam.id);
    return savedQuestion;
  }

  async findAll() {
    return this.questionsRepository.find({
      relations: ['children'],
      loadRelationIds: {
        relations: ['parent'],
      },
    });
  }

  async findByExam(examId: number, query: QuestionQueryDto) {
    const cacheKey = this.generateKey(examId,query);
    if(cacheKey){
      let cached = await this.cacheManager.get<Question[]>(cacheKey);
      if (cached) {
        console.log(this.listCacheKeys)
        return cached;
      }
    }
    const { order, direction, search } = query;
  
    const where: any = {
      exam: { id: examId },
      parent: IsNull(),
    };
  
    if (search) {
      // tìm theo content hoặc description
      where.content = Like(`%${search}%`);
      // nếu muốn OR với description thì phải dùng QueryBuilder thay vì find()
    }
  
    const result= this.questionsRepository.find({
      where,
      relations: ['children', 'children.answers', 'answers'],
      loadRelationIds: {
        relations: ['parent'],
      },
      order: { [order]: (direction as 'ASC' | 'DESC') ?? 'ASC' },
    });
    if(cacheKey){
      await this.cacheManager.set(cacheKey, result);
      this.listCacheKeys.add(cacheKey);
    }
    return result;

  }
  public async clearQuestionByExamIdListCache(examId: number) {
    for (const key of this.listCacheKeys) {
      if (key.startsWith(`examid:${examId}:`)) {
        await this.cacheManager.del(key);
        this.listCacheKeys.delete(key); // xóa luôn trong set
      }
    }
  }

  async findOne(id: number) {
    return await this.questionsRepository.findOne({
      where: { id },
      relations:['exam']
    });

  }

 
  async update(id: number, updateQuestionDto: UpdateQuestionDto) {
    const question = await this.findOne(id);
    if (!question) {
      throw new BadRequestException(`Không tìm thấy câu hỏi có id là ${id}.`);
    }
  
    // chuyển parentId (number) thành object { id }
    const { parent, ...rest } = updateQuestionDto;
    const updatedQuestion = this.questionsRepository.merge(question, {
      ...rest,
      parent: parent ? { id: parent } : question.parent,
      children:[],
    });
  
    const result= await this.questionsRepository.save(updatedQuestion);

    await this.clearQuestionByExamIdListCache(question.exam.id);
    return result;

  }
  
  async remove(id: number) {
    const question = await this.findOne(id)
    if (!question) {
      throw new BadRequestException(`Không tìm thấy câu hỏi có id là ${id}.`)
    }
    const result= await this.questionsRepository.delete(id);
    await this.clearQuestionByExamIdListCache(question.exam.id);
    return result;
  }
}
