import { IsNumber, IsString, Matches, Max, MaxLength, Min } from 'class-validator'
import { CalendarDate } from './common.dto.js'

export class ContributionDto {
  @IsString()
  @MaxLength(200)
  @Matches(/\S/)
  id!: string
  @IsString()
  @MaxLength(200)
  @Matches(/\S/)
  assetId!: string
  @CalendarDate()
  date!: string
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(999999999999.99)
  amount!: number
}
