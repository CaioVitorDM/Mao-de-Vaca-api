import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator'
import { CalendarDate, NamedDto } from './common.dto.js'

export class TransactionDto extends NamedDto {
  @CalendarDate()
  date!: string
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(999999999999.99)
  value!: number
  @IsIn(['Despesa', 'Receita'])
  kind!: 'Despesa' | 'Receita'
  @IsString()
  @MaxLength(200)
  category!: string
  @IsOptional()
  @IsString()
  @MaxLength(200)
  ruleId?: string
  @IsOptional()
  @IsString()
  @MaxLength(200)
  paymentKey?: string
}
