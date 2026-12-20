import { IsIn, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator'
import { CalendarDate, monthPattern, NamedDto } from './common.dto.js'

export class RecurrenceDto extends NamedDto {
  @IsIn(['Despesa', 'Receita'])
  kind!: 'Despesa' | 'Receita'
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(999999999999.99)
  value!: number
  @IsString()
  @MaxLength(200)
  category!: string
  @CalendarDate()
  start!: string
  @IsOptional()
  @IsString()
  @MaxLength(200)
  series?: string
  @IsOptional()
  @Matches(monthPattern)
  until?: string
}
