import { categoryCatalog } from '../domain/categories.js'
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common'
import { FinanceSnapshotService } from '../application/finance/finance-snapshot.service.js'
import { FinanceCollectionService } from '../application/finance/finance-collection.service.js'
import { PaymentService } from '../application/finance/payment.service.js'
import { AssetDto } from './dto/asset.dto.js'
import { FinanceSnapshotDto } from './dto/finance-snapshot.dto.js'
import { RecurrenceDto } from './dto/recurrence.dto.js'
import { TransactionDto } from './dto/transaction.dto.js'
import { type AuthenticatedRequest, FinanceGuard } from './finance.guard.js'

@Controller('api/v1/finance')
@UseGuards(FinanceGuard)
export class FinanceController {
  constructor(
    private readonly finance: FinanceSnapshotService,
    private readonly collections: FinanceCollectionService,
    private readonly payments: PaymentService,
  ) {}

  @Get()
  load(@Req() req: AuthenticatedRequest) {
    return this.finance.load(req.userId)
  }

  @Put()
  @HttpCode(204)
  save(@Req() req: AuthenticatedRequest, @Body() body: FinanceSnapshotDto) {
    return this.finance.save(req.userId, body)
  }

  @Get('categories')
  categories() {
    return categoryCatalog()
  }

  @Get('transactions')
  transactions(@Req() req: AuthenticatedRequest) {
    return this.collections.list(req.userId, 'transactions')
  }

  @Post('transactions')
  createTransactionDto(@Req() req: AuthenticatedRequest, @Body() body: TransactionDto) {
    return this.collections.change(req.userId, 'transactions', 'create', body.id, body)
  }

  @Put('transactions/:id')
  replaceTransactionDto(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: TransactionDto,
  ) {
    if (body.id !== id) throw new BadRequestException('Body ID must match URL')
    return this.collections.change(req.userId, 'transactions', 'replace', id, body)
  }

  @Delete('transactions/:id')
  deleteTransactionDto(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.collections.change(req.userId, 'transactions', 'delete', id)
  }

  @Get('rules')
  rules(@Req() req: AuthenticatedRequest) {
    return this.collections.list(req.userId, 'rules')
  }

  @Post('rules')
  createRecurrenceDto(@Req() req: AuthenticatedRequest, @Body() body: RecurrenceDto) {
    return this.collections.change(req.userId, 'rules', 'create', body.id, body)
  }

  @Put('rules/:id')
  replaceRecurrenceDto(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: RecurrenceDto,
  ) {
    if (body.id !== id) throw new BadRequestException('Body ID must match URL')
    return this.collections.change(req.userId, 'rules', 'replace', id, body)
  }

  @Delete('rules/:id')
  deleteRecurrenceDto(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.collections.change(req.userId, 'rules', 'delete', id)
  }

  @Get('assets')
  assets(@Req() req: AuthenticatedRequest) {
    return this.collections.list(req.userId, 'assets')
  }

  @Post('assets')
  createAssetDto(@Req() req: AuthenticatedRequest, @Body() body: AssetDto) {
    return this.collections.change(req.userId, 'assets', 'create', body.id, body)
  }

  @Put('assets/:id')
  replaceAssetDto(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() body: AssetDto,
  ) {
    if (body.id !== id) throw new BadRequestException('Body ID must match URL')
    return this.collections.change(req.userId, 'assets', 'replace', id, body)
  }

  @Delete('assets/:id')
  deleteAssetDto(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.collections.change(req.userId, 'assets', 'delete', id)
  }

  @Put('payments/:key')
  pay(@Req() req: AuthenticatedRequest, @Param('key') key: string) {
    if (!key.trim() || key.length > 250) throw new BadRequestException()
    return this.payments.setPaid(req.userId, key, true)
  }

  @Delete('payments/:key')
  unpay(@Req() req: AuthenticatedRequest, @Param('key') key: string) {
    if (!key.trim() || key.length > 250) throw new BadRequestException()
    return this.payments.setPaid(req.userId, key, false)
  }
}
