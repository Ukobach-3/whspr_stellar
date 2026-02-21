# Admin Module

The Admin Module provides administrative functionality for the Whspr Stellar platform, including a comprehensive transaction ledger system for financial oversight.

## Features

### Transaction Ledger
A complete audit trail of all on-chain transactions flowing through the platform:

- **Transaction Types**: Tip, Room Entry, P2P Transfer, Withdrawal, Refund
- **Transaction Status**: Pending, Confirmed, Failed
- **Blockchain Support**: Stellar, BNB, Celo, Base
- **Comprehensive Filtering**: By type, status, user, amount range, date range, and chain
- **Pagination**: Configurable page size (up to 100 items per page)
- **Sorting**: By creation time, amount, type, status, or transaction hash
- **User Information**: Includes sender and receiver usernames
- **Financial Details**: Tracks amount, platform fees, and net amount
- **On-Chain Data**: Transaction hash, block number, confirmation status

## API Endpoints

### GET /admin/transactions
Returns a paginated, filterable list of all transactions in the ledger.

**Authentication**: Requires JWT token with ADMIN or SUPER_ADMIN role

**Query Parameters**:
```typescript
{
  page?: number (default: 1)
  limit?: number (default: 20, max: 100)
  type?: 'tip' | 'room_entry' | 'p2p_transfer' | 'withdrawal' | 'refund'
  status?: 'pending' | 'confirmed' | 'failed'
  userId?: string (UUID) // Filter by sender OR receiver
  fromUserId?: string (UUID) // Filter by sender
  toUserId?: string (UUID) // Filter by receiver
  minAmount?: number
  maxAmount?: number
  startDate?: string (ISO format)
  endDate?: string (ISO format)
  chainId?: 'stellar' | 'bnb' | 'celo' | 'base'
  sortBy?: 'createdAt' | 'amount' | 'type' | 'status' | 'txHash' (default: createdAt)
  sortOrder?: 'ASC' | 'DESC' (default: DESC)
}
```

**Response**:
```typescript
{
  data: TransactionResponseDto[]
  total: number
  pages: number
  currentPage: number
  perPage: number
}
```

## Components

### Entities

#### Transaction
Represents a single transaction record in the ledger.

**Fields**:
- `id` (UUID) - Unique identifier
- `type` (TransactionType) - Type of transaction
- `status` (TransactionStatus) - Current status
- `fromUserId` (UUID, nullable) - Sender user ID
- `toUserId` (UUID, nullable) - Receiver user ID
- `amount` (Decimal) - Transaction amount
- `platformFee` (Decimal) - Platform fee deducted
- `netAmount` (Decimal) - Amount after fees
- `chain` (ChainId) - Blockchain network
- `txHash` (String) - Unique transaction hash
- `blockNumber` (BigInt, nullable) - Block number when confirmed
- `confirmedAt` (Date, nullable) - Confirmation timestamp
- `metadata` (JSON, nullable) - Additional context data
- `createdAt` (Date) - Record creation time
- `fromUser` (User, nullable) - Sender user object
- `toUser` (User, nullable) - Receiver user object

**Enums**:
```typescript
enum TransactionType {
  TIP = 'tip',
  ROOM_ENTRY = 'room_entry',
  P2P_TRANSFER = 'p2p_transfer',
  WITHDRAWAL = 'withdrawal',
  REFUND = 'refund',
}

enum TransactionStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  FAILED = 'failed',
}

enum ChainId {
  BNB = 'bnb',
  CELO = 'celo',
  BASE = 'base',
  STELLAR = 'stellar',
}
```

### Services

#### AdminTransactionsService
Main service for managing transaction records.

**Methods**:
- `getTransactions(query: GetTransactionsQueryDto): Promise<PaginatedTransactionsResponseDto>`
  - Retrieves paginated and filtered transaction list
  
- `recordTransaction(data: object): Promise<Transaction>`
  - Creates a new transaction record
  - Called by other modules when transactions occur
  - Validates and persists transaction data
  
- `updateTransactionStatus(txHash: string, status: TransactionStatus, blockNumber?: BigInt): Promise<Transaction>`
  - Updates transaction status when confirmed on-chain
  - Sets block number and confirmation timestamp

### Controllers

#### AdminTransactionsController
REST API controller for transaction ledger endpoints.

**Endpoints**:
- `GET /admin/transactions` - Get paginated transaction list

### Guards

#### RolesGuard
Checks user roles and restricts access to admin-only endpoints.

### Decorators

#### @Roles(...roles)
Decorator to specify required roles for an endpoint.

```typescript
@Get()
@UseGuards(RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
async getTransactions() { }
```

## User Roles

The system supports four user roles:

```typescript
enum UserRole {
  USER = 'user',
  MODERATOR = 'moderator',
  ADMIN = 'admin',
  SUPER_ADMIN = 'super_admin',
}
```

Only users with ADMIN or SUPER_ADMIN role can access the transactions ledger.

## Database Indexes

Optimized queries with the following indexes:
- `(fromUserId, createdAt)` - Efficient sender lookups
- `(toUserId, createdAt)` - Efficient receiver lookups
- `(type, status)` - Fast type and status filtering
- `(chainId, status)` - Fast blockchain filtering
- `(txHash)` - Unique constraint and fast lookups

## Integration with Other Modules

Other modules (tips, gifts, tokens, etc.) should integrate with this service to record transactions:

```typescript
// In your service
constructor(
  private adminTransactionsService: AdminTransactionsService,
) {}

// When creating a transaction
await this.adminTransactionsService.recordTransaction({
  type: TransactionType.TIP,
  fromUserId: senderId,
  toUserId: receiverId,
  amount: '100.0000000',
  platformFee: '2.5000000',
  netAmount: '97.5000000',
  chain: ChainId.STELLAR,
  txHash: transactionHash,
});
```

See [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md) for detailed integration documentation.

## Security

- **Authentication**: All endpoints require JWT authentication
- **Authorization**: Role-based access control (RBAC) with RolesGuard
- **Data Integrity**: Transaction hashes are unique constraints
- **Audit Trail**: Complete history with timestamps and confirmation data
- **Sensitive Data**: User information is joined on demand (not all selected by default)

## Usage Examples

### Get all pending transactions
```bash
curl -H "Authorization: Bearer token" \
  'http://localhost:3000/admin/transactions?status=pending'
```

### Get tips with amount range
```bash
curl -H "Authorization: Bearer token" \
  'http://localhost:3000/admin/transactions?type=tip&minAmount=10&maxAmount=1000&sortBy=amount&sortOrder=DESC'
```

### Get transactions for a specific user
```bash
curl -H "Authorization: Bearer token" \
  'http://localhost:3000/admin/transactions?userId=abc123&sortBy=createdAt&sortOrder=DESC'
```

### Get confirmed Stellar transactions
```bash
curl -H "Authorization: Bearer token" \
  'http://localhost:3000/admin/transactions?chainId=stellar&status=confirmed'
```

## Future Enhancements

- [ ] Transaction analytics dashboard
- [ ] CSV/Excel export functionality
- [ ] Advanced charting and reporting
- [ ] Transaction webhooks for real-time events
- [ ] Dispute resolution tracking
- [ ] Multi-currency support
- [ ] Transaction reversal/refund workflows
- [ ] Scheduled reports

## Module Structure

```
admin/
├── controllers/
│   └── transactions.controller.ts
├── dto/
│   └── transactions.dto.ts
├── entities/
│   └── transaction.entity.ts
├── services/
│   └── transactions.service.ts
├── admin.module.ts
├── index.ts
├── INTEGRATION_GUIDE.md
└── README.md (this file)
```

## Testing

### Example Test Cases

1. **Retrieve all transactions**: GET /admin/transactions
2. **Paginated results**: GET /admin/transactions?page=2&limit=25
3. **Filter by type**: GET /admin/transactions?type=tip
4. **Filter by status**: GET /admin/transactions?status=confirmed
5. **Filter by amount**: GET /admin/transactions?minAmount=50&maxAmount=500
6. **Filter by date**: GET /admin/transactions?startDate=2024-01-01&endDate=2024-01-31
7. **Filter by user**: GET /admin/transactions?userId=abc123
8. **Complex filters**: GET /admin/transactions?type=tip&status=confirmed&userId=abc123&minAmount=10&startDate=2024-01-01
9. **Sorting**: GET /admin/transactions?sortBy=amount&sortOrder=ASC
10. **Unauthorized access**: GET /admin/transactions (without valid token or wrong role)

## Troubleshooting

### No transactions returned
- Check if transactions have been recorded by other modules
- Verify filter parameters are correct
- Check user permissions

### Unauthorized access error
- Ensure JWT token is provided
- Verify user has ADMIN or SUPER_ADMIN role in database
- Check token expiration

### Database query errors
- Check database connection and health
- Verify all migrations have been run
- Check indexes are properly created

## Support

For issues or questions about the admin module, please check:
1. [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md) - For integration help
2. [README.md](./README.md) - For feature documentation
3. Main project documentation
