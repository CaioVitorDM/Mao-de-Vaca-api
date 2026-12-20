import { IsNumber, IsString, Max, MaxLength, Min } from 'class-validator'
import { NamedDto } from './common.dto.js'

export class AssetDto extends NamedDto {
  @IsString()
  @MaxLength(200)
  ticker!: string
  @IsString()
  @MaxLength(200)
  type!: string
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(999999999999.99)
  invested!: number
}
