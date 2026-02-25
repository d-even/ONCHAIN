'use client';

import { useState, useEffect } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { BlockchainService, blockchainUtils } from '../lib/blockchain';
import { 
  SupplyRecord, 
  DistributionRecord, 
  DistributorContract,
  RegisteredUser,
  ExplorerTransaction 
} from '../types';

interface FilterState {
  type: 'all' | 'supply' | 'distribution';
  dateFrom: string;
  dateTo: string;
  distributor: string;
  searchTerm: string;
}

export default function SupplyTracking() {
  const [supplies, setSupplies] = useState<SupplyRecord[]>([]);
  const [distributions, setDistributions] = useState<DistributionRecord[]>([]);
  const [distributors, setDistributors] = useState<DistributorContract[]>([]);
  const [users, setUsers] = useState<RegisteredUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const [filters, setFilters] = useState<FilterState>({
    type: 'all',
    dateFrom: '',
    dateTo: '',
    distributor: '',
    searchTerm: ''
  });

  const [activeTab, setActiveTab] = useState<'live' | 'supplies' | 'distributions' | 'analytics'>('live');

  useEffect(() => {
    loadTrackingData();
    
    // Auto-refresh every 30 seconds to simulate real-time updates
    const interval = setInterval(() => {
      refreshData();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const loadTrackingData = async () => {
    try {
      setLoading(true);
      const [suppliesData, distributionsData, distributorsData, usersData] = await Promise.all([
        BlockchainService.getAllSupplies(),
        BlockchainService.getAllDistributions(),
        BlockchainService.getAllDistributors(),
        BlockchainService.getAllUsers()
      ]);

      setSupplies(suppliesData);
      setDistributions(distributionsData);
      setDistributors(distributorsData);
      setUsers(usersData);
    } catch (error) {
      console.error('Error loading tracking data:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    try {
      setRefreshing(true);
      await loadTrackingData();
    } catch (error) {
      console.error('Error refreshing data:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Combine and sort all transactions
  const getAllTransactions = () => {
    const allTransactions = [
      ...supplies.map(supply => ({
        ...supply,
        type: 'supply' as const,
        timestamp: supply.timestamp,
        id: `supply-${supply.id}`
      })),
      ...distributions.map(dist => ({
        ...dist,
        type: 'distribution' as const,
        timestamp: dist.timestamp,
        id: `distribution-${dist.id}`
      }))
    ];

    return allTransactions.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  };

  // Filter transactions based on current filters
  const getFilteredTransactions = () => {
    let transactions = getAllTransactions();

    // Filter by type
    if (filters.type !== 'all') {
      transactions = transactions.filter(tx => tx.type === filters.type);
    }

    // Filter by date range
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      transactions = transactions.filter(tx => tx.timestamp >= fromDate);
    }
    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59, 999);
      transactions = transactions.filter(tx => tx.timestamp <= toDate);
    }

    // Filter by distributor
    if (filters.distributor) {
      transactions = transactions.filter(tx => tx.distributor === filters.distributor);
    }

    // Filter by search term
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      transactions = transactions.filter(tx => {
        if (tx.type === 'supply') {
          const supply = tx as SupplyRecord & { type: 'supply' };
          return (
            supply.distributorName?.toLowerCase().includes(searchLower) ||
            supply.distributorLocation?.toLowerCase().includes(searchLower) ||
            supply.distributor.toLowerCase().includes(searchLower) ||
            supply.blockchainTxHash.toLowerCase().includes(searchLower)
          );
        } else {
          const dist = tx as DistributionRecord & { type: 'distribution' };
          return (
            dist.userName?.toLowerCase().includes(searchLower) ||
            dist.rationId?.toLowerCase().includes(searchLower) ||
            dist.user.toLowerCase().includes(searchLower) ||
            dist.distributor.toLowerCase().includes(searchLower) ||
            dist.blockchainTxHash.toLowerCase().includes(searchLower)
          );
        }
      });
    }

    return transactions;
  };

  // Calculate analytics
  const getAnalytics = () => {
    const totalSuppliedItems = supplies.reduce((acc, supply) => ({
      rice: acc.rice + supply.items.rice,
      wheat: acc.wheat + supply.items.wheat,
      sugar: acc.sugar + supply.items.sugar,
      oil: acc.oil + supply.items.oil
    }), { rice: 0, wheat: 0, sugar: 0, oil: 0 });

    const totalDistributedItems = distributions.reduce((acc, dist) => ({
      rice: acc.rice + dist.items.rice,
      wheat: acc.wheat + dist.items.wheat,
      sugar: acc.sugar + dist.items.sugar,
      oil: acc.oil + dist.items.oil
    }), { rice: 0, wheat: 0, sugar: 0, oil: 0 });

    const efficiency = {
      rice: totalSuppliedItems.rice > 0 ? (totalDistributedItems.rice / totalSuppliedItems.rice * 100) : 0,
      wheat: totalSuppliedItems.wheat > 0 ? (totalDistributedItems.wheat / totalSuppliedItems.wheat * 100) : 0,
      sugar: totalSuppliedItems.sugar > 0 ? (totalDistributedItems.sugar / totalSuppliedItems.sugar * 100) : 0,
      oil: totalSuppliedItems.oil > 0 ? (totalDistributedItems.oil / totalSuppliedItems.oil * 100) : 0
    };

    return {
      totalSuppliedItems,
      totalDistributedItems,
      efficiency,
      totalSupplyTransactions: supplies.length,
      totalDistributionTransactions: distributions.length,
      activeDistributors: distributors.filter(d => d.isActive).length,
      registeredUsers: users.length
    };
  };

  const clearFilters = () => {
    setFilters({
      type: 'all',
      dateFrom: '',
      dateTo: '',
      distributor: '',
      searchTerm: ''
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading supply tracking data...</p>
        </div>
      </div>
    );
  }

  const filteredTransactions = getFilteredTransactions();
  const analytics = getAnalytics();

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Supply Tracking</h1>
              <p className="text-gray-600">Real-time transparency of ration distribution system</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <div className={`w-3 h-3 rounded-full mr-2 ${refreshing ? 'bg-yellow-500' : 'bg-green-500'}`}></div>
                <span className="text-sm text-gray-600">
                  {refreshing ? 'Updating...' : 'Live'}
                </span>
              </div>
              <Button onClick={refreshData} disabled={refreshing}>
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            {[
              { key: 'live', label: 'Live Feed', count: filteredTransactions.length },
              { key: 'supplies', label: 'Supplies', count: supplies.length },
              { key: 'distributions', label: 'Distributions', count: distributions.length },
              { key: 'analytics', label: 'Analytics' }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  activeTab === tab.key
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Filters */}
        <Card className="mb-8">
          <div className="p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Filters & Search</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                <select
                  value={filters.type}
                  onChange={(e) => setFilters({ ...filters, type: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Transactions</option>
                  <option value="supply">Supplies Only</option>
                  <option value="distribution">Distributions Only</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">From Date</label>
                <Input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">To Date</label>
                <Input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Distributor</label>
                <select
                  value={filters.distributor}
                  onChange={(e) => setFilters({ ...filters, distributor: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Distributors</option>
                  {distributors.map((distributor) => (
                    <option key={distributor.id} value={distributor.contractAddress}>
                      {distributor.name}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
                <Input
                  type="text"
                  placeholder="Search transactions..."
                  value={filters.searchTerm}
                  onChange={(e) => setFilters({ ...filters, searchTerm: e.target.value })}
                />
              </div>
            </div>
            
            <div className="mt-4 flex justify-between items-center">
              <p className="text-sm text-gray-600">
                Showing {filteredTransactions.length} of {getAllTransactions().length} transactions
              </p>
              <Button onClick={clearFilters} variant="secondary">Clear Filters</Button>
            </div>
          </div>
        </Card>

        {/* Content based on active tab */}
        {activeTab === 'live' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-900">Live Transaction Feed</h2>
            
            {filteredTransactions.length === 0 ? (
              <Card>
                <div className="p-6 text-center text-gray-500">
                  No transactions found matching your filters.
                </div>
              </Card>
            ) : (
              filteredTransactions.map((transaction) => (
                <Card key={transaction.id}>
                  <div className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                            transaction.type === 'supply'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-green-100 text-green-800'
                          }`}>
                            {transaction.type === 'supply' ? 'Supply' : 'Distribution'}
                          </span>
                          <span className="text-sm text-gray-500">
                            {blockchainUtils.getTransactionAge(transaction.timestamp)}
                          </span>
                        </div>

                        {transaction.type === 'supply' ? (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <h3 className="font-medium text-gray-900">Admin → {(transaction as SupplyRecord).distributorName}</h3>
                              <p className="text-sm text-gray-600">
                                Location: {(transaction as SupplyRecord).distributorLocation}
                              </p>
                              <p className="text-sm text-gray-600">
                                Supply ID: #{(transaction as SupplyRecord).supplyId}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">
                                <span className="font-medium">Items:</span> {blockchainUtils.formatFoodQuota(transaction.items)}
                              </p>
                              <p className="text-sm text-gray-600">
                                <span className="font-medium">Total:</span> {blockchainUtils.calculateTotalWeight(transaction.items)} kg/L
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">
                                <span className="font-medium">Block:</span> {blockchainUtils.formatBlockNumber(transaction.blockNumber)}
                              </p>
                              <p className="text-sm text-gray-600">
                                <span className="font-medium">Time:</span> {transaction.timestamp.toLocaleString()}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <h3 className="font-medium text-gray-900">{(transaction as DistributionRecord).userName}</h3>
                              <p className="text-sm text-gray-600">
                                Ration ID: {(transaction as DistributionRecord).rationId}
                              </p>
                              <p className="text-sm text-gray-600">
                                Distribution ID: #{(transaction as DistributionRecord).distributionId}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">
                                <span className="font-medium">Items:</span> {blockchainUtils.formatFoodQuota(transaction.items)}
                              </p>
                              <p className="text-sm text-gray-600">
                                <span className="font-medium">Month:</span> {(transaction as DistributionRecord).month}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">
                                <span className="font-medium">Block:</span> {blockchainUtils.formatBlockNumber(transaction.blockNumber)}
                              </p>
                              <p className="text-sm text-gray-600">
                                <span className="font-medium">Time:</span> {transaction.timestamp.toLocaleString()}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                      
                      <a
                        href={blockchainUtils.getExplorerUrl(transaction.blockchainTxHash)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`ml-4 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                          transaction.type === 'supply'
                            ? 'text-blue-700 bg-blue-100 hover:bg-blue-200 focus:ring-blue-500'
                            : 'text-green-700 bg-green-100 hover:bg-green-200 focus:ring-green-500'
                        }`}
                      >
                        View on Explorer
                      </a>
                    </div>
                  </div>
                </Card>
              ))
            )}
        )}

        {activeTab === 'supplies' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-900">Supply Transactions</h2>
            
            {supplies.length === 0 ? (
              <Card>
                <div className="p-6 text-center text-gray-500">
                  No supply transactions found.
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
                            Supply #{supply.supplyId} to {supply.distributorName}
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
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Date:</span> {supply.timestamp.toLocaleString()}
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
        )}

        {activeTab === 'distributions' && (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-900">Distribution Transactions</h2>
            
            {distributions.length === 0 ? (
              <Card>
                <div className="p-6 text-center text-gray-500">
                  No distribution transactions found.
                </div>
              </Card>
            ) : (
              distributions.map((distribution) => (
                <Card key={distribution.id}>
                  <div className="p-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-lg font-medium text-gray-900">
                            Distribution #{distribution.distributionId} to {distribution.userName}
                          </h3>
                          <span className="text-sm text-gray-500">
                            {blockchainUtils.getTransactionAge(distribution.timestamp)}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Beneficiary:</span> {distribution.userName}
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
                            <p className="text-sm text-gray-600">
                              <span className="font-medium">Date:</span> {distribution.timestamp.toLocaleString()}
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
              ))
            )}
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-8">
            <h2 className="text-2xl font-bold text-gray-900">System Analytics</h2>
            
            {/* Overview Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Supply Transactions</h3>
                  <p className="text-3xl font-bold text-blue-600">{analytics.totalSupplyTransactions}</p>
                  <p className="text-sm text-gray-500">Total supplies made</p>
                </div>
              </Card>
              
              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Distribution Transactions</h3>
                  <p className="text-3xl font-bold text-green-600">{analytics.totalDistributionTransactions}</p>
                  <p className="text-sm text-gray-500">Total distributions made</p>
                </div>
              </Card>
              
              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Active Distributors</h3>
                  <p className="text-3xl font-bold text-purple-600">{analytics.activeDistributors}</p>
                  <p className="text-sm text-gray-500">Currently active</p>
                </div>
              </Card>
              
              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Registered Users</h3>
                  <p className="text-3xl font-bold text-orange-600">{analytics.registeredUsers}</p>
                  <p className="text-sm text-gray-500">Total beneficiaries</p>
                </div>
              </Card>
            </div>

            {/* Supply vs Distribution Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Total Supplies</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Rice:</span>
                      <span className="font-medium">{analytics.totalSuppliedItems.rice.toLocaleString()} kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Wheat:</span>
                      <span className="font-medium">{analytics.totalSuppliedItems.wheat.toLocaleString()} kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Sugar:</span>
                      <span className="font-medium">{analytics.totalSuppliedItems.sugar.toLocaleString()} kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Oil:</span>
                      <span className="font-medium">{analytics.totalSuppliedItems.oil.toLocaleString()} L</span>
                    </div>
                    <hr />
                    <div className="flex justify-between font-semibold">
                      <span>Total:</span>
                      <span>{blockchainUtils.calculateTotalWeight(analytics.totalSuppliedItems).toLocaleString()} kg/L</span>
                    </div>
                  </div>
                </div>
              </Card>

              <Card>
                <div className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Total Distributions</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Rice:</span>
                      <span className="font-medium">{analytics.totalDistributedItems.rice.toLocaleString()} kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Wheat:</span>
                      <span className="font-medium">{analytics.totalDistributedItems.wheat.toLocaleString()} kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Sugar:</span>
                      <span className="font-medium">{analytics.totalDistributedItems.sugar.toLocaleString()} kg</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Oil:</span>
                      <span className="font-medium">{analytics.totalDistributedItems.oil.toLocaleString()} L</span>
                    </div>
                    <hr />
                    <div className="flex justify-between font-semibold">
                      <span>Total:</span>
                      <span>{blockchainUtils.calculateTotalWeight(analytics.totalDistributedItems).toLocaleString()} kg/L</span>
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            {/* Distribution Efficiency */}
            <Card>
              <div className="p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Distribution Efficiency</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-600">Rice</span>
                      <span className="text-sm text-gray-500">{analytics.efficiency.rice.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full" 
                        style={{ width: `${Math.min(analytics.efficiency.rice, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-600">Wheat</span>
                      <span className="text-sm text-gray-500">{analytics.efficiency.wheat.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full" 
                        style={{ width: `${Math.min(analytics.efficiency.wheat, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-600">Sugar</span>
                      <span className="text-sm text-gray-500">{analytics.efficiency.sugar.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-purple-600 h-2 rounded-full" 
                        style={{ width: `${Math.min(analytics.efficiency.sugar, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-600">Oil</span>
                      <span className="text-sm text-gray-500">{analytics.efficiency.oil.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-orange-600 h-2 rounded-full" 
                        style={{ width: `${Math.min(analytics.efficiency.oil, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-gray-500 mt-4">
                  Efficiency shows the percentage of supplied goods that have been distributed to beneficiaries.
                </p>
              </div>
            </Card>

            {/* Recent Activity Chart */}
            <Card>
              <div className="p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Transaction Timeline</h3>
                <div className="space-y-4">
                  {getAllTransactions().slice(0, 10).map((transaction, index) => (
                    <div key={transaction.id} className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className={`w-3 h-3 rounded-full ${
                          transaction.type === 'supply' ? 'bg-blue-500' : 'bg-green-500'
                        }`}></div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {transaction.type === 'supply' 
                              ? `Supply to ${(transaction as SupplyRecord).distributorName}`
                              : `Distribution to ${(transaction as DistributionRecord).userName}`
                            }
                          </p>
                          <p className="text-xs text-gray-500">
                            {blockchainUtils.getTransactionAge(transaction.timestamp)}
                          </p>
                        </div>
                        <p className="text-xs text-gray-500">
                          {blockchainUtils.formatFoodQuota(transaction.items)} • 
                          Block {blockchainUtils.formatBlockNumber(transaction.blockNumber)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

