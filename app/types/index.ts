export interface Beneficiary {
  id: string;
  rationId: string;
  walletAddress: string;
  familyHeadName: string;
  familySize: number;
  monthlyQuota: FoodQuota;
  address: string;
  phoneNumber: string;
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
  dataHash: string; // Blockchain hash
}

export interface FoodQuota {
  rice: number; // in kg
  wheat: number; // in kg
  sugar: number; // in kg
  oil: number; // in liters
}

export interface Allocation {
  id: string;
  beneficiaryId: string;
  month: string; // YYYY-MM format
  quota: FoodQuota;
  remainingQuota: FoodQuota;
  isDistributed: boolean;
  createdAt: Date;
  blockchainTxHash: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phoneNumber: string;
  address: string;
  isActive: boolean;
}

export interface Dealer {
  id: string;
  name: string;
  shopName: string;
  shopId: string;
  address: string;
  phoneNumber: string;
  walletAddress: string;
  isActive: boolean;
  assignedArea: string;
}

export interface Dispatch {
  id: string;
  supplierId: string;
  dealerId: string;
  items: FoodQuota;
  dispatchDate: Date;
  expectedDeliveryDate: Date;
  status: 'dispatched' | 'in_transit' | 'delivered' | 'confirmed';
  blockchainTxHash: string;
}

export interface StockReceival {
  id: string;
  dispatchId: string;
  dealerId: string;
  receivedItems: FoodQuota;
  receivedDate: Date;
  discrepancies?: {
    item: keyof FoodQuota;
    expected: number;
    received: number;
    reason: string;
  }[];
  isConfirmed: boolean;
  blockchainTxHash: string;
}

export interface Distribution {
  id: string;
  beneficiaryId: string;
  dealerId: string;
  month: string;
  distributedItems: FoodQuota;
  distributionDate: Date;
  authenticationMethod: 'otp' | 'biometric' | 'qr' | 'sms';
  receiptId: string;
  blockchainTxHash: string;
}

export interface User {
  id: string;
  email: string;
  password: string;
  role: 'government' | 'supplier' | 'dealer' | 'beneficiary';
  name: string;
  isActive: boolean;
  createdAt: Date;
  profileId?: string; // Links to respective profile (dealer.id, beneficiary.id, etc.)
}

export interface BlockchainTransaction {
  txHash: string;
  type: 'beneficiary_registration' | 'allocation' | 'dispatch' | 'delivery_confirm' | 'distribution';
  data: any;
  timestamp: Date;
  blockNumber: number;
  gasUsed: number;
}

export interface DashboardStats {
  totalBeneficiaries: number;
  totalAllocated: FoodQuota;
  totalDistributed: FoodQuota;
  totalRemaining: FoodQuota;
  activeDispatches: number;
  pendingDeliveries: number;
  completedDistributions: number;
  flaggedTransactions: number;
}

export interface AuthRequest {
  beneficiaryId: string;
  month: string;
  authType: 'otp' | 'qr' | 'sms';
  code?: string;
  phoneNumber?: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  remainingQuota?: FoodQuota;
  canDistribute: boolean;
}

// New types for admin and distributor system
export interface AdminUser {
  address: string;
  isAdmin: boolean;
  permissions: string[];
}

export interface DistributorContract {
  id: string;
  contractAddress: string;
  name: string;
  location: string;
  isActive: boolean;
  isRegistered: boolean;
  registrationTime: Date;
  blockchainTxHash?: string;
}

export interface RegisteredUser {
  id: string;
  walletAddress: string;
  rationId: string;
  name: string;
  familySize: number;
  isActive: boolean;
  isRegistered: boolean;
  registrationTime: Date;
  blockchainTxHash?: string;
}

export interface SupplyRecord {
  id: string;
  supplyId: number;
  distributor: string;
  distributorName?: string;
  distributorLocation?: string;
  items: FoodQuota;
  timestamp: Date;
  blockNumber: number;
  blockchainTxHash: string;
}

export interface DistributionRecord {
  id: string;
  distributionId: number;
  distributor: string;
  user: string;
  userName?: string;
  rationId?: string;
  items: FoodQuota;
  timestamp: Date;
  blockNumber: number;
  month: string;
  blockchainTxHash: string;
}

export interface ExplorerTransaction {
  hash: string;
  blockNumber: number;
  timestamp: Date;
  from: string;
  to: string;
  type: 'supply' | 'distribution' | 'registration';
  data: any;
  gasUsed: number;
  status: 'success' | 'failed' | 'pending';
}

export interface AdminDashboardStats extends DashboardStats {
  totalDistributors: number;
  activeDistributors: number;
  totalUsers: number;
  activeUsers: number;
  totalSupplies: number;
  totalDistributionsCount: number;
  recentSupplies: SupplyRecord[];
  recentDistributions: DistributionRecord[];
}

export interface RegistrationRequest {
  type: 'distributor' | 'user';
  contractAddress?: string;
  walletAddress?: string;
  name: string;
  location?: string;
  rationId?: string;
  familySize?: number;
}

export interface SupplyRequest {
  distributorAddress: string;
  items: FoodQuota;
  notes?: string;
}

export type UserRole = 'government' | 'supplier' | 'dealer' | 'beneficiary' | 'admin' | 'distributor';
export type TransactionStatus = 'pending' | 'confirmed' | 'failed';
export type DistributionStatus = 'pending' | 'completed' | 'partially_completed';
export type ContractEventType = 'DistributorRegistered' | 'UserRegistered' | 'SupplyAdded' | 'GoodsDistributed' | 'PermissionGranted';