import { IsNumber, Matches, Max, Min } from 'class-validator'
import { monthPattern } from './common.dto.js'

export class PortfolioValuationDto {
  @Matches(monthPattern)
  month!: string
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999999999.99)
  value!: number
}
