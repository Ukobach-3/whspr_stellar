import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum TransactionType {
  TIP = 'tip',
  ROOM_ENTRY = 'room_entry',
  P2P_TRANSFER = 'p2p_transfer',
  WITHDRAWAL = 'withdrawal',
  REFUND = 'refund',
}

export enum TransactionStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  FAILED = 'failed',
}

export enum ChainId {
  BNB = 'bnb',
  CELO = 'celo',
  BASE = 'base',
  STELLAR = 'stellar',
}

@Entity('transactions')
@Index(['fromUserId', 'createdAt'])
@Index(['toUserId', 'createdAt'])
@Index(['type', 'status'])
@Index(['chainId', 'status'])
@Index(['txHash'], { unique: true })
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'enum', enum: TransactionType })
  type!: TransactionType;

  @Column({ type: 'enum', enum: TransactionStatus, default: TransactionStatus.PENDING })
  status!: TransactionStatus;

  @Column({ name: 'from_user_id', nullable: true })
  fromUserId?: string;

  @ManyToOne(() => User, { eager: false, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'from_user_id' })
  fromUser?: User;

  @Column({ name: 'to_user_id', nullable: true })
  toUserId?: string;

  @ManyToOne(() => User, { eager: false, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'to_user_id' })
  toUser?: User;

  @Column({ type: 'decimal', precision: 20, scale: 7 })
  amount!: string;

  @Column({ type: 'decimal', precision: 20, scale: 7, default: 0 })
  platformFee!: string;

  @Column({ type: 'decimal', precision: 20, scale: 7 })
  netAmount!: string;

  @Column({ type: 'enum', enum: ChainId })
  chain!: ChainId;

  @Column({ name: 'tx_hash', length: 128 })
  txHash!: string;

  @Column({ name: 'block_number', nullable: true })
  blockNumber?: bigint;

  @Column({ name: 'confirmed_at', nullable: true })
  confirmedAt?: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: any; // Additional data like room_id, message, etc.

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
