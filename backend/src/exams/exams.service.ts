import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { CreateExamDto } from './dto/create-exam.dto';
import { UpdateExamDto } from './dto/update-exam.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Exam } from '@/entities/exam.entity';
import { Repository } from 'typeorm';
import { QuestionQueryDto } from '@/utils/query.dto';
import type { Cache } from 'cache-manager';
import { CACHE_MANAGER } from '@nestjs/cache-manager';

@Injectable()
export class ExamsService {
  private listCacheKeys: Set<string> = new Set();
  constructor(
    @InjectRepository(Exam)
    private examsRepository: Repository<Exam>,
    @Inject(CACHE_MANAGER) private cacheManager: Cache
  ) { }

  private generateKey = (query: QuestionQueryDto) => {
    const { page = 1, size = 20, search,order = 'createdAt', direction = 'DESC' } = query
    if (search) return "";
    return `lists_exam_order=${order}_direction=${direction}_page=${page}_size=${size}`;
  }
  async create(createExamDto: CreateExamDto) {
    const { title, description } = createExamDto;
    const exam = this.examsRepository.create({
      title,
      description
    })
  
    const result= await this.examsRepository.save(exam);
    await this.clearExamListCache();
    return result;
  }

  async findAll(query: QuestionQueryDto) {
    const cacheKey = this.generateKey(query);
    if(cacheKey){
      let cached = await this.cacheManager.get<{
        data: Exam[];
        total: number;
        page: number;
        size: number;
        totalPages: number;
      }>(cacheKey);
  
      if (cached) {
       
        return cached;
      }
    }
    



    const { search, order, direction, page, size } = query;
    const qb = this.examsRepository.createQueryBuilder('exam');

    // search theo title và description
    if (search) {
      qb.where('exam.title LIKE :search OR exam.description LIKE :search', {
        search: `%${search}%`,
      });
    }

    // order by
    qb.orderBy(`exam.${order}`, direction.toUpperCase() as 'ASC' | 'DESC');

    // pagination
    qb.skip((page - 1) * size).take(size);

    // trả cả data + tổng số lượng
    const [data, total] = await qb.getManyAndCount();

    const result = {
      data,
      total,
      page,
      size,
      totalPages: Math.ceil(total / size),
    };
    if (cacheKey) {
      await this.cacheManager.set(cacheKey, result);
      this.listCacheKeys.add(cacheKey);
    }
   
    return result;
  }

  private async clearExamListCache() {
    for (const key of this.listCacheKeys) {
      await this.cacheManager.del(key);
    }
    this.listCacheKeys.clear();
  }
  async findOne(id: number) {
    return this.examsRepository.findOneBy({ id });
  }

  async update(id: number, updateExamDto: UpdateExamDto) {
    const exam = await this.findOne(id)
    if (!exam) {
      throw new BadRequestException(`Không tìm thấy đề có id là ${id}.`)
    }
    const updatedExam = this.examsRepository.merge(exam, updateExamDto);
    const result= await this.examsRepository.save(updatedExam);
    await this.clearExamListCache();
    return result;
  }

  async remove(id: number) {
    const exam = await this.findOne(id)
    if (!exam) {
      throw new BadRequestException(`Không tìm thấy đề có id là ${id}.`)
    }
    const result= await this.examsRepository.delete(id);
    await this.clearExamListCache();
    return result;
  }
}
