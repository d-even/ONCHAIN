import { createHash, randomBytes } from 'crypto';
import { ethers } from 'ethers';
import { 
  DistributorContract, 
  RegisteredUser, 
  SupplyRecord, 
  DistributionRecord, 
  ExplorerTransaction,
  FoodQuota 
} from '../types';

// Constants
const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || '0x1234567890abcdef1234567890abcdef12345678';
const ADMIN_ADDRESS = '0x30e77463369433E6D3d33873C1CCD965ca308440';

// Contract ABI (simplified for main functions)
const CONTRACT_ABI = [
  "function registerDistributor(address _contractAddress, string _name, string _location) external",
  "function registerUser(address _walletAddress, string _rationId, string _name, uint256 _familySize) external",
  "function supplyGoods(address _distributorAddress, uint256 _rice, uint256 _wheat, uint256 _sugar, uint256 _oil) external returns (uint256)",
  "function distributeGoods(address _userAddress, uint256 _rice, uint256 _wheat, uint256 _sugar, uint256 _oil, string _month) external returns (uint256)",
  "function getDistributor(address _address) external view returns (tuple(address contractAddress, string name, string location, bool isActive, bool isRegistered, uint256 registrationTime))",
  "function getUser(address _address) external view returns (tuple(address walletAddress, string rationId, string name, uint256 familySize, bool isActive, bool isRegistered, uint256 registrationTime))",
  "function getSupply(uint256 _supplyId) external view returns (tuple(uint256 id, address distributor, uint256 rice, uint256 wheat, uint256 sugar, uint256 oil, uint256 timestamp, uint256 blockNumber))",
  "function getDistribution(uint256 _distributionId) external view returns (tuple(uint256 id, address distributor, address user, uint256 rice, uint256 wheat, uint256 sugar, uint256 oil, uint256 timestamp, uint256 blockNumber, string month))",
  "function getAllDistributors() external view returns (address[])",
  "function getAllUsers() external view returns (address[])",
  "function getDistributorSupplies(address _distributorAddress) external view returns (uint256[])",
  "function getUserDistributions(address _userAddress) external view returns (uint256[])",
  "function getTotalSupplies() external view returns (uint256)",
  "function getTotalDistributions() external view returns (uint256)",
  "function isAdmin(address _address) external pure returns (bool)",
  "function submitRegistration(uint8 _role, string _metadata) external",
  "function approveRegistration(address _requester) external",
  "function getPendingRequests() external view returns (address[])",
  "function getPendingRequest(address _addr) external view returns (address requester, uint8 role, string metadata, uint256 timestamp)",
  "event DistributorRegistered(address indexed contractAddress, string name, string location)",
  "event UserRegistered(address indexed walletAddress, string rationId, string name, uint256 familySize)",
  "event SupplyAdded(uint256 indexed supplyId, address indexed distributor, uint256 rice, uint256 wheat, uint256 sugar, uint256 oil)",
  "event GoodsDistributed(uint256 indexed distributionId, address indexed distributor, address indexed user, uint256 rice, uint256 wheat, uint256 sugar, uint256 oil, string month)",
  "event PermissionGranted(address indexed account, string accountType)"
];

// Enhanced Blockchain Service with smart contract integration
export class BlockchainService {
  private static provider: ethers.JsonRpcProvider | null = null;
  private static contract: ethers.Contract | null = null;
  private static signer: ethers.Wallet | null = null;
  private static blockNumber = 1000;
  private static transactions: Map<string, any> = new Map();

  /**
   * Initialize the blockchain connection
   */
  static async initialize() {
    try {
      // Use environment variables or fallback to local/testnet
      const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL || 'http://localhost:8545';
      const privateKey = process.env.PRIVATE_KEY;
      
      this.provider = new ethers.JsonRpcProvider(rpcUrl);
      
      if (privateKey) {
        this.signer = new ethers.Wallet(privateKey, this.provider);
        this.contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, this.signer);
      } else {
        this.contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, this.provider);
      }
      
      return true;
    } catch (error) {
      console.error('Failed to initialize blockchain service:', error);
      return false;
    }
  }

  /**
   * Get contract instance
   */
  static async getContract() {
    if (!this.contract) {
      await this.initialize();
    }
    return this.contract;
  }

  /**
   * Admin: Register a new distributor
   */
  static async registerDistributor(
    contractAddress: string,
    name: string,
    location: string
  ): Promise<{ txHash: string; blockNumber: number; gasUsed: number }> {
    try {
      const contract = await this.getContract();
      if (!contract || !this.signer) {
        throw new Error('Contract not initialized or no signer available');
      }

      const tx = await contract.registerDistributor(contractAddress, name, location);
      const receipt = await tx.wait();

      // Store in local cache for demo purposes
      const txData = {
        txHash: receipt.hash,
        type: 'distributor_registration',
        data: { contractAddress, name, location },
        timestamp: new Date(),
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        confirmed: true
      };

      this.transactions.set(receipt.hash, txData);

      return {
        txHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: parseInt(receipt.gasUsed.toString())
      };
    } catch (error) {
      console.error('Error registering distributor:', error);
      throw error;
    }
  }

  /**
   * Admin: Register a new user
   */
  static async registerUser(
    walletAddress: string,
    rationId: string,
    name: string,
    familySize: number
  ): Promise<{ txHash: string; blockNumber: number; gasUsed: number }> {
    try {
      const contract = await this.getContract();
      if (!contract || !this.signer) {
        throw new Error('Contract not initialized or no signer available');
      }

      const tx = await contract.registerUser(walletAddress, rationId, name, familySize);
      const receipt = await tx.wait();

      const txData = {
        txHash: receipt.hash,
        type: 'user_registration',
        data: { walletAddress, rationId, name, familySize },
        timestamp: new Date(),
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        confirmed: true
      };

      this.transactions.set(receipt.hash, txData);

      return {
        txHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: parseInt(receipt.gasUsed.toString())
      };
    } catch (error) {
      console.error('Error registering user:', error);
      throw error;
    }
  }

  /**
   * Submit a registration request (user or distributor)
   */
  static async submitRegistration(role: number, metadata: string): Promise<{ txHash: string; blockNumber: number; gasUsed: number }> {
    try {
      const contract = await this.getContract();
      if (!contract || !this.signer) {
        // Fallback to simulated storage
        const result = await this.storeData('registration_request', { role, metadata });
        return { txHash: result.txHash, blockNumber: result.blockNumber, gasUsed: result.gasUsed };
      }

      const tx = await contract.submitRegistration(role, metadata);
      const receipt = await tx.wait();

      const txData = {
        txHash: receipt.hash,
        type: 'registration_request',
        data: { role, metadata },
        timestamp: new Date(),
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        confirmed: true
      };

      this.transactions.set(receipt.hash, txData);

      return { txHash: receipt.hash, blockNumber: receipt.blockNumber, gasUsed: parseInt(receipt.gasUsed.toString()) };
    } catch (error) {
      console.error('Error submitting registration request:', error);
      throw error;
    }
  }

  /**
   * Admin: Approve a pending registration
   */
  static async approveRegistration(requester: string): Promise<{ txHash: string; blockNumber: number; gasUsed: number }> {
    try {
      const contract = await this.getContract();
      if (!contract || !this.signer) {
        const result = await this.storeData('approve_registration', { requester });
        return { txHash: result.txHash, blockNumber: result.blockNumber, gasUsed: result.gasUsed };
      }

      const tx = await contract.approveRegistration(requester);
      const receipt = await tx.wait();

      const txData = {
        txHash: receipt.hash,
        type: 'approve_registration',
        data: { requester },
        timestamp: new Date(),
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        confirmed: true
      };

      this.transactions.set(receipt.hash, txData);

      return { txHash: receipt.hash, blockNumber: receipt.blockNumber, gasUsed: parseInt(receipt.gasUsed.toString()) };
    } catch (error) {
      console.error('Error approving registration:', error);
      throw error;
    }
  }

  /**
   * Get pending registration addresses
   */
  static async getPendingRequests(): Promise<{ requester: string; role: number; metadata: string; timestamp: Date }[]> {
    try {
      const contract = await this.getContract();
      if (!contract) {
        return [];
      }

      const addresses: string[] = await contract.getPendingRequests();
      const results: { requester: string; role: number; metadata: string; timestamp: Date }[] = [];

      for (const addr of addresses) {
        const [requester, role, metadata, timestamp] = await contract.getPendingRequest(addr);
        results.push({ requester, role: Number(role), metadata, timestamp: new Date(Number(timestamp) * 1000) });
      }

      return results;
    } catch (error) {
      console.error('Error fetching pending requests:', error);
      return [];
    }
  }

  /**
   * Admin: Supply goods to distributor
   */
  static async supplyGoods(
    distributorAddress: string,
    items: FoodQuota
  ): Promise<{ txHash: string; blockNumber: number; gasUsed: number; supplyId: number }> {
    try {
      const contract = await this.getContract();
      if (!contract || !this.signer) {
        throw new Error('Contract not initialized or no signer available');
      }

      const tx = await contract.supplyGoods(
        distributorAddress,
        items.rice,
        items.wheat,
        items.sugar,
        items.oil
      );
      const receipt = await tx.wait();

      // Get the supplyId from the event logs
      const supplyEvent = receipt.logs.find((log: any) => 
        log.topics[0] === ethers.id('SupplyAdded(uint256,address,uint256,uint256,uint256,uint256)')
      );
      
      const supplyId = supplyEvent ? parseInt(supplyEvent.topics[1], 16) : 0;

      const txData = {
        txHash: receipt.hash,
        type: 'supply_goods',
        data: { distributorAddress, items, supplyId },
        timestamp: new Date(),
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        confirmed: true
      };

      this.transactions.set(receipt.hash, txData);

      return {
        txHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: parseInt(receipt.gasUsed.toString()),
        supplyId
      };
    } catch (error) {
      console.error('Error supplying goods:', error);
      throw error;
    }
  }

  /**
   * Distributor: Distribute goods to user
   */
  static async distributeGoods(
    userAddress: string,
    items: FoodQuota,
    month: string,
    distributorSigner: ethers.Signer
  ): Promise<{ txHash: string; blockNumber: number; gasUsed: number; distributionId: number }> {
    try {
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, distributorSigner);

      const tx = await contract.distributeGoods(
        userAddress,
        items.rice,
        items.wheat,
        items.sugar,
        items.oil,
        month
      );
      const receipt = await tx.wait();

      // Get the distributionId from the event logs
      const distributionEvent = receipt.logs.find((log: any) => 
        log.topics[0] === ethers.id('GoodsDistributed(uint256,address,address,uint256,uint256,uint256,uint256,string)')
      );
      
      const distributionId = distributionEvent ? parseInt(distributionEvent.topics[1], 16) : 0;

      const txData = {
        txHash: receipt.hash,
        type: 'distribute_goods',
        data: { userAddress, items, month, distributionId },
        timestamp: new Date(),
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        confirmed: true
      };

      this.transactions.set(receipt.hash, txData);

      return {
        txHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: parseInt(receipt.gasUsed.toString()),
        distributionId
      };
    } catch (error) {
      console.error('Error distributing goods:', error);
      throw error;
    }
  }

  /**
   * Get distributor information
   */
  static async getDistributor(address: string): Promise<DistributorContract | null> {
    try {
      const contract = await this.getContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }

      const result = await contract.getDistributor(address);
      
      if (!result.isRegistered) {
        return null;
      }

      return {
        id: address,
        contractAddress: result.contractAddress,
        name: result.name,
        location: result.location,
        isActive: result.isActive,
        isRegistered: result.isRegistered,
        registrationTime: new Date(Number(result.registrationTime) * 1000)
      };
    } catch (error) {
      console.error('Error getting distributor:', error);
      return null;
    }
  }

  /**
   * Get user information
   */
  static async getUser(address: string): Promise<RegisteredUser | null> {
    try {
      const contract = await this.getContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }

      const result = await contract.getUser(address);
      
      if (!result.isRegistered) {
        return null;
      }

      return {
        id: address,
        walletAddress: result.walletAddress,
        rationId: result.rationId,
        name: result.name,
        familySize: Number(result.familySize),
        isActive: result.isActive,
        isRegistered: result.isRegistered,
        registrationTime: new Date(Number(result.registrationTime) * 1000)
      };
    } catch (error) {
      console.error('Error getting user:', error);
      return null;
    }
  }

  /**
   * Get all distributors
   */
  static async getAllDistributors(): Promise<DistributorContract[]> {
    try {
      const contract = await this.getContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }

      const addresses = await contract.getAllDistributors();
      const distributors: DistributorContract[] = [];

      for (const address of addresses) {
        const distributor = await this.getDistributor(address);
        if (distributor) {
          distributors.push(distributor);
        }
      }

      return distributors;
    } catch (error) {
      console.error('Error getting all distributors:', error);
      return [];
    }
  }

  /**
   * Get all users
   */
  static async getAllUsers(): Promise<RegisteredUser[]> {
    try {
      const contract = await this.getContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }

      const addresses = await contract.getAllUsers();
      const users: RegisteredUser[] = [];

      for (const address of addresses) {
        const user = await this.getUser(address);
        if (user) {
          users.push(user);
        }
      }

      return users;
    } catch (error) {
      console.error('Error getting all users:', error);
      return [];
    }
  }

  /**
   * Get supplies for a distributor
   */
  static async getDistributorSupplies(distributorAddress: string): Promise<SupplyRecord[]> {
    try {
      const contract = await this.getContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }

      const supplyIds = await contract.getDistributorSupplies(distributorAddress);
      const supplies: SupplyRecord[] = [];

      for (const supplyId of supplyIds) {
        const supply = await contract.getSupply(supplyId);
        const distributor = await this.getDistributor(supply.distributor);
        
        supplies.push({
          id: `supply-${supplyId}`,
          supplyId: Number(supplyId),
          distributor: supply.distributor,
          distributorName: distributor?.name,
          distributorLocation: distributor?.location,
          items: {
            rice: Number(supply.rice),
            wheat: Number(supply.wheat),
            sugar: Number(supply.sugar),
            oil: Number(supply.oil)
          },
          timestamp: new Date(Number(supply.timestamp) * 1000),
          blockNumber: Number(supply.blockNumber),
          blockchainTxHash: `0x${supplyId.toString(16).padStart(64, '0')}`
        });
      }

      return supplies;
    } catch (error) {
      console.error('Error getting distributor supplies:', error);
      return [];
    }
  }

  /**
   * Get distributions for a user
   */
  static async getUserDistributions(userAddress: string): Promise<DistributionRecord[]> {
    try {
      const contract = await this.getContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }

      const distributionIds = await contract.getUserDistributions(userAddress);
      const distributions: DistributionRecord[] = [];

      for (const distributionId of distributionIds) {
        const distribution = await contract.getDistribution(distributionId);
        const user = await this.getUser(distribution.user);
        
        distributions.push({
          id: `distribution-${distributionId}`,
          distributionId: Number(distributionId),
          distributor: distribution.distributor,
          user: distribution.user,
          userName: user?.name,
          rationId: user?.rationId,
          items: {
            rice: Number(distribution.rice),
            wheat: Number(distribution.wheat),
            sugar: Number(distribution.sugar),
            oil: Number(distribution.oil)
          },
          timestamp: new Date(Number(distribution.timestamp) * 1000),
          blockNumber: Number(distribution.blockNumber),
          month: distribution.month,
          blockchainTxHash: `0x${distributionId.toString(16).padStart(64, '0')}`
        });
      }

      return distributions;
    } catch (error) {
      console.error('Error getting user distributions:', error);
      return [];
    }
  }

  /**
   * Get all supplies (for admin dashboard)
   */
  static async getAllSupplies(): Promise<SupplyRecord[]> {
    try {
      const contract = await this.getContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }

      const totalSupplies = await contract.getTotalSupplies();
      const supplies: SupplyRecord[] = [];

      // Get recent supplies (last 50 for performance)
      const startId = Math.max(1, Number(totalSupplies) - 49);
      
      for (let i = startId; i <= Number(totalSupplies); i++) {
        const supply = await contract.getSupply(i);
        const distributor = await this.getDistributor(supply.distributor);
        
        supplies.push({
          id: `supply-${i}`,
          supplyId: i,
          distributor: supply.distributor,
          distributorName: distributor?.name,
          distributorLocation: distributor?.location,
          items: {
            rice: Number(supply.rice),
            wheat: Number(supply.wheat),
            sugar: Number(supply.sugar),
            oil: Number(supply.oil)
          },
          timestamp: new Date(Number(supply.timestamp) * 1000),
          blockNumber: Number(supply.blockNumber),
          blockchainTxHash: `0x${i.toString(16).padStart(64, '0')}`
        });
      }

      return supplies.reverse(); // Most recent first
    } catch (error) {
      console.error('Error getting all supplies:', error);
      return [];
    }
  }

  /**
   * Get all distributions (for admin dashboard)
   */
  static async getAllDistributions(): Promise<DistributionRecord[]> {
    try {
      const contract = await this.getContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }

      const totalDistributions = await contract.getTotalDistributions();
      const distributions: DistributionRecord[] = [];

      // Get recent distributions (last 50 for performance)
      const startId = Math.max(1, Number(totalDistributions) - 49);
      
      for (let i = startId; i <= Number(totalDistributions); i++) {
        const distribution = await contract.getDistribution(i);
        const user = await this.getUser(distribution.user);
        
        distributions.push({
          id: `distribution-${i}`,
          distributionId: i,
          distributor: distribution.distributor,
          user: distribution.user,
          userName: user?.name,
          rationId: user?.rationId,
          items: {
            rice: Number(distribution.rice),
            wheat: Number(distribution.wheat),
            sugar: Number(distribution.sugar),
            oil: Number(distribution.oil)
          },
          timestamp: new Date(Number(distribution.timestamp) * 1000),
          blockNumber: Number(distribution.blockNumber),
          month: distribution.month,
          blockchainTxHash: `0x${i.toString(16).padStart(64, '0')}`
        });
      }

      return distributions.reverse(); // Most recent first
    } catch (error) {
      console.error('Error getting all distributions:', error);
      return [];
    }
  }

  /**
   * Fetch transaction data from blockchain explorer API
   */
  static async fetchFromExplorer(txHash: string): Promise<ExplorerTransaction | null> {
    try {
      // In production, you would call actual explorer API
      // For now, return mock data based on our transaction cache
      const cachedTx = this.transactions.get(txHash);
      
      if (cachedTx) {
        return {
          hash: txHash,
          blockNumber: cachedTx.blockNumber,
          timestamp: cachedTx.timestamp,
          from: ADMIN_ADDRESS,
          to: CONTRACT_ADDRESS,
          type: this.mapTransactionType(cachedTx.type),
          data: cachedTx.data,
          gasUsed: parseInt(cachedTx.gasUsed.toString()),
          status: 'success'
        };
      }

      // Simulate fetching from explorer API
      await new Promise(resolve => setTimeout(resolve, 500));
      
      return {
        hash: txHash,
        blockNumber: Math.floor(Math.random() * 1000000) + 18000000,
        timestamp: new Date(),
        from: ADMIN_ADDRESS,
        to: CONTRACT_ADDRESS,
        type: 'supply',
        data: {},
        gasUsed: Math.floor(Math.random() * 100000) + 21000,
        status: 'success'
      };
    } catch (error) {
      console.error('Error fetching from explorer:', error);
      return null;
    }
  }

  private static mapTransactionType(type: string): 'supply' | 'distribution' | 'registration' {
    if (type.includes('registration')) return 'registration';
    if (type.includes('supply')) return 'supply';
    if (type.includes('distribution') || type.includes('distribute')) return 'distribution';
    return 'supply';
  }

  /**
   * Check if address is admin
   */
  static async isAdmin(address: string): Promise<boolean> {
    try {
      const contract = await this.getContract();
      if (!contract) {
        throw new Error('Contract not initialized');
      }

      return await contract.isAdmin(address);
    } catch (error) {
      console.error('Error checking admin status:', error);
      return address.toLowerCase() === ADMIN_ADDRESS.toLowerCase();
    }
  }

  /**
   * Generates a hash for the data to be stored on blockchain
   */
  static generateDataHash(data: any): string {
    const jsonString = JSON.stringify(data, Object.keys(data).sort());
    return createHash('sha256').update(jsonString).digest('hex');
  }

  /**
   * Generates a mock transaction hash
   */
  static generateTxHash(): string {
    return '0x' + randomBytes(32).toString('hex');
  }

  /**
   * Simulates checking if a transaction exists and is confirmed
   */
  static async verifyTransaction(txHash: string): Promise<boolean> {
    try {
      if (this.provider) {
        const tx = await this.provider.getTransaction(txHash);
        return tx !== null;
      }
      
      await new Promise(resolve => setTimeout(resolve, 500));
      return this.transactions.has(txHash);
    } catch (error) {
      console.error('Error verifying transaction:', error);
      return false;
    }
  }

  /**
   * Gets transaction details
   */
  static getTransaction(txHash: string) {
    return this.transactions.get(txHash);
  }

  /**
   * Legacy methods for backward compatibility
   */
  static async storeData(type: string, data: any): Promise<{
    txHash: string;
    blockNumber: number;
    gasUsed: number;
  }> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

    const txHash = this.generateTxHash();
    const blockNumber = ++this.blockNumber;
    const gasUsed = Math.floor(21000 + Math.random() * 50000);

    const transaction = {
      txHash,
      type,
      data,
      timestamp: new Date(),
      blockNumber,
      gasUsed,
      confirmed: true
    };

    this.transactions.set(txHash, transaction);

    return { txHash, blockNumber, gasUsed };
  }

  static async registerBeneficiary(beneficiaryData: {
    rationId: string;
    walletAddress: string;
    familySize: number;
    monthlyQuota: any;
  }) {
    const dataHash = this.generateDataHash(beneficiaryData);
    const result = await this.storeData('beneficiary_registration', {
      ...beneficiaryData,
      dataHash
    });
    return { ...result, dataHash };
  }

  static async allocateQuota(allocationData: {
    beneficiaryId: string;
    month: string;
    quota: any;
  }) {
    return await this.storeData('allocation', allocationData);
  }

  static async recordDispatch(dispatchData: {
    supplierId: string;
    dealerId: string;
    items: any;
    dispatchDate: Date;
  }) {
    return await this.storeData('dispatch', dispatchData);
  }

  static async confirmDelivery(deliveryData: {
    dispatchId: string;
    dealerId: string;
    receivedItems: any;
    discrepancies: any[];
  }) {
    return await this.storeData('delivery_confirm', deliveryData);
  }

  static async recordDistribution(distributionData: {
    beneficiaryId: string;
    dealerId: string;
    month: string;
    distributedItems: any;
  }) {
    return await this.storeData('distribution', distributionData);
  }

  static async checkQuotaAvailability(beneficiaryId: string, month: string): Promise<{
    available: boolean;
    remainingQuota: any;
    alreadyClaimed: boolean;
  }> {
    // Simulate checking blockchain state
    await new Promise(resolve => setTimeout(resolve, 300));
    
    // Mock logic - in real implementation, this would query the smart contract
    const mockQuota = { rice: 5, wheat: 2, sugar: 1, oil: 1 };
    const alreadyClaimed = Math.random() < 0.2; // 20% chance already claimed
    
    return {
      available: !alreadyClaimed,
      remainingQuota: alreadyClaimed ? { rice: 0, wheat: 0, sugar: 0, oil: 0 } : mockQuota,
      alreadyClaimed
    };
  }

  static generateWalletAddress(): string {
    return '0x' + randomBytes(20).toString('hex');
  }
}


// Utility functions for blockchain operations
export const blockchainUtils = {
  formatTxHash: (hash: string) => `${hash.substring(0, 6)}...${hash.substring(hash.length - 4)}`,
  
  isValidWalletAddress: (address: string) => {
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  },
  
  formatGasUsed: (gas: number) => {
    return gas.toLocaleString();
  },
  
  getExplorerUrl: (txHash: string, network: string = 'mainnet') => {
    const explorers = {
      mainnet: 'https://etherscan.io',
      goerli: 'https://goerli.etherscan.io',
      sepolia: 'https://sepolia.etherscan.io',
      polygon: 'https://polygonscan.com',
      mumbai: 'https://mumbai.polygonscan.com'
    };
    
    const baseUrl = explorers[network as keyof typeof explorers] || explorers.mainnet;
    return `${baseUrl}/tx/${txHash}`;
  },
  
  formatFoodQuota: (quota: FoodQuota) => {
    return `Rice: ${quota.rice}kg, Wheat: ${quota.wheat}kg, Sugar: ${quota.sugar}kg, Oil: ${quota.oil}L`;
  },
  
  getContractAddress: () => CONTRACT_ADDRESS,
  
  getAdminAddress: () => ADMIN_ADDRESS,
  
  formatAddress: (address: string) => `${address.substring(0, 6)}...${address.substring(address.length - 4)}`,
  
  calculateTotalWeight: (quota: FoodQuota) => {
    return quota.rice + quota.wheat + quota.sugar + quota.oil;
  },
  
  isAdminAddress: (address: string) => {
    return address.toLowerCase() === ADMIN_ADDRESS.toLowerCase();
  },
  
  formatBlockNumber: (blockNumber: number) => {
    return `#${blockNumber.toLocaleString()}`;
  },
  
  getTransactionAge: (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'Just now';
  }
};

// Constants for export
export const BLOCKCHAIN_CONSTANTS = {
  CONTRACT_ADDRESS,
  ADMIN_ADDRESS,
  SUPPORTED_NETWORKS: ['mainnet', 'goerli', 'sepolia', 'polygon', 'mumbai'],
  DEFAULT_GAS_LIMIT: 300000,
  CONFIRMATIONS_REQUIRED: 1
};