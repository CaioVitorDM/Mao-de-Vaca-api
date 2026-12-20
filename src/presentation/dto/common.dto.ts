import { IsString, Matches, MaxLength, ValidateBy } from 'class-validator'
const datePattern = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
export const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/
export function CalendarDate() {
  return ValidateBy({
    name: 'calendarDate',
    validator: {
      validate: (value: unknown) => {
        if (typeof value !== 'string' || !datePattern.test(value) || value.startsWith('0000'))
          return false
        const date = new Date(value + 'T00:00:00Z')
        return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
      },
    },
  })
}
export class NamedDto {
  @IsString()
  @MaxLength(200)
  @Matches(/\S/)
  id!: string
  @IsString()
  @MaxLength(200)
  @Matches(/\S/)
  name!: string
}
