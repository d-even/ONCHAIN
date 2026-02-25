'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChartBarIcon,
  ShieldCheckIcon,
  UsersIcon,
  TruckIcon,
  ClockIcon,
  CheckCircleIcon,
  ArrowLeftIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/Card';
import { Badge, LoadingSpinner } from '@/app/components/ui/Misc';
import { formatFoodQuota, calculatePercentage, formatDate } from '@/app/lib/utils';
import { DashboardStats, BlockchainTransaction } from '@/app/types';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<BlockchainTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate API call to fetch dashboard data
    setTimeout(() => {
      const mockStats: DashboardStats = {
        totalBeneficiaries: 15847,
        totalAllocated: {
          rice: 79235,
          wheat: 31694,
          sugar: 15847,
          oil: 15847
        },
        totalDistributed: {
          rice: 58426,
          wheat: 23257,
          sugar: 11634,
          oil: 11634
        },
        totalRemaining: {
          rice: 20809,
          wheat: 8437,
          sugar: 4213,
          oil: 4213
        },
        activeDispatches: 23,
        pendingDeliveries: 12,
        completedDistributions: 11634,
        flaggedTransactions: 3
      };

      const mockTransactions: BlockchainTransaction[] = [
        {
          txHash: '0x742d35cc6a13452b7b23b5b6c4f5f8dc3cf1d3f1a2b3c4d5e6f7a8b9c0d1e2f3',
          type: 'distribution',
          data: { beneficiaryId: 'B001', amount: { rice: 5, wheat: 2 } },
          timestamp: new Date(Date.now() - 1000 * 60 * 15),
          blockNumber: 1245823,
          gasUsed: 45231
        },
        {
          txHash: '0x853e46dd7c24563c8c34c6e5d6f6e9ed4de2e4f2b3c4d5e6f7a8b9c0d1e2f3a4',
          type: 'beneficiary_registration',
          data: { rationId: 'RATION-2026-789456', familySize: 4 },
          timestamp: new Date(Date.now() - 1000 * 60 * 30),
          blockNumber: 1245822,
          gasUsed: 52341
        },
        {
          txHash: '0x964f57ee8d35674d9d45d7f6e7f7fafe5ef3f5f3c4d5e6f7a8b9c0d1e2f3a4b5',
          type: 'dispatch',
          data: { supplierId: 'S001', dealerId: 'D002', items: { rice: 500, wheat: 200 } },
          timestamp: new Date(Date.now() - 1000 * 60 * 45),
          blockNumber: 1245821,
          gasUsed: 38456
        }
      ];

      setStats(mockStats);
      setRecentTransactions(mockTransactions);
      setLoading(false);
    }, 1500);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50 flex items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" className="text-blue-600 mb-4" />
          <p className="text-gray-600">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const distributionRate = {
    rice: calculatePercentage(stats.totalDistributed.rice, stats.totalAllocated.rice),
    wheat: calculatePercentage(stats.totalDistributed.wheat, stats.totalAllocated.wheat),
    sugar: calculatePercentage(stats.totalDistributed.sugar, stats.totalAllocated.sugar),
    oil: calculatePercentage(stats.totalDistributed.oil, stats.totalAllocated.oil)
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Link href="/" className="flex items-center text-blue-600 hover:text-blue-800 mr-6">
                <ArrowLeftIcon className="h-4 w-4 mr-2" />
                Back to Home
              </Link>
              <ShieldCheckIcon className="h-8 w-8 text-blue-600" />
              <h1 className="ml-2 text-xl font-bold text-gray-900">
                Public Transparency Dashboard
              </h1>
            </div>
            <nav className="flex space-x-4">
              <Link 
                href="/auth" 
                className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
              >
                Login
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Overview Stats */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">System Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Beneficiaries
                </CardTitle>
                <UsersIcon className="h-4 w-4 text-gray-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalBeneficiaries.toLocaleString()}</div>
                <p className="text-xs text-gray-600">
                  Registered families
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Active Dispatches
                </CardTitle>
                <TruckIcon className="h-4 w-4 text-gray-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.activeDispatches}</div>
                <p className="text-xs text-gray-600">
                  In transit to dealers
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Completed Distributions
                </CardTitle>
                <CheckCircleIcon className="h-4 w-4 text-gray-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.completedDistributions.toLocaleString()}</div>
                <p className="text-xs text-gray-600">
                  This month
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Flagged Transactions
                </CardTitle>
                <ExclamationTriangleIcon className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{stats.flaggedTransactions}</div>
                <p className="text-xs text-gray-600">
                  Requiring attention
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Food Distribution Stats */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Food Distribution Statistics</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Monthly Allocation vs Distribution</CardTitle>
                <CardDescription>
                  Current month's allocation and distribution progress
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['rice', 'wheat', 'sugar', 'oil'].map((item) => {
                    const allocated = stats.totalAllocated[item as keyof typeof stats.totalAllocated];
                    const distributed = stats.totalDistributed[item as keyof typeof stats.totalDistributed];
                    const rate = +distributionRate[item as keyof typeof distributionRate].replace('%', '');
                    
                    return (
                      <div key={item} className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium capitalize">{item}</span>
                          <span className="text-sm text-gray-600">
                            {distributed.toLocaleString()} / {allocated.toLocaleString()}
                            {item === 'oil' ? 'L' : 'kg'} ({distributionRate[item as keyof typeof distributionRate]})
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(rate, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Distribution Summary</CardTitle>
                <CardDescription>
                  Total quantities allocated and distributed
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Total Allocated</h4>
                    <p className="text-lg font-semibold text-green-600">
                      {formatFoodQuota(stats.totalAllocated)}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Total Distributed</h4>
                    <p className="text-lg font-semibold text-blue-600">
                      {formatFoodQuota(stats.totalDistributed)}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Remaining Stock</h4>
                    <p className="text-lg font-semibold text-orange-600">
                      {formatFoodQuota(stats.totalRemaining)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Recent Blockchain Transactions */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Recent Blockchain Transactions</h2>
          <Card>
            <CardHeader>
              <CardTitle>Transaction History</CardTitle>
              <CardDescription>
                Latest blockchain transactions ensuring transparency
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentTransactions.map((tx) => (
                  <div key={tx.txHash} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <Badge status={tx.type.replace('_', ' ')}>
                          {tx.type.replace('_', ' ').toUpperCase()}
                        </Badge>
                        <span className="text-sm text-gray-500">
                          Block #{tx.blockNumber.toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-1">
                        Transaction: {tx.txHash.substring(0, 20)}...{tx.txHash.substring(tx.txHash.length - 10)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDate(tx.timestamp)} • Gas: {tx.gasUsed.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <ChartBarIcon className="h-5 w-5 text-green-600" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 text-center">
                <Link 
                  href="#" 
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  View All Transactions →
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* System Status */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">System Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-green-600">System Health</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2">
                  <CheckCircleIcon className="h-5 w-5 text-green-600" />
                  <span className="text-sm">All systems operational</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">Last updated 2 minutes ago</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-blue-600">Blockchain Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2">
                  <CheckCircleIcon className="h-5 w-5 text-blue-600" />
                  <span className="text-sm">Network synchronized</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">Latest block: #{recentTransactions[0]?.blockNumber}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-orange-600">Data Integrity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2">
                  <ClockIcon className="h-5 w-5 text-orange-600" />
                  <span className="text-sm">Verification in progress</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">Daily integrity check running</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}