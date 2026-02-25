'use client';

import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { WalletConnect } from '../components/ui/WalletConnect';
import { BlockchainService, blockchainUtils } from '../lib/blockchain';
import { WalletAuthService } from '../lib/auth';
import { 
  DistributorContract, 
  SupplyRecord, 
  DistributionRecord, 
  FoodQuota 
} from '../types';
import Link from 'next/link';

export default function DistributorPortal() {
  const [wallet, setWallet] = useState<any>(null);
  const [distributor, setDistributor] = useState<DistributorContract | null>(null);
  const [supplies, setSupplies] = useState<SupplyRecord[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  
  // Distribution form
  const [showDistributionForm, setShowDistributionForm] = useState(false);
  const [distributionForm, setDistributionForm] = useState({
    userAddress: '',
    rice: 0,
    wheat: 0,
    sugar: 0,
    oil: 0,
    month: new Date().toISOString().substring(0, 7) // YYYY-MM format
  });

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
      setConnecting(true);
      
      const walletInfo = {
        address,
        role,
        isConnected: true
      };
      
      setWallet(walletInfo);
      await loadDistributorData(address);
    } catch (error) {
      console.error('Error connecting wallet:', error);
    } finally {
      setConnecting(false);
      setLoading(false);
    }
  };

  const handleWalletDisconnect = () => {
    setWallet(null);
    setDistributor(null);
    setSupplies([]);
    setDistributions([]);
  };

  const loadDistributorData = async (address: string) => {
    try {
      const distributorData = await BlockchainService.getDistributor(address);
      setDistributor(distributorData);

      if (distributorData) {
        const [suppliesData] = await Promise.all([
          BlockchainService.getDistributorSupplies(address)
        ]);
        setSupplies(suppliesData);
        
        // In a real implementation, you would also get distributions made by this distributor
        // For now, we'll use empty array
        setDistributions([]);
      }
    } catch (error) {
      console.error('Error loading distributor data:', error);
    }
  };

  const handleDistributeGoods = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!distributor) return;

    try {
      setLoading(true);
      
      // In a real implementation, this would use the distributor's wallet/signer
      // For demo purposes, we'll simulate this
      alert('Distribution functionality requires wallet integration. In production, this would use your connected wallet to sign the transaction.');
      
      // Reset form
      setDistributionForm({
        userAddress: '',
        rice: 0,
        wheat: 0,
        sugar: 0,
        oil: 0,
        month: new Date().toISOString().substring(0, 7)
      });
      setShowDistributionForm(false);
      
      // Reload data
      await loadDistributorData(wallet.address);
    } catch (error) {
      console.error('Error distributing goods:', error);
      alert('Failed to distribute goods. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (connecting || loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">
            {connecting ? 'Connecting to wallet...' : 'Loading distributor portal...'}
          </p>
        </div>
      </div>
    );
  }

  if (!wallet || !wallet.isConnected) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <Card className="max-w-md">
          <div className="text-center p-8">
            <h1 className="text-2xl font-bold text-blue-600 mb-4">Distributor Portal</h1>
            <p className="text-gray-600 mb-6">
              Connect your wallet to access the distributor portal.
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

  if (!distributor) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <Card className="max-w-md">
          <div className="text-center p-8">
            <h1 className="text-2xl font-bold text-red-600 mb-4">Not Registered</h1>
            <p className="text-gray-600 mb-4">
              Your wallet address is not registered as a distributor.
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
              <p className="text-sm text-gray-600">
                To become a distributor, please contact the admin for registration.
              </p>
              <Link href="/dashboard">
                <Button>Go to Dashboard</Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const totalSupplied = supplies.reduce((acc, supply) => ({
    rice: acc.rice + supply.items.rice,
    wheat: acc.wheat + supply.items.wheat,
    sugar: acc.sugar + supply.items.sugar,
    oil: acc.oil + supply.items.oil
  }), { rice: 0, wheat: 0, sugar: 0, oil: 0 });

  const totalDistributed = distributions.reduce((acc, dist) => ({
    rice: acc.rice + dist.items.rice,
    wheat: acc.wheat + dist.items.wheat,
    sugar: acc.sugar + dist.items.sugar,
    oil: acc.oil + dist.items.oil
  }), { rice: 0, wheat: 0, sugar: 0, oil: 0 });

  const remainingStock = {
    rice: totalSupplied.rice - totalDistributed.rice,
    wheat: totalSupplied.wheat - totalDistributed.wheat,
    sugar: totalSupplied.sugar - totalDistributed.sugar,
    oil: totalSupplied.oil - totalDistributed.oil
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Distributor Portal</h1>
              <p className="text-gray-600">{distributor.name} - {distributor.location}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">Connected Wallet</p>
              <WalletConnect 
                onConnect={handleWalletConnect}
                onDisconnect={handleWalletDisconnect}
                showRole={true}
                className="justify-end"
              />
              <span className={`inline-block px-2 py-1 text-xs rounded-full mt-2 ${
                distributor.isActive 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {distributor.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Total Supplies</h3>
              <p className="text-3xl font-bold text-blue-600">{supplies.length}</p>
              <p className="text-sm text-gray-500">Supply transactions</p>
            </div>
          </Card>
          
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Total Distributed</h3>
              <p className="text-3xl font-bold text-green-600">{distributions.length}</p>
              <p className="text-sm text-gray-500">Distribution transactions</p>
            </div>
          </Card>
          
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-2">Current Stock</h3>
              <p className="text-2xl font-bold text-purple-600">
                {blockchainUtils.calculateTotalWeight(remainingStock)} kg/L
              </p>
              <p className="text-sm text-gray-500">Available for distribution</p>
            </div>
          </Card>
          
          <Card>
            <div className="p-6 text-center">
              <Button 
                onClick={() => setShowDistributionForm(true)}
                className="w-full"
                disabled={!distributor.isActive || blockchainUtils.calculateTotalWeight(remainingStock) === 0}
              >
                Distribute Goods
              </Button>
            </div>
          </Card>
        </div>

        {/* Stock Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Current Stock Balance</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Rice:</span>
                  <span className="font-medium">{remainingStock.rice} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Wheat:</span>
                  <span className="font-medium">{remainingStock.wheat} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Sugar:</span>
                  <span className="font-medium">{remainingStock.sugar} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Oil:</span>
                  <span className="font-medium">{remainingStock.oil} L</span>
                </div>
                <hr />
                <div className="flex justify-between font-semibold">
                  <span>Total:</span>
                  <span>{blockchainUtils.calculateTotalWeight(remainingStock)} kg/L</span>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Total Supplied</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Rice:</span>
                  <span className="font-medium">{totalSupplied.rice} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Wheat:</span>
                  <span className="font-medium">{totalSupplied.wheat} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Sugar:</span>
                  <span className="font-medium">{totalSupplied.sugar} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Oil:</span>
                  <span className="font-medium">{totalSupplied.oil} L</span>
                </div>
                <hr />
                <div className="flex justify-between font-semibold">
                  <span>Total:</span>
                  <span>{blockchainUtils.calculateTotalWeight(totalSupplied)} kg/L</span>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Distribution Form Modal */}
        {showDistributionForm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
              <form onSubmit={handleDistributeGoods} className="space-y-4">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Distribute Goods to User</h3>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    User Wallet Address
                  </label>
                  <Input
                    type="text"
                    placeholder="0x..."
                    value={distributionForm.userAddress}
                    onChange={(e) => setDistributionForm({ ...distributionForm, userAddress: e.target.value })}
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Month (YYYY-MM)
                  </label>
                  <Input
                    type="month"
                    value={distributionForm.month}
                    onChange={(e) => setDistributionForm({ ...distributionForm, month: e.target.value })}
                    required
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Rice (kg)
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max={remainingStock.rice}
                      value={distributionForm.rice}
                      onChange={(e) => setDistributionForm({ ...distributionForm, rice: parseInt(e.target.value) || 0 })}
                    />
                    <p className="text-xs text-gray-500">Available: {remainingStock.rice} kg</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Wheat (kg)
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max={remainingStock.wheat}
                      value={distributionForm.wheat}
                      onChange={(e) => setDistributionForm({ ...distributionForm, wheat: parseInt(e.target.value) || 0 })}
                    />
                    <p className="text-xs text-gray-500">Available: {remainingStock.wheat} kg</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sugar (kg)
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max={remainingStock.sugar}
                      value={distributionForm.sugar}
                      onChange={(e) => setDistributionForm({ ...distributionForm, sugar: parseInt(e.target.value) || 0 })}
                    />
                    <p className="text-xs text-gray-500">Available: {remainingStock.sugar} kg</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Oil (L)
                    </label>
                    <Input
                      type="number"
                      min="0"
                      max={remainingStock.oil}
                      value={distributionForm.oil}
                      onChange={(e) => setDistributionForm({ ...distributionForm, oil: parseInt(e.target.value) || 0 })}
                    />
                    <p className="text-xs text-gray-500">Available: {remainingStock.oil} L</p>
                  </div>
                </div>
                
                <div className="flex space-x-4 pt-4">
                  <Button type="submit" disabled={loading}>
                    {loading ? 'Processing...' : 'Distribute Goods'}
                  </Button>
                  <Button 
                    type="button" 
                    variant="secondary" 
                    onClick={() => setShowDistributionForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Supply History */}
        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-gray-900">Supply History</h2>
          
          <div className="space-y-4">
            {supplies.length === 0 ? (
              <Card>
                <div className="p-6 text-center text-gray-500">
                  No supplies received yet. Wait for admin to supply goods to your distribution center.
                </div>
              </Card>
            ) : (
              supplies.map((supply) => (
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
                              <span className="font-medium">Items:</span> {blockchainUtils.formatFoodQuota(supply.items)}
                            </p>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Total Weight:</span> {blockchainUtils.calculateTotalWeight(supply.items)} kg/L
                            </p>
                          </div>
                          
                          <div>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Block:</span> {blockchainUtils.formatBlockNumber(supply.blockNumber)}
                            </p>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Date:</span> {supply.timestamp.toLocaleDateString()}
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
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}