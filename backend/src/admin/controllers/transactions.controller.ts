import { Controller, Get, Query, UseGuards, Inject } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { UserRole } from '../../users/entities/user.entity';
import { AdminTransactionsService } from '../services/transactions.service';
import { GetTransactionsQueryDto, PaginatedTransactionsResponseDto } from '../dto/transactions.dto';

@ApiTags('Admin')
@ApiBearerAuth()
@Controller('admin/transactions')
export class AdminTransactionsController {
  constructor(private readonly transactionsService: AdminTransactionsService) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @ApiOperation({
    summary: 'Get paginated and filterable transaction list',
    description: 'Returns a ledger of all on-chain transactions with comprehensive filtering options. Requires ADMIN role or above.',
  })
  @ApiResponse({
    status: 200,
    description: 'List of transactions with pagination metadata',
    type: PaginatedTransactionsResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'User does not have required admin privileges',
  })
  async getTransactions(
    @Query() query: GetTransactionsQueryDto,
  ): Promise<PaginatedTransactionsResponseDto> {
    return this.transactionsService.getTransactions(query);
  }
}
