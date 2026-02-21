import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder, Between, In } from 'typeorm';
import { Transaction, TransactionType, TransactionStatus, ChainId } from '../entities/transaction.entity';
import { GetTransactionsQueryDto, TransactionResponseDto, PaginatedTransactionsResponseDto } from '../dto/transactions.dto';

@Injectable()
export class AdminTransactionsService {
  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
  ) {}

  async getTransactions(
    query: GetTransactionsQueryDto,
  ): Promise<PaginatedTransactionsResponseDto> {
    try {
      const page = query.page || 1;
      const limit = Math.min(query.limit || 20, 100); // Max 100 per page
      const skip = (page - 1) * limit;

      let queryBuilder = this.transactionRepository
        .createQueryBuilder('transaction')
        .leftJoinAndSelect('transaction.fromUser', 'fromUser')
        .leftJoinAndSelect('transaction.toUser', 'toUser');

      // Apply filters
      queryBuilder = this.applyFilters(queryBuilder, query);

      // Apply sorting
      const sortBy = query.sortBy || 'createdAt';
      const sortOrder = query.sortOrder || 'DESC';
      const validSortFields = ['createdAt', 'amount', 'type', 'status', 'txHash'];
      
      if (validSortFields.includes(sortBy)) {
        queryBuilder = queryBuilder.orderBy(`transaction.${sortBy}`, sortOrder as 'ASC' | 'DESC');
      } else {
        queryBuilder = queryBuilder.orderBy('transaction.createdAt', 'DESC');
      }

      // Get total count
      const total = await queryBuilder.getCount();

      // Apply pagination
      queryBuilder = queryBuilder.skip(skip).take(limit);

      const transactions = await queryBuilder.getMany();

      const data = transactions.map(txn => this.mapToResponseDto(txn));

      const pages = Math.ceil(total / limit);

      return {
        data,
        total,
        pages,
        currentPage: page,
        perPage: limit,
      };
    } catch (error) {
      throw new InternalServerErrorException(
        `Failed to fetch transactions: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  private applyFilters(
    queryBuilder: SelectQueryBuilder<Transaction>,
    query: GetTransactionsQueryDto,
  ): SelectQueryBuilder<Transaction> {
    // Filter by type
    if (query.type) {
      queryBuilder = queryBuilder.andWhere('transaction.type = :type', { type: query.type });
    }

    // Filter by status
    if (query.status) {
      queryBuilder = queryBuilder.andWhere('transaction.status = :status', { status: query.status });
    }

    // Filter by userId (sender or receiver)
    if (query.userId) {
      queryBuilder = queryBuilder.andWhere(
        '(transaction.fromUserId = :userId OR transaction.toUserId = :userId)',
        { userId: query.userId },
      );
    } else {
      // Filter by specific sender or receiver
      if (query.fromUserId) {
        queryBuilder = queryBuilder.andWhere('transaction.fromUserId = :fromUserId', {
          fromUserId: query.fromUserId,
        });
      }

      if (query.toUserId) {
        queryBuilder = queryBuilder.andWhere('transaction.toUserId = :toUserId', {
          toUserId: query.toUserId,
        });
      }
    }

    // Filter by amount range
    if (query.minAmount !== undefined || query.maxAmount !== undefined) {
      if (query.minAmount !== undefined && query.maxAmount !== undefined) {
        queryBuilder = queryBuilder.andWhere('CAST(transaction.amount AS NUMERIC) BETWEEN :minAmount AND :maxAmount', {
          minAmount: query.minAmount,
          maxAmount: query.maxAmount,
        });
      } else if (query.minAmount !== undefined) {
        queryBuilder = queryBuilder.andWhere('CAST(transaction.amount AS NUMERIC) >= :minAmount', {
          minAmount: query.minAmount,
        });
      } else if (query.maxAmount !== undefined) {
        queryBuilder = queryBuilder.andWhere('CAST(transaction.amount AS NUMERIC) <= :maxAmount', {
          maxAmount: query.maxAmount,
        });
      }
    }

    // Filter by date range
    if (query.startDate || query.endDate) {
      const filters: any = {};
      let dateFilter = '';

      if (query.startDate && query.endDate) {
        const startDate = new Date(query.startDate);
        const endDate = new Date(query.endDate);
        endDate.setHours(23, 59, 59, 999); // Include entire end date
        dateFilter = 'transaction.createdAt BETWEEN :startDate AND :endDate';
        filters.startDate = startDate;
        filters.endDate = endDate;
      } else if (query.startDate) {
        const startDate = new Date(query.startDate);
        dateFilter = 'transaction.createdAt >= :startDate';
        filters.startDate = startDate;
      } else if (query.endDate) {
        const endDate = new Date(query.endDate);
        endDate.setHours(23, 59, 59, 999);
        dateFilter = 'transaction.createdAt <= :endDate';
        filters.endDate = endDate;
      }

      queryBuilder = queryBuilder.andWhere(dateFilter, filters);
    }

    // Filter by chain
    if (query.chainId) {
      queryBuilder = queryBuilder.andWhere('transaction.chain = :chainId', { chainId: query.chainId });
    }

    return queryBuilder;
  }

  private mapToResponseDto(transaction: Transaction): TransactionResponseDto {
    return {
      id: transaction.id,
      type: transaction.type,
      status: transaction.status,
      fromUserId: transaction.fromUserId,
      fromUserName: transaction.fromUser?.username,
      toUserId: transaction.toUserId,
      toUserName: transaction.toUser?.username,
      amount: transaction.amount,
      platformFee: transaction.platformFee,
      netAmount: transaction.netAmount,
      chain: transaction.chain,
      txHash: transaction.txHash,
      blockNumber: transaction.blockNumber?.toString(),
      confirmedAt: transaction.confirmedAt,
      createdAt: transaction.createdAt,
    };
  }

  /**
   * Create or update a transaction record
   * This should be called by other modules when transactions occur
   */
  async recordTransaction(data: {
    type: TransactionType;
    fromUserId?: string;
    toUserId?: string;
    amount: string;
    platformFee?: string;
    netAmount: string;
    chain: ChainId;
    txHash: string;
    status?: TransactionStatus;
    blockNumber?: bigint;
    metadata?: any;
  }): Promise<Transaction> {
    try {
      const transaction = this.transactionRepository.create({
        type: data.type,
        fromUserId: data.fromUserId,
        toUserId: data.toUserId,
        amount: data.amount,
        platformFee: data.platformFee || '0',
        netAmount: data.netAmount,
        chain: data.chain,
        txHash: data.txHash,
        status: data.status || TransactionStatus.PENDING,
        blockNumber: data.blockNumber,
        metadata: data.metadata,
      });

      return await this.transactionRepository.save(transaction);
    } catch (error) {
      throw new InternalServerErrorException(
        `Failed to record transaction: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }

  /**
   * Update transaction status (e.g., when confirmed on chain)
   */
  async updateTransactionStatus(
    txHash: string,
    status: TransactionStatus,
    blockNumber?: bigint,
  ): Promise<Transaction> {
    try {
      const transaction = await this.transactionRepository.findOne({
        where: { txHash },
      });

      if (!transaction) {
        throw new InternalServerErrorException(`Transaction with hash ${txHash} not found`);
      }

      transaction.status = status;
      if (status === TransactionStatus.CONFIRMED && blockNumber) {
        transaction.blockNumber = blockNumber;
        transaction.confirmedAt = new Date();
      }

      return await this.transactionRepository.save(transaction);
    } catch (error) {
      throw new InternalServerErrorException(
        `Failed to update transaction status: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
