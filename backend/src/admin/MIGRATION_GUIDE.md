#!/bin/bash
# Migration script to add transaction recording to existing modules

# This script shows how to integrate transaction recording into an existing module
# Example: Adding transaction tracking to the Tips module

# 1. Update module imports
# In tips.module.ts, add AdminModule to imports:
#
# import { AdminModule } from '../admin/admin.module';
#
# @Module({
#   imports: [
#     TypeOrmModule.forFeature([Tip]),
#     AdminModule,  // <-- Add this
#   ],
#   ...
# })

# 2. Update service to inject AdminTransactionsService
# In tips.service.ts:
#
# import { AdminTransactionsService } from '../admin/services/transactions.service';
# import { TransactionType, ChainId, TransactionStatus } from '../admin/entities/transaction.entity';
#
# @Injectable()
# export class TipsService {
#   constructor(
#     @InjectRepository(Tip)
#     private tipRepository: Repository<Tip>,
#     private adminTransactionsService: AdminTransactionsService,
#   ) {}
#
#   async createTip(senderId: string, receiverId: string, amount: string, txHash: string) {
#     // Create tip
#     const tip = this.tipRepository.create({
#       senderId,
#       receiverId,
#       amount,
#       txId: txHash,
#     });
#     const savedTip = await this.tipRepository.save(tip);
#
#     // Record transaction in admin ledger
#     const platformFee = (parseFloat(amount) * 0.025).toString();
#     const netAmount = (parseFloat(amount) - parseFloat(platformFee)).toString();
#
#     await this.adminTransactionsService.recordTransaction({
#       type: TransactionType.TIP,
#       fromUserId: senderId,
#       toUserId: receiverId,
#       amount,
#       platformFee,
#       netAmount,
#       chain: ChainId.STELLAR,
#       txHash,
#       status: TransactionStatus.PENDING,
#       metadata: {
#         tipId: savedTip.id,
#       },
#     });
#
#     return savedTip;
#   }
#
#   async confirmTip(txHash: string, blockNumber: bigint) {
#     await this.adminTransactionsService.updateTransactionStatus(
#       txHash,
#       TransactionStatus.CONFIRMED,
#       blockNumber,
#     );
#   }
# }

# 3. Modules to integrate (priority order):
# - tips (High priority - core feature)
# - tokens (High priority - core feature)
# - gifts (Medium priority)
# - challenges (Medium priority)
# - wallet-integration (High priority - payments)
# - marketplace (Medium priority)
# - auctions (Medium priority)

# 4. Update User entity to support role-based access
# Done: UserRole enum added with USER, MODERATOR, ADMIN, SUPER_ADMIN

# 5. Create migration to add role column to users table
# Run this migration after updating user.entity.ts:
# ALTER TABLE users ADD COLUMN role VARCHAR(255) DEFAULT 'user' NOT NULL;

echo "Admin Module Integration Complete!"
echo ""
echo "Next steps:"
echo "1. Review INTEGRATION_GUIDE.md for detailed instructions"
echo "2. Update each module to import AdminModule"
echo "3. Inject AdminTransactionsService into service classes"
echo "4. Add transaction recording calls where appropriate"
echo "5. Run database migration to add role column to users table"
echo "6. Test the GET /admin/transactions endpoint"
echo ""
echo "For more details, see: src/admin/INTEGRATION_GUIDE.md"
