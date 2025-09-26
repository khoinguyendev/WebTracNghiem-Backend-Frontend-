import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class QuestionQueryDto {
  @IsOptional()
  @IsString()
  search?: string; // tìm theo content hoặc description

  @IsOptional()
  @IsString()
  @IsIn(['orderIndex', 'createdAt', 'updatedAt', 'content'])
  order: string = 'createdAt'; // field để sắp xếp

  @IsOptional()
  @IsIn(['ASC', 'DESC', 'asc', 'desc'])
  direction: 'ASC' | 'DESC' | 'asc' | 'desc' = 'DESC'; // chiều sắp xếp
  @IsOptional()

  @IsOptional()
  @IsInt()
  @Min(1, { message: 'page phải lớn hơn 0' })

  page: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1, { message: 'size phải lớn hơn 0' })
  size: number=30;
}
