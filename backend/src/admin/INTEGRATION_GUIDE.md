# Admin Transactions Ledger - Integration Guide

## Overview
The Admin Transactions Ledger system provides a comprehensive, auditable record of all on-chain transactions flowing through the platform. This document explains how to integrate transaction recording into your modules.

## API Endpoint

### Get Transactions Ledger
```
GET /admin/transactions
```

**Authentication**: Requires JWT token with ADMIN or SUPER_ADMIN role

**Query Parameters**:
- `page` (number, default: 1) - Pagination page number
- `limit` (number, default: 20, max: 100) - Items per page
- `type` (enum) - Filter by transaction type:
  - `tip` - Tip transactions
  - `room_entry` - Room entry fees
  - `p2p_transfer` - Peer-to-peer transfers
  - `withdrawal` - Withdrawals
  - `refund` - Refunds
- `status` (enum) - Filter by transaction status:
  - `pending` - Not yet confirmed on chain
  - `confirmed` - Confirmed on blockchain
  - `failed` - Transaction failed
- `userId` (UUID) - Filter transactions where user is sender OR receiver
- `fromUserId` (UUID) - Filter by sender user ID
- `toUserId` (UUID) - Filter by receiver user ID
- `minAmount` (number) - Minimum transaction amount
- `maxAmount` (number) - Maximum transaction amount
- `startDate` (ISO string) - Filter transactions from this date
- `endDate` (ISO string) - Filter transactions until this date
- `chainId` (enum) - Filter by blockchain:
  - `stellar` - Stellar network
  - `bnb` - Binance Smart Chain
  - `celo` - Celo network
  - `base` - Base network
- `sortBy` (string, default: 'createdAt') - Sort field (createdAt, amount, type, status, txHash)
- `sortOrder` (string, default: 'DESC') - Sort order (ASC or DESC)

**Response**:
```json
{
  "data": [
    {
      "id": "uuid",
      "type": "tip",
      "status": "confirmed",
      "fromUserId": "uuid",
      "fromUserName": "john_doe",
      "toUserId": "uuid",
      "toUserName": "jane_doe",
      "amount": "100.0000000",
      "platformFee": "2.5000000",
      "netAmount": "97.5000000",
      "chain": "stellar",
      "txHash": "hash...",
      "blockNumber": "123456",
      "confirmedAt": "2024-01-15T10:30:00Z",
      "createdAt": "2024-01-15T10:25:00Z"
    }
  ],
  "total": 150,
  "pages": 8,
  "currentPage": 1,
  "perPage": 20
}
```

## Integration in Your Module

### Step 1: Import the Admin Module
In your module file (e.g., `tips.module.ts`):

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminModule } from '../admin/admin.module';
import { TipsService } from './tips.service';
import { TipsController } from './tips.controller';
import { Tip } from './entities/tip.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Tip]),
    AdminModule, // Add this
  ],
  providers: [TipsService],
  controllers: [TipsController],
})
export class TipsModule {}
```

### Step 2: Inject the Service
In your service (e.g., `tips.service.ts`):

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminTransactionsService } from '../admin/services/transactions.service';
import { TransactionType, ChainId } from '../admin/entities/transaction.entity';
import { Tip } from './entities/tip.entity';

@Injectable()
export class TipsService {
  constructor(
    @InjectRepository(Tip)
    private tipRepository: Repository<Tip>,
    private adminTransactionsService: AdminTransactionsService,
  ) {}

  async createTip(senderId: string, receiverId: string, amount: string): Promise<Tip> {
    // Create your tip record
    const tip = this.tipRepository.create({
      senderId,
      receiverId,
      amount,
      txId: txHash,
    });
    
    const savedTip = await this.tipRepository.save(tip);

    // Record the transaction in the admin ledger
    const platformFee = (parseFloat(amount) * 0.025).toString(); // 2.5% fee
    const netAmount = (parseFloat(amount) - parseFloat(platformFee)).toString();

    await this.adminTransactionsService.recordTransaction({
      type: TransactionType.TIP,
      fromUserId: senderId,
      toUserId: receiverId,
      amount: amount,
      platformFee: platformFee,
      netAmount: netAmount,
      chain: ChainId.STELLAR, // or BNB, CELO, BASE
      txHash: txHash, // The Stellar transaction hash
      status: TransactionStatus.PENDING, // Will be updated when confirmed
      metadata: {
        tipId: savedTip.id,
        // Add any other relevant data
      },
    });

    return savedTip;
  }

  async confirmTip(txHash: string, blockNumber: bigint): Promise<void> {
    // When the transaction is confirmed on-chain
    await this.adminTransactionsService.updateTransactionStatus(
      txHash,
      TransactionStatus.CONFIRMED,
      blockNumber,
    );
  }
}
```

### Step 3: Record Different Transaction Types

```typescript
// Tips
await this.adminTransactionsService.recordTransaction({
  type: TransactionType.TIP,
  fromUserId: senderId,
  toUserId: receiverId,
  amount,
  platformFee,
  netAmount,
  chain: ChainId.STELLAR,
  txHash,
});

// Room Entry Fees
await this.adminTransactionsService.recordTransaction({
  type: TransactionType.ROOM_ENTRY,
  fromUserId: userId,
  toUserId: null, // Could be the room creator or platform
  amount,
  platformFee: '0',
  netAmount: amount,
  chain: ChainId.STELLAR,
  txHash,
  metadata: {
    roomId: roomId,
    reason: 'Room entry fee',
  },
});

// P2P Transfers
await this.adminTransactionsService.recordTransaction({
  type: TransactionType.P2P_TRANSFER,
  fromUserId: senderId,
  toUserId: receiverId,
  amount,
  platformFee,
  netAmount,
  chain: ChainId.STELLAR,
  txHash,
});

// Withdrawals
await this.adminTransactionsService.recordTransaction({
  type: TransactionType.WITHDRAWAL,
  fromUserId: userId,
  toUserId: null,
  amount,
  platformFee,
  netAmount,
  chain: ChainId.STELLAR,
  txHash,
  metadata: {
    walletAddress: destinationAddress,
    bank: 'stripe', // or other provider
  },
});

// Refunds
await this.adminTransactionsService.recordTransaction({
  type: TransactionType.REFUND,
  fromUserId: refundedBy,
  toUserId: refundedTo,
  amount,
  platformFee: '0',
  netAmount: amount,
  chain: ChainId.STELLAR,
  txHash,
  metadata: {
    originalTxHash: originalTransactionHash,
    reason: 'Refund for canceled order',
  },
});
```

## User Role Management

Add role support to your user registration/management:

```typescript
import { UserRole } from '../users/entities/user.entity';

// When creating a user
const user = new User();
user.username = username;
user.email = email;
user.role = UserRole.USER; // Default role

// When promoting to admin
user.role = UserRole.ADMIN;
await userRepository.save(user);
```

## Usage Examples

### Get all pending transactions
```
GET /admin/transactions?status=pending
```

### Get transactions for a specific user (sender or receiver)
```
GET /admin/transactions?userId=abc123&sortBy=createdAt&sortOrder=DESC
```

### Get tips between dates with amount range
```
GET /admin/transactions?type=tip&startDate=2024-01-01&endDate=2024-01-31&minAmount=10&maxAmount=1000&sortBy=amount&sortOrder=DESC
```

### Get all Stellar network transactions, confirmed
```
GET /admin/transactions?chainId=stellar&status=confirmed&page=1&limit=50
```

### Get refunds for a specific user
```
GET /admin/transactions?type=refund&userId=abc123
```

### Get transactions with pagination
```
GET /admin/transactions?page=2&limit=25
```

## Database Schema

The transactions table:
- `id` (UUID) - Primary key
- `type` (ENUM) - transaction type
- `status` (ENUM) - transaction status
- `fromUserId` (UUID, nullable) - Sender
- `toUserId` (UUID, nullable) - Receiver
- `amount` (DECIMAL) - Transaction amount
- `platformFee` (DECIMAL) - Platform fee
- `netAmount` (DECIMAL) - Amount after fees
- `chain` (ENUM) - Blockchain network
- `txHash` (VARCHAR) - Transaction hash (unique)
- `blockNumber` (BIGINT, nullable) - Block number when confirmed
- `confirmedAt` (TIMESTAMP, nullable) - Confirmation timestamp
- `metadata` (JSONB, nullable) - Additional data
- `createdAt` (TIMESTAMP) - Creation time

## Indexes
- `(fromUserId, createdAt)` - Fast lookups by sender
- `(toUserId, createdAt)` - Fast lookups by receiver
- `(type, status)` - Fast filters by type and status
- `(chainId, status)` - Fast filters by blockchain
- `(txHash)` - Unique constraint for transaction hashes

## Best Practices

1. **Always record synchronously**: Record the transaction immediately when initiated
2. **Update status asynchronously**: Listen to blockchain events and update status
3. **Use metadata wisely**: Store context-specific data (room IDs, order IDs, etc.)
4. **Handle failures gracefully**: If transaction recording fails, log and retry
5. **Validate amounts**: Ensure amounts are properly formatted and within reasonable bounds
6. **Set appropriate fees**: Calculate and record platform fees accurately
7. **Document custom transaction types**: If adding new types, update the enum and this guide

## Monitoring and Auditing

Admins can use the transaction ledger to:
- Monitor platform financial flow
- Audit user transactions
- Detect suspicious patterns
- Generate revenue reports
- Verify blockchain confirmations
- Track failed transactions for investigation

## Future Enhancements

- Analytics dashboard
- CSV export functionality
- Transaction webhooks
- Dispute resolution tracking
- Advanced reporting and charting
