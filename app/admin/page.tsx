'use client';

import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { WalletConnect } from '../components/ui/WalletConnect';
import AdminNavbar from '../components/ui/AdminNavbar';
import { BlockchainService, blockchainUtils, BLOCKCHAIN_CONSTANTS } from '../lib/blockchain';
import { WalletAuthService } from '../lib/auth';
import { 
  DistributorContract, 
  RegisteredUser, 
  SupplyRecord, 
  DistributionRecord, 
  AdminDashboardStats,
  FoodQuota 
} from '../types';
import Link from 'next/link';

export default function AdminDashboard() {
  const [wallet, setWallet] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'distributors' | 'users' | 'supplies' | 'distributions'>('overview');
  
  // Registration forms
  const [showDistributorForm, setShowDistributorForm] = useState(false);
  const [showUserForm, setShowUserForm] = useState(false);
  const [showSupplyForm, setShowSupplyForm] = useState(false);
  
  // Form data
  const [distributorForm, setDistributorForm] = useState({
    contractAddress: '',
    name: '',
    location: ''
  });
  const [userForm, setUserForm] = useState({
    walletAddress: '',
    rationId: '',
    name: '',
    familySize: 1
  });
  const [supplyForm, setSupplyForm] = useState({
    distributorAddress: '',
    rice: 0,
    wheat: 0,
    sugar: 0,
    oil: 0
  });

  // Data states
  const [distributors, setDistributors] = useState<DistributorContract[]>([]);
  const [users, setUsers] = useState<RegisteredUser[]>([]);
  const [supplies, setSupplies] = useState<SupplyRecord[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);

  // Admin wallet address
  const ADMIN_WALLET_ADDRESS = '0x30e77463369433E6D3d33873C1CCD965ca308440';

  useEffect(() => {
    // Check for existing wallet connection
    const existingWallet = WalletAuthService.getCurrentWallet();
    if (existingWallet && existingWallet.isConnected) {
      handleWalletConnect(existingWallet.address, existingWallet.role);
    } else {
      setLoading(false);
    }
  }, []);

  const handleWalletConnect = async (address: string, role: string) => {
    try {
      setLoading(true);
      
      // Check if connected address is admin
      const adminStatus = await BlockchainService.isAdmin(address);
      
      const walletInfo = {
        address,
        role,
        isConnected: true
      };
      
      setWallet(walletInfo);
      setIsAdmin(adminStatus);
      
      if (adminStatus) {
        await loadDashboardData();
      }
    } catch (error) {
      console.error('Error checking admin access:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleWalletDisconnect = () => {
    setWallet(null);
    setIsAdmin(false);
    setStats(null);
    setDistributors([]);
    setUsers([]);
    setSupplies([]);
    setDistributions([]);
  };

  const loadDashboardData = async () => {
    try {
      const [distributorsData, usersData, suppliesData, distributionsData] = await Promise.all([
        BlockchainService.getAllDistributors(),
        BlockchainService.getAllUsers(),
        BlockchainService.getAllSupplies(),
        BlockchainService.getAllDistributions()
      ]);

      setDistributors(distributorsData);
      setUsers(usersData);
      setSupplies(suppliesData);
      setDistributions(distributionsData);

      // Calculate stats
      const totalSuppliedItems = suppliesData.reduce((acc, supply) => ({
        rice: acc.rice + supply.items.rice,
        wheat: acc.wheat + supply.items.wheat,
        sugar: acc.sugar + supply.items.sugar,
        oil: acc.oil + supply.items.oil
      }), { rice: 0, wheat: 0, sugar: 0, oil: 0 });

      const totalDistributedItems = distributionsData.reduce((acc, dist) => ({
        rice: acc.rice + dist.items.rice,
        wheat: acc.wheat + dist.items.wheat,
        sugar: acc.sugar + dist.items.sugar,
        oil: acc.oil + dist.items.oil
      }), { rice: 0, wheat: 0, sugar: 0, oil: 0 });

      const remainingItems = {
        rice: totalSuppliedItems.rice - totalDistributedItems.rice,
        wheat: totalSuppliedItems.wheat - totalDistributedItems.wheat,
        sugar: totalSuppliedItems.sugar - totalDistributedItems.sugar,
        oil: totalSuppliedItems.oil - totalDistributedItems.oil
      };

      setStats({
        totalBeneficiaries: usersData.length,
        totalAllocated: totalSuppliedItems,
        totalDistributed: totalDistributedItems,
        totalRemaining: remainingItems,
        activeDispatches: suppliesData.length,
        pendingDeliveries: 0,
        completedDistributions: distributionsData.length,
        flaggedTransactions: 0,
        totalDistributors: distributorsData.length,
        activeDistributors: distributorsData.filter(d => d.isActive).length,
        totalUsers: usersData.length,
        activeUsers: usersData.filter(u => u.isActive).length,
        totalSupplies: suppliesData.length,
        totalDistributionsCount: distributionsData.length,
        recentSupplies: suppliesData.slice(0, 5),
        recentDistributions: distributionsData.slice(0, 5)
      });

      // Load pending registration requests
      try {
        const pending = await BlockchainService.getPendingRequests();
        setPendingRequests(pending);
      } catch (err) {
        console.warn('Could not load pending requests', err);
        setPendingRequests([]);
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const handleRegisterDistributor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const result = await BlockchainService.registerDistributor(
        distributorForm.contractAddress,
        distributorForm.name,
        distributorForm.location
      );
      
      alert(`Distributor registered successfully! Transaction: ${blockchainUtils.formatTxHash(result.txHash)}`);
      setDistributorForm({ contractAddress: '', name: '', location: '' });
      setShowDistributorForm(false);
      await loadDashboardData();
    } catch (error) {
      console.error('Error registering distributor:', error);
      alert('Failed to register distributor. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const result = await BlockchainService.registerUser(
        userForm.walletAddress,
        userForm.rationId,
        userForm.name,
        userForm.familySize
      );
      
      alert(`User registered successfully! Transaction: ${blockchainUtils.formatTxHash(result.txHash)}`);
      setUserForm({ walletAddress: '', rationId: '', name: '', familySize: 1 });
      setShowUserForm(false);
      await loadDashboardData();
    } catch (error) {
      console.error('Error registering user:', error);
      alert('Failed to register user. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSupplyGoods = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const result = await BlockchainService.supplyGoods(
        supplyForm.distributorAddress,
        {
          rice: supplyForm.rice,
          wheat: supplyForm.wheat,
          sugar: supplyForm.sugar,
          oil: supplyForm.oil
        }
      );
      
      alert(`Goods supplied successfully! Transaction: ${blockchainUtils.formatTxHash(result.txHash)}`);
      setSupplyForm({ distributorAddress: '', rice: 0, wheat: 0, sugar: 0, oil: 0 });
      setShowSupplyForm(false);
      await loadDashboardData();
    } catch (error) {
      console.error('Error supplying goods:', error);
      alert('Failed to supply goods. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const adjustSupplyItem = (
    field: 'rice' | 'wheat' | 'sugar' | 'oil',
    delta: number
  ) => {
    setSupplyForm(prev => ({
      ...prev,
      [field]: Math.max(0, (prev as any)[field] + delta)
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading admin dashboard...</p>
        </div>
      </div>
    );
  }

  if (!wallet || !wallet.isConnected) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <Card className="max-w-md">
          <div className="text-center p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Admin Dashboard</h1>
            <p className="text-gray-600 mb-6">
              Connect your wallet to access the admin dashboard.
            </p>
            <p className="text-sm text-gray-500 mb-6">
              Admin Address: {blockchainUtils.formatAddress(BLOCKCHAIN_CONSTANTS.ADMIN_ADDRESS)}
            </p>
            <WalletConnect 
              onConnect={handleWalletConnect}
              showRole={false}
            />
            <div className="mt-6">
              <Link href="/dashboard">
                <Button variant="secondary">Go to Dashboard</Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <Card className="max-w-md">
          <div className="text-center p-8">
            <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
            <p className="text-gray-600 mb-4">
              You are not authorized to access the admin dashboard.
            </p>
            <p className="text-sm text-gray-500 mb-4">
              Admin Address: {blockchainUtils.formatAddress(BLOCKCHAIN_CONSTANTS.ADMIN_ADDRESS)}
            </p>
            <p className="text-sm text-gray-500 mb-6">
              Connected Address: {blockchainUtils.formatAddress(wallet.address)}
            </p>
            <div className="space-y-4">
              <WalletConnect 
                onConnect={handleWalletConnect}
                onDisconnect={handleWalletDisconnect}
                showRole={true}
              />
              <Link href="/dashboard">
                <Button variant="secondary">Go to Dashboard</Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminNavbar wallet={wallet} onDisconnect={handleWalletDisconnect} onConnect={handleWalletConnect} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            {[
              { key: 'overview', label: 'Overview' },
              { key: 'distributors', label: 'Distributors' },
              { key: 'users', label: 'Users' },
              { key: 'supplies', label: 'Supplies' },
              { key: 'distributions', label: 'Distributions' }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content based on active tab */}
        {activeTab === 'overview' && stats && (
          <div className="space-y-8">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Total Distributors</h3>
                  <p className="text-3xl font-bold text-blue-600">{stats.totalDistributors}</p>
                  <p className="text-sm text-gray-500">{stats.activeDistributors} active</p>
                </div>
              </Card>
              
              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Total Users</h3>
                  <p className="text-3xl font-bold text-green-600">{stats.totalUsers}</p>
                  <p className="text-sm text-gray-500">{stats.activeUsers} active</p>
                </div>
              </Card>
              
              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Total Supplies</h3>
                  <p className="text-3xl font-bold text-purple-600">{stats.totalSupplies}</p>
                  <p className="text-sm text-gray-500">Supply transactions</p>
                </div>
              </Card>
              
              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Total Distributions</h3>
                  <p className="text-3xl font-bold text-orange-600">{stats.totalDistributionsCount}</p>
                  <p className="text-sm text-gray-500">Distribution transactions</p>
                </div>
              </Card>
            </div>

            {/* Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Recent Supplies */}
              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Supplies</h3>
                  <div className="space-y-4">
                    {stats.recentSupplies.map((supply) => (
                      <div key={supply.id} className="border-l-4 border-blue-400 pl-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium">{supply.distributorName}</p>
                            <p className="text-sm text-gray-600">{blockchainUtils.formatFoodQuota(supply.items)}</p>
                            <p className="text-xs text-gray-500">
                              {blockchainUtils.getTransactionAge(supply.timestamp)}
                            </p>
                          </div>
                          <a
                            href={blockchainUtils.getExplorerUrl(supply.blockchainTxHash)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-sm"
                          >
                            View on Explorer
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              {/* Recent Distributions */}
              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Distributions</h3>
                  <div className="space-y-4">
                    {stats.recentDistributions.map((distribution) => (
                      <div key={distribution.id} className="border-l-4 border-green-400 pl-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium">{distribution.userName}</p>
                            <p className="text-sm text-gray-600">{blockchainUtils.formatFoodQuota(distribution.items)}</p>
                            <p className="text-xs text-gray-500">
                              {blockchainUtils.getTransactionAge(distribution.timestamp)} • {distribution.month}
                            </p>
                          </div>
                          <a
                            href={blockchainUtils.getExplorerUrl(distribution.blockchainTxHash)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-sm"
                          >
                            View on Explorer
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            </div>
            </div>
        )}

        {/* Distributors Tab */}
        {activeTab === 'distributors' && (
          <div className="space-y-6">
            {/* Pending Requests */}
            {pendingRequests.length > 0 && (
              <Card>
                <div className="p-6">
                  <h2 className="text-xl font-bold mb-4">Pending Registration Requests</h2>
                  <div className="space-y-4">
                    {pendingRequests.map((req) => (
                      <div key={req.requester} className="flex items-center justify-between border p-4 rounded">
                        <div>
                          <p className="font-medium">{req.requester}</p>
                          <p className="text-sm text-gray-600">Role: {req.role === 1 ? 'User' : 'Distributor'}</p>
                          <p className="text-sm text-gray-500">Submitted: {req.timestamp.toLocaleString()}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button onClick={async () => {
                            try {
                              await BlockchainService.approveRegistration(req.requester);
                              alert('Approved');
                              await loadDashboardData();
                            } catch (err) {
                              console.error(err);
                              alert('Failed to approve request');
                            }
                          }}>Approve</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            )}
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Distributors</h2>
              <Button onClick={() => setShowDistributorForm(!showDistributorForm)}>
                {showDistributorForm ? 'Cancel' : 'Register New Distributor'}
              </Button>
            </div>

            {/* Distributor Registration Form */}
            {showDistributorForm && (
              <Card>
                <form onSubmit={handleRegisterDistributor} className="p-6 space-y-4">
                  <h3 className="text-lg font-medium text-gray-900">Register New Distributor</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Contract Address
                    </label>
                    <Input
                      type="text"
                      placeholder="0x..."
                      value={distributorForm.contractAddress}
                      onChange={(e) => setDistributorForm({ ...distributorForm, contractAddress: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name
                    </label>
                    <Input
                      type="text"
                      placeholder="Distributor name"
                      value={distributorForm.name}
                      onChange={(e) => setDistributorForm({ ...distributorForm, name: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Location
                    </label>
                    <Input
                      type="text"
                      placeholder="Location/Address"
                      value={distributorForm.location}
                      onChange={(e) => setDistributorForm({ ...distributorForm, location: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div className="flex space-x-4">
                    <Button type="submit" disabled={loading}>
                      {loading ? 'Registering...' : 'Register Distributor'}
                    </Button>
                    <Button 
                      type="button" 
                      variant="secondary" 
                      onClick={() => setShowDistributorForm(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            {/* Distributors List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {distributors.map((distributor) => (
                <Card key={distributor.id}>
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-lg font-medium text-gray-900">{distributor.name}</h3>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        distributor.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {distributor.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Location:</span> {distributor.location}
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Address:</span> {blockchainUtils.formatAddress(distributor.contractAddress)}
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Registered:</span> {distributor.registrationTime.toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Users</h2>
              <Button onClick={() => setShowUserForm(!showUserForm)}>
                {showUserForm ? 'Cancel' : 'Register New User'}
              </Button>
            </div>

            {/* User Registration Form */}
            {showUserForm && (
              <Card>
                <form onSubmit={handleRegisterUser} className="p-6 space-y-4">
                  <h3 className="text-lg font-medium text-gray-900">Register New User</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Wallet Address
                    </label>
                    <Input
                      type="text"
                      placeholder="0x..."
                      value={userForm.walletAddress}
                      onChange={(e) => setUserForm({ ...userForm, walletAddress: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ration ID
                    </label>
                    <Input
                      type="text"
                      placeholder="RATION-001"
                      value={userForm.rationId}
                      onChange={(e) => setUserForm({ ...userForm, rationId: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name
                    </label>
                    <Input
                      type="text"
                      placeholder="Full name"
                      value={userForm.name}
                      onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Family Size
                    </label>
                    <Input
                      type="number"
                      min="1"
                      value={userForm.familySize}
                      onChange={(e) => setUserForm({ ...userForm, familySize: parseInt(e.target.value) })}
                      required
                    />
                  </div>
                  
                  <div className="flex space-x-4">
                    <Button type="submit" disabled={loading}>
                      {loading ? 'Registering...' : 'Register User'}
                    </Button>
                    <Button 
                      type="button" 
                      variant="secondary" 
                      onClick={() => setShowUserForm(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            {/* Users List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {users.map((user) => (
                <Card key={user.id}>
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <h3 className="text-lg font-medium text-gray-900">{user.name}</h3>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        user.isActive 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Ration ID:</span> {user.rationId}
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Address:</span> {blockchainUtils.formatAddress(user.walletAddress)}
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Family Size:</span> {user.familySize}
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Registered:</span> {user.registrationTime.toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Supplies Tab */}
        {activeTab === 'supplies' && (
          <div className="space-y-6">
            {/* Yellow top bar tabs */}
            <div className="bg-yellow-400 border-t-4 border-purple-600">
              <div className="flex text-sm font-bold tracking-wide text-black">
                <button className="flex-1 py-3 text-center hover:bg-yellow-300">DISTRIBUTOR</button>
                <button className="flex-1 py-3 text-center bg-yellow-500 border-x border-black">SUPPLY GOODS</button>
                <button className="flex-1 py-3 text-center hover:bg-yellow-300">USER</button>
              </div>
            </div>

            {/* Supply Form */}
            <Card className="max-w-md mx-auto border-2 border-black rounded-2xl shadow-sm">
              <form onSubmit={handleSupplyGoods} className="p-6 space-y-4">
                {/* Distributor selection */}
                <div>
                  <label className="block text-xs font-bold tracking-wide text-gray-800 mb-1">
                    DISTRIBUTOR
                  </label>
                  <select
                    value={supplyForm.distributorAddress}
                    onChange={(e) => setSupplyForm({ ...supplyForm, distributorAddress: e.target.value })}
                    className="w-full px-3 py-2 border border-black rounded-md text-sm focus:outline-none focus:ring-0 bg-white"
                    required
                  >
                    <option value="">Select Distributor</option>
                    {distributors.filter(d => d.isActive).map((distributor) => (
                      <option key={distributor.id} value={distributor.contractAddress}>
                        {distributor.name} - {distributor.location}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Goods list card */}
                <div className="mt-2 border border-black rounded-xl px-4 py-3 bg-white relative">
                  {/* Wheat */}
                  <div className="flex items-center justify-between border-b border-gray-300 py-2 text-xs font-bold tracking-wide text-gray-800">
                    <span>WHEAT</span>
                    <div className="flex items-center space-x-2 text-sm">
                      <button
                        type="button"
                        onClick={() => adjustSupplyItem('wheat', -1)}
                        className="w-5 h-5 flex items-center justify-center border border-gray-400 rounded-full leading-none"
                      >
                        -
                      </button>
                      <span>{supplyForm.wheat || 0} x</span>
                      <button
                        type="button"
                        onClick={() => adjustSupplyItem('wheat', 1)}
                        className="w-5 h-5 flex items-center justify-center border border-gray-400 rounded-full leading-none"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Rice */}
                  <div className="flex items-center justify-between border-b border-gray-300 py-2 text-xs font-bold tracking-wide text-gray-800">
                    <span>RICE</span>
                    <div className="flex items-center space-x-2 text-sm">
                      <button
                        type="button"
                        onClick={() => adjustSupplyItem('rice', -1)}
                        className="w-5 h-5 flex items-center justify-center border border-gray-400 rounded-full leading-none"
                      >
                        -
                      </button>
                      <span>{supplyForm.rice || 0} x</span>
                      <button
                        type="button"
                        onClick={() => adjustSupplyItem('rice', 1)}
                        className="w-5 h-5 flex items-center justify-center border border-gray-400 rounded-full leading-none"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Oil */}
                  <div className="flex items-center justify-between border-b border-gray-300 py-2 text-xs font-bold tracking-wide text-gray-800">
                    <span>OIL</span>
                    <div className="flex items-center space-x-2 text-sm">
                      <button
                        type="button"
                        onClick={() => adjustSupplyItem('oil', -1)}
                        className="w-5 h-5 flex items-center justify-center border border-gray-400 rounded-full leading-none"
                      >
                        -
                      </button>
                      <span>{supplyForm.oil || 0} x</span>
                      <button
                        type="button"
                        onClick={() => adjustSupplyItem('oil', 1)}
                        className="w-5 h-5 flex items-center justify-center border border-gray-400 rounded-full leading-none"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Other Goods (mapped to sugar) */}
                  <div className="flex items-center justify-between py-2 text-xs font-bold tracking-wide text-gray-800">
                    <span>OTHER GOODS</span>
                    <div className="flex items-center space-x-2 text-sm">
                      <button
                        type="button"
                        onClick={() => adjustSupplyItem('sugar', -1)}
                        className="w-5 h-5 flex items-center justify-center border border-gray-400 rounded-full leading-none"
                      >
                        -
                      </button>
                      <span>{supplyForm.sugar || 0} x</span>
                      <button
                        type="button"
                        onClick={() => adjustSupplyItem('sugar', 1)}
                        className="w-5 h-5 flex items-center justify-center border border-gray-400 rounded-full leading-none"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Submit button */}
                <div className="pt-4 flex justify-center">
                  <Button
                    type="submit"
                    disabled={loading || !supplyForm.distributorAddress}
                    className="px-8 bg-emerald-500 hover:bg-emerald-600 border border-black rounded-full text-xs font-bold tracking-wide"
                  >
                    {loading ? 'SUPPLYING...' : 'SUPPLY TO DISTRIBUTOR'}
                  </Button>
                </div>
              </form>
            </Card>

            {/* Supplies List */}
            <div className="space-y-4">
              {supplies.map((supply) => (
                <Card key={supply.id}>
                  <div className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-lg font-medium text-gray-900">
                            Supply #{supply.supplyId}
                          </h3>
                          <span className="text-sm text-gray-500">
                            {blockchainUtils.getTransactionAge(supply.timestamp)}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Distributor:</span> {supply.distributorName}
                            </p>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Location:</span> {supply.distributorLocation}
                            </p>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Block:</span> {blockchainUtils.formatBlockNumber(supply.blockNumber)}
                            </p>
                          </div>
                          
                          <div>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Items:</span> {blockchainUtils.formatFoodQuota(supply.items)}
                            </p>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Total Weight:</span> {blockchainUtils.calculateTotalWeight(supply.items)} kg/L
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <a
                        href={blockchainUtils.getExplorerUrl(supply.blockchainTxHash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-4 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        View on Explorer
                      </a>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Distributions Tab */}
        {activeTab === 'distributions' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Distribution History</h2>
            </div>

            {/* Distributions List */}
            <div className="space-y-4">
              {distributions.map((distribution) => (
                <Card key={distribution.id}>
                  <div className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-lg font-medium text-gray-900">
                            Distribution #{distribution.distributionId}
                          </h3>
                          <span className="text-sm text-gray-500">
                            {blockchainUtils.getTransactionAge(distribution.timestamp)}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">User:</span> {distribution.userName}
                            </p>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Ration ID:</span> {distribution.rationId}
                            </p>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Month:</span> {distribution.month}
                            </p>
                          </div>
                          
                          <div>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Distributor:</span> {blockchainUtils.formatAddress(distribution.distributor)}
                            </p>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Block:</span> {blockchainUtils.formatBlockNumber(distribution.blockNumber)}
                            </p>
                          </div>
                          
                          <div>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Items:</span> {blockchainUtils.formatFoodQuota(distribution.items)}
                            </p>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Total:</span> {blockchainUtils.calculateTotalWeight(distribution.items)} kg/L
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      <a
                        href={blockchainUtils.getExplorerUrl(distribution.blockchainTxHash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-4 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-green-700 bg-green-100 hover:bg-green-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                      >
                        View on Explorer
                      </a>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}