import { IsEnum, IsOptional, IsUUID, IsNumber, IsString, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { TransactionType, TransactionStatus, ChainId } from '../entities/transaction.entity';
import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';

export class GetTransactionsQueryDto {
  @ApiPropertyOptional({ description: 'Page number', example: 1 })
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', example: 20 })
  @IsOptional()
  @Type(() => Number)
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({ enum: TransactionType, description: 'Filter by transaction type' })
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;

  @ApiPropertyOptional({ enum: TransactionStatus, description: 'Filter by transaction status' })
  @IsOptional()
  @IsEnum(TransactionStatus)
  status?: TransactionStatus;

  @ApiPropertyOptional({ description: 'Filter by sender or receiver user ID' })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional({ description: 'Filter by sender user ID' })
  @IsOptional()
  @IsUUID()
  fromUserId?: string;

  @ApiPropertyOptional({ description: 'Filter by receiver user ID' })
  @IsOptional()
  @IsUUID()
  toUserId?: string;

  @ApiPropertyOptional({ description: 'Minimum amount', example: 0 })
  @IsOptional()
  @Type(() => Number)
  @Min(0)
  minAmount?: number;

  @ApiPropertyOptional({ description: 'Maximum amount', example: 10000 })
  @IsOptional()
  @Type(() => Number)
  @Min(0)
  maxAmount?: number;

  @ApiPropertyOptional({ description: 'Start date (ISO format)', example: '2024-01-01' })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date (ISO format)', example: '2024-12-31' })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiPropertyOptional({ enum: ChainId, description: 'Filter by blockchain' })
  @IsOptional()
  @IsEnum(ChainId)
  chainId?: ChainId;

  @ApiPropertyOptional({ description: 'Sort field', example: 'createdAt' })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ description: 'Sort order', example: 'DESC' })
  @IsOptional()
  @IsString()
  sortOrder?: 'ASC' | 'DESC' = 'DESC';
}

export class TransactionResponseDto {
  @ApiProperty({ description: 'Transaction ID' })
  id: string;

  @ApiProperty({ enum: TransactionType, description: 'Transaction type' })
  type: TransactionType;

  @ApiProperty({ enum: TransactionStatus, description: 'Transaction status' })
  status: TransactionStatus;

  @ApiProperty({ description: 'Sender user ID', nullable: true })
  fromUserId?: string;

  @ApiProperty({ description: 'Sender username', nullable: true })
  fromUserName?: string;

  @ApiProperty({ description: 'Receiver user ID', nullable: true })
  toUserId?: string;

  @ApiProperty({ description: 'Receiver username', nullable: true })
  toUserName?: string;

  @ApiProperty({ description: 'Transaction amount', example: '100.0000000' })
  amount: string;

  @ApiProperty({ description: 'Platform fee', example: '2.5000000' })
  platformFee: string;

  @ApiProperty({ description: 'Net amount to receiver', example: '97.5000000' })
  netAmount: string;

  @ApiProperty({ enum: ChainId, description: 'Blockchain network' })
  chain: ChainId;

  @ApiProperty({ description: 'Transaction hash' })
  txHash: string;

  @ApiProperty({ description: 'Block number', nullable: true })
  blockNumber?: string;

  @ApiProperty({ description: 'Confirmation timestamp', nullable: true })
  confirmedAt?: Date;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;
}

export class PaginatedTransactionsResponseDto {
  @ApiProperty({ description: 'List of transactions', type: [TransactionResponseDto] })
  data: TransactionResponseDto[];

  @ApiProperty({ description: 'Total items count' })
  total: number;

  @ApiProperty({ description: 'Total pages' })
  pages: number;

  @ApiProperty({ description: 'Current page' })
  currentPage: number;

  @ApiProperty({ description: 'Per page limit' })
  perPage: number;
}
