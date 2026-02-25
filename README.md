# Ration Distribution System on Blockchain

A decentralized ration distribution system built on blockchain technology with transparency and accountability. The system enables admins to manage distributors and users, track supply chains, and ensure transparent distribution of essential goods.

## 🔐 **Authentication System**

**Wallet Connect Authentication** - No passwords required!
- Connect using MetaMask or any Web3 compatible wallet
- Role-based access automatically detected from wallet address
- Secure signature-based authentication
- Persistent wallet sessions across browser refreshes
- Real-time account switching detection

## System Architecture

### Smart Contract: `RationDistribution.sol`
- **Admin Address**: `0x30e77463369433E6D3d33873C1CCD965ca308440` (hardcoded)
- **Functionality**:
  - Admin can register distributors and users
  - Admin can supply goods to distributors
  - Distributors can distribute goods to registered users
  - All transactions are recorded on blockchain
  - Public visibility of all supply and distribution activities

### Frontend Components

#### 1. Admin Dashboard (`/admin`)
- **Access**: Restricted to admin address only
- **Features**:
  - Register new distributors with contract addresses
  - Register new users with wallet addresses
  - Supply goods (rice, wheat, sugar, oil) to distributors
  - View all supplies and distributions
  - Monitor system statistics and analytics

#### 2. Distributor Portal (`/distributor`)
- **Access**: Registered distributors only
- **Features**:
  - View received supplies from admin
  - Distribute goods to registered users
  - Track distribution history
  - Monitor current stock levels
  - View blockchain transaction history

#### 3. Supply Tracking (`/tracking`)
- **Access**: Public (anyone can view)
- **Features**:
  - Real-time feed of all supply and distribution transactions
  - Filter by transaction type, date, distributor
  - Search functionality across all transactions
  - Analytics dashboard with efficiency metrics
  - Direct links to blockchain explorer for verification

## Technology Stack

- **Frontend**: Next.js 16, React 19, TypeScript
- **Blockchain**: Ethereum (Solidity), ethers.js, web3.js
- **Styling**: Tailwind CSS
- **State Management**: React hooks
- **Development**: ESLint, TypeScript

## Smart Contract Events

The contract emits the following events for transparency:

```solidity
event DistributorRegistered(address indexed contractAddress, string name, string location);
event UserRegistered(address indexed walletAddress, string rationId, string name, uint256 familySize);
event SupplyAdded(uint256 indexed supplyId, address indexed distributor, uint256 rice, uint256 wheat, uint256 sugar, uint256 oil);
event GoodsDistributed(uint256 indexed distributionId, address indexed distributor, address indexed user, uint256 rice, uint256 wheat, uint256 sugar, uint256 oil, string month);
event PermissionGranted(address indexed account, string accountType);
```

## Data Types

### Food Quota
- Rice (kg)
- Wheat (kg) 
- Sugar (kg)
- Oil (liters)

### Key Entities
- **Distributors**: Contract address, name, location, active status
- **Users**: Wallet address, ration ID, name, family size
- **Supplies**: From admin to distributors with quantities and timestamps
- **Distributions**: From distributors to users with quantities and month

## Installation & Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Variables**
   Create `.env.local` file:
   ```
   NEXT_PUBLIC_CONTRACT_ADDRESS=0x1234567890abcdef1234567890abcdef12345678
   NEXT_PUBLIC_RPC_URL=https://your-rpc-endpoint
   PRIVATE_KEY=your_private_key_for_admin_operations
   ```

3. **Deploy Smart Contract**
   - Deploy `contracts/RationDistribution.sol` to your chosen network
   - Update contract address in environment variables

4. **Run Development Server**
   ```bash
   npm run dev
   ```

## Usage Flow

### For Admins:
1. Access `/admin` with admin wallet address
2. Register distributors with their contract addresses
3. Register users with their wallet addresses and ration IDs
4. Supply goods to distributors as needed
5. Monitor all activity through dashboard

### For Distributors:
1. Get registered by admin with contract address
2. Access `/distributor` with registered address
3. View received supplies from admin
4. Distribute goods to registered users
5. Track all distribution activities

### For Public:
1. Access `/tracking` (no registration required)
2. View all supply and distribution transactions
3. Filter and search transaction history
4. View system analytics and efficiency metrics
5. Click "View on Explorer" for blockchain verification

## Key Features

### 🔐 **Security & Permissions**
- Admin-only functions protected by smart contract
- Immutable transaction records on blockchain
- Real-time verification through blockchain explorer

### 📊 **Transparency**
- All transactions publicly visible
- Real-time supply chain tracking
- Efficiency analytics and reporting
- Direct blockchain explorer integration

### 🎯 **User Experience**
- Role-based dashboards (Admin, Distributor, Public)
- Real-time updates and notifications
- Search and filter capabilities
- Mobile-responsive design

### ⛓️ **Blockchain Integration**
- Smart contract interaction through ethers.js
- Event listening for real-time updates
- Transaction verification and status tracking
- Gas optimization for cost-effective operations

## File Structure

```
app/
├── admin/           # Admin dashboard
│   └── page.tsx
├── distributor/     # Distributor portal
│   └── page.tsx  
├── tracking/        # Public supply tracking
│   └── page.tsx
├── components/ui/   # Reusable UI components
├── lib/            # Utility libraries
│   ├── blockchain.ts    # Smart contract interactions
│   ├── auth.ts         # Authentication logic
│   ├── database.ts     # Database operations
│   └── utils.ts        # General utilities
└── types/          # TypeScript type definitions
    └── index.ts

contracts/
└── RationDistribution.sol  # Main smart contract
```

## Security Considerations

1. **Admin Access**: Only the hardcoded admin address can perform administrative functions
2. **Input Validation**: All form inputs are validated on both frontend and smart contract
3. **Transaction Verification**: All transactions can be verified on blockchain explorer
4. **Immutable Records**: Once recorded, supply and distribution data cannot be modified
5. **Public Transparency**: All activities are publicly visible for accountability

## Future Enhancements

- Multi-signature admin wallet support
- Mobile app for distributors and users
- QR code scanning for distribution verification
- Integration with government identity systems
- Advanced analytics and reporting features
- Integration with IoT devices for automated tracking

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/new-feature`)
3. Commit changes (`git commit -am 'Add new feature'`)
4. Push to branch (`git push origin feature/new-feature`)
5. Create Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

---

**Note**: This system is designed for transparency and accountability in ration distribution. All transactions are permanently recorded on the blockchain and publicly visible for verification.
