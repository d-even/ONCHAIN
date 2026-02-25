import { 
  Beneficiary, 
  Dealer, 
  Supplier, 
  Allocation, 
  Dispatch, 
  StockReceival, 
  Distribution, 
  User, 
  DashboardStats,
  FoodQuota 
} from '@/app/types';

// In-memory database simulation (for demo purposes)
// In production, this would be replaced with a proper database like PostgreSQL, MongoDB, etc.

class InMemoryDB {
  private beneficiaries: Map<string, Beneficiary> = new Map();
  private dealers: Map<string, Dealer> = new Map();
  private suppliers: Map<string, Supplier> = new Map();
  private allocations: Map<string, Allocation> = new Map();
  private dispatches: Map<string, Dispatch> = new Map();
  private stockReceivals: Map<string, StockReceival> = new Map();
  private distributions: Map<string, Distribution> = new Map();
  private users: Map<string, User> = new Map();

  constructor() {
    this.seedData();
  }

  // Beneficiary operations
  createBeneficiary(beneficiary: Beneficiary): Beneficiary {
    this.beneficiaries.set(beneficiary.id, beneficiary);
    return beneficiary;
  }

  getBeneficiary(id: string): Beneficiary | undefined {
    return this.beneficiaries.get(id);
  }

  getBeneficiaryByRationId(rationId: string): Beneficiary | undefined {
    for (const beneficiary of this.beneficiaries.values()) {
      if (beneficiary.rationId === rationId) {
        return beneficiary;
      }
    }
    return undefined;
  }

  getAllBeneficiaries(): Beneficiary[] {
    return Array.from(this.beneficiaries.values());
  }

  updateBeneficiary(id: string, updates: Partial<Beneficiary>): Beneficiary | null {
    const existing = this.beneficiaries.get(id);
    if (!existing) return null;
    
    const updated = { ...existing, ...updates, updatedAt: new Date() };
    this.beneficiaries.set(id, updated);
    return updated;
  }

  // Dealer operations
  createDealer(dealer: Dealer): Dealer {
    this.dealers.set(dealer.id, dealer);
    return dealer;
  }

  getDealer(id: string): Dealer | undefined {
    return this.dealers.get(id);
  }

  getAllDealers(): Dealer[] {
    return Array.from(this.dealers.values());
  }

  // Supplier operations
  createSupplier(supplier: Supplier): Supplier {
    this.suppliers.set(supplier.id, supplier);
    return supplier;
  }

  getAllSuppliers(): Supplier[] {
    return Array.from(this.suppliers.values());
  }

  // Allocation operations
  createAllocation(allocation: Allocation): Allocation {
    this.allocations.set(allocation.id, allocation);
    return allocation;
  }

  getAllocationsForBeneficiary(beneficiaryId: string): Allocation[] {
    return Array.from(this.allocations.values())
      .filter(allocation => allocation.beneficiaryId === beneficiaryId);
  }

  getAllocationForMonth(beneficiaryId: string, month: string): Allocation | undefined {
    return Array.from(this.allocations.values())
      .find(allocation => 
        allocation.beneficiaryId === beneficiaryId && 
        allocation.month === month
      );
  }

  getAllAllocations(): Allocation[] {
    return Array.from(this.allocations.values());
  }

  updateAllocation(id: string, updates: Partial<Allocation>): Allocation | null {
    const existing = this.allocations.get(id);
    if (!existing) return null;
    
    const updated = { ...existing, ...updates };
    this.allocations.set(id, updated);
    return updated;
  }

  // Dispatch operations
  createDispatch(dispatch: Dispatch): Dispatch {
    this.dispatches.set(dispatch.id, dispatch);
    return dispatch;
  }

  getDispatch(id: string): Dispatch | undefined {
    return this.dispatches.get(id);
  }

  getAllDispatches(): Dispatch[] {
    return Array.from(this.dispatches.values());
  }

  getDispatchesForDealer(dealerId: string): Dispatch[] {
    return Array.from(this.dispatches.values())
      .filter(dispatch => dispatch.dealerId === dealerId);
  }

  updateDispatch(id: string, updates: Partial<Dispatch>): Dispatch | null {
    const existing = this.dispatches.get(id);
    if (!existing) return null;
    
    const updated = { ...existing, ...updates };
    this.dispatches.set(id, updated);
    return updated;
  }

  // Stock Receival operations
  createStockReceival(receival: StockReceival): StockReceival {
    this.stockReceivals.set(receival.id, receival);
    return receival;
  }

  getStockReceivalsByDealer(dealerId: string): StockReceival[] {
    return Array.from(this.stockReceivals.values())
      .filter(receival => receival.dealerId === dealerId);
  }

  // Distribution operations
  createDistribution(distribution: Distribution): Distribution {
    this.distributions.set(distribution.id, distribution);
    return distribution;
  }

  getDistributionsForBeneficiary(beneficiaryId: string): Distribution[] {
    return Array.from(this.distributions.values())
      .filter(dist => dist.beneficiaryId === beneficiaryId);
  }

  getDistributionsForMonth(month: string): Distribution[] {
    return Array.from(this.distributions.values())
      .filter(dist => dist.month === month);
  }

  getAllDistributions(): Distribution[] {
    return Array.from(this.distributions.values());
  }

  // User operations
  createUser(user: User): User {
    this.users.set(user.id, user);
    return user;
  }

  getUserByEmail(email: string): User | undefined {
    for (const user of this.users.values()) {
      if (user.email === email) {
        return user;
      }
    }
    return undefined;
  }

  getUser(id: string): User | undefined {
    return this.users.get(id);
  }

  // Dashboard statistics
  getDashboardStats(): DashboardStats {
    const allocations = this.getAllAllocations();
    const distributions = this.getAllDistributions();
    const dispatches = this.getAllDispatches();

    // Calculate totals
    const totalAllocated = allocations.reduce((acc, allocation) => ({
      rice: acc.rice + allocation.quota.rice,
      wheat: acc.wheat + allocation.quota.wheat,
      sugar: acc.sugar + allocation.quota.sugar,
      oil: acc.oil + allocation.quota.oil,
    }), { rice: 0, wheat: 0, sugar: 0, oil: 0 });

    const totalDistributed = distributions.reduce((acc, distribution) => ({
      rice: acc.rice + distribution.distributedItems.rice,
      wheat: acc.wheat + distribution.distributedItems.wheat,
      sugar: acc.sugar + distribution.distributedItems.sugar,
      oil: acc.oil + distribution.distributedItems.oil,
    }), { rice: 0, wheat: 0, sugar: 0, oil: 0 });

    const totalRemaining = {
      rice: totalAllocated.rice - totalDistributed.rice,
      wheat: totalAllocated.wheat - totalDistributed.wheat,
      sugar: totalAllocated.sugar - totalDistributed.sugar,
      oil: totalAllocated.oil - totalDistributed.oil,
    };

    return {
      totalBeneficiaries: this.beneficiaries.size,
      totalAllocated,
      totalDistributed,
      totalRemaining,
      activeDispatches: dispatches.filter(d => d.status !== 'confirmed').length,
      pendingDeliveries: dispatches.filter(d => d.status === 'delivered').length,
      completedDistributions: distributions.length,
      flaggedTransactions: 0 // Mock value
    };
  }

  // Seed some initial data for demo
  private seedData() {
    // Create sample users
    const govUser: User = {
      id: 'gov1',
      email: 'admin@government.com',
      password: '$2a$10$example', // In real app, this would be hashed
      role: 'government',
      name: 'Government Admin',
      isActive: true,
      createdAt: new Date()
    };

    const dealerUser: User = {
      id: 'dealer1',
      email: 'dealer@shop.com',
      password: '$2a$10$example',
      role: 'dealer',
      name: 'John Dealer',
      isActive: true,
      createdAt: new Date(),
      profileId: 'dealer1'
    };

    this.createUser(govUser);
    this.createUser(dealerUser);

    // Create sample dealer
    const sampleDealer: Dealer = {
      id: 'dealer1',
      name: 'John Dealer',
      shopName: 'Central Ration Shop',
      shopId: 'SHOP001',
      address: '123 Main Street, District A',
      phoneNumber: '+1234567890',
      walletAddress: '0x742d35Cc6A13452b7b23b5b6c4f5F8Dc3cf1d3f1',
      isActive: true,
      assignedArea: 'District A'
    };

    this.createDealer(sampleDealer);

    // Create sample supplier
    const sampleSupplier: Supplier = {
      id: 'supplier1',
      name: 'Food Corp Ltd',
      contactPerson: 'Jane Smith',
      phoneNumber: '+0987654321',
      address: '456 Industrial Area',
      isActive: true
    };

    this.createSupplier(sampleSupplier);
  }
}

// Export singleton instance
export const db = new InMemoryDB();