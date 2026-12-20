import { Type } from 'class-transformer'
import { ArrayMaxSize, ArrayUnique, IsArray, IsIn, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateBy, ValidateNested } from 'class-validator'

const datePattern = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/
function CalendarDate() {
  return ValidateBy({
    name: 'calendarDate',
    validator: { validate: (value: unknown) => {
      if (typeof value !== 'string' || !datePattern.test(value) || value.startsWith('0000')) return false
      const date = new Date(value + 'T00:00:00Z')
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    } },
  })
}
class NamedDto {
  @IsString() @MaxLength(200) @Matches(/\S/) id!: string
  @IsString() @MaxLength(200) @Matches(/\S/) name!: string
}
export class TransactionDto extends NamedDto {
  @CalendarDate() date!: string
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(999999999999.99) value!: number
  @IsIn(['Despesa', 'Receita']) kind!: 'Despesa' | 'Receita'
  @IsString() @MaxLength(200) category!: string
  @IsOptional() @IsString() @MaxLength(200) ruleId?: string
  @IsOptional() @IsString() @MaxLength(200) paymentKey?: string
}
export class RecurrenceDto extends NamedDto {
  @IsIn(['Despesa', 'Receita']) kind!: 'Despesa' | 'Receita'
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(999999999999.99) value!: number
  @IsString() @MaxLength(200) category!: string
  @CalendarDate() start!: string
  @IsOptional() @IsString() @MaxLength(200) series?: string
  @IsOptional() @Matches(monthPattern) until?: string
}
export class AssetDto extends NamedDto {
  @IsString() @MaxLength(200) ticker!: string
  @IsString() @MaxLength(200) type!: string
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(999999999999.99) invested!: number
}
export class FinanceSnapshotDto {
  @IsArray() @ArrayMaxSize(2000) @ArrayUnique((x: TransactionDto) => x?.id) @ValidateNested({ each: true }) @Type(() => TransactionDto)
  transactions!: TransactionDto[]
  @IsArray() @ArrayMaxSize(1000) @ArrayUnique((x: RecurrenceDto) => x?.id) @ValidateNested({ each: true }) @Type(() => RecurrenceDto)
  rules!: RecurrenceDto[]
  @IsArray() @ArrayMaxSize(1000) @ArrayUnique((x: AssetDto) => x?.id) @ValidateNested({ each: true }) @Type(() => AssetDto)
  assets!: AssetDto[]
  @IsArray() @ArrayMaxSize(5000) @ArrayUnique() @IsString({ each: true }) @MaxLength(250, { each: true })
  paid!: string[]
}
