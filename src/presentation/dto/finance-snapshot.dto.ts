import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator'
import { AssetDto } from './asset.dto.js'
import { ContributionDto } from './contribution.dto.js'
import { PortfolioValuationDto } from './portfolio-valuation.dto.js'
import { RecurrenceDto } from './recurrence.dto.js'
import { TransactionDto } from './transaction.dto.js'

export class FinanceSnapshotDto {
  @IsArray()
  @ArrayMaxSize(2000)
  @ArrayUnique((x: TransactionDto) => x?.id)
  @ValidateNested({ each: true })
  @Type(() => TransactionDto)
  transactions!: TransactionDto[]
  @IsArray()
  @ArrayMaxSize(1000)
  @ArrayUnique((x: RecurrenceDto) => x?.id)
  @ValidateNested({ each: true })
  @Type(() => RecurrenceDto)
  rules!: RecurrenceDto[]
  @IsArray()
  @ArrayMaxSize(1000)
  @ArrayUnique((x: AssetDto) => x?.id)
  @ValidateNested({ each: true })
  @Type(() => AssetDto)
  assets!: AssetDto[]
  @IsArray()
  @ArrayMaxSize(5000)
  @ArrayUnique()
  @IsString({ each: true })
  @MaxLength(250, { each: true })
  paid!: string[]
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10000)
  @ArrayUnique((x: ContributionDto) => x?.id)
  @ValidateNested({ each: true })
  @Type(() => ContributionDto)
  contributions?: ContributionDto[]
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1200)
  @ArrayUnique((x: PortfolioValuationDto) => x?.month)
  @ValidateNested({ each: true })
  @Type(() => PortfolioValuationDto)
  valuations?: PortfolioValuationDto[]
}
