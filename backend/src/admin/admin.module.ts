import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from './entities/transaction.entity';
import { AdminTransactionsService } from './services/transactions.service';
import { AdminTransactionsController } from './controllers/transactions.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Transaction])],
  providers: [AdminTransactionsService],
  controllers: [AdminTransactionsController],
  exports: [AdminTransactionsService], // Export service for use by other modules
})
export class AdminModule {}
