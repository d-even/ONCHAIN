'use client';

import { useState } from 'react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { WalletConnect } from '../components/ui/WalletConnect';
import Link from 'next/link';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';

export default function WalletAuthPage() {
  const [connectedWallet, setConnectedWallet] = useState<any>(null);

  const handleWalletConnect = (address: string, role: string) => {
    setConnectedWallet({ address, role });
  };

  const handleWalletDisconnect = () => {
    setConnectedWallet(null);
  };

  const getRoleInfo = (role: string) => {
    switch (role) {
      case 'admin':
        return {
          title: 'Admin Access',
          description: 'You have administrative privileges to manage the entire system.',
          features: ['Register distributors and users', 'Supply goods to distributors', 'View system analytics', 'Monitor all transactions'],
          dashboardLink: '/admin',
          color: 'red'
        };
      case 'distributor':
        return {
          title: 'Distributor Access',
          description: 'You can manage inventory and distribute goods to registered users.',
          features: ['View received supplies', 'Distribute goods to users', 'Track inventory', 'View transaction history'],
          dashboardLink: '/distributor',
          color: 'blue'
        };
      case 'user':
        return {
          title: 'User Access',
          description: 'You can check your quota and distribution history.',
          features: ['Check quota status', 'View distribution history', 'Access digital receipts', 'Track allocations'],
          dashboardLink: '/beneficiary',
          color: 'green'
        };
      default:
        return {
          title: 'Public Access',
          description: 'You have access to public transparency features.',
          features: ['View supply tracking', 'Access public analytics', 'Monitor system activity', 'Verify transactions'],
          dashboardLink: '/tracking',
          color: 'gray'
        };
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center space-x-2 text-gray-600 hover:text-gray-900">
              <ArrowLeftIcon className="h-5 w-5" />
              <span>Back to Home</span>
            </Link>
            <h1 className="text-xl font-bold text-gray-900">
              Wallet Authentication
            </h1>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {!connectedWallet ? (
          /* Wallet Connection Section */
          <div className="text-center">
            <div className="mb-8">
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100">
                <svg className="h-8 w-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h2 className="mt-4 text-2xl font-bold text-gray-900">
                Connect Your Wallet
              </h2>
              <p className="mt-2 text-gray-600 max-w-md mx-auto">
                Connect your Web3 wallet to access the ration distribution system. 
                Your role will be automatically detected based on your wallet address.
              </p>
            </div>

            <Card className="max-w-md mx-auto">
              <div className="p-6">
                <WalletConnect 
                  onConnect={handleWalletConnect}
                  onDisconnect={handleWalletDisconnect}
                  showRole={false}
                />
              </div>
            </Card>

            {/* System Information */}
            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <div className="p-6 text-left">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">
                    🔐 Secure Authentication
                  </h3>
                  <ul className="text-sm text-gray-600 space-y-2">
                    <li>• No passwords or usernames required</li>
                    <li>• Cryptographic signature verification</li>
                    <li>• Automatic role detection</li>
                    <li>• Secure session management</li>
                  </ul>
                </div>
              </Card>

              <Card>
                <div className="p-6 text-left">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">
                    🎯 Role-Based Access
                  </h3>
                  <ul className="text-sm text-gray-600 space-y-2">
                    <li>• Admin: Full system management</li>
                    <li>• Distributor: Inventory & distribution</li>
                    <li>• User: Quota & history tracking</li>
                    <li>• Public: Transparency & analytics</li>
                  </ul>
                </div>
              </Card>
            </div>
          </div>
        ) : (
          /* Connected State */
          <div className="text-center">
            <div className="mb-8">
              <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100">
                <svg className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="mt-4 text-2xl font-bold text-gray-900">
                Wallet Connected Successfully!
              </h2>
              <p className="mt-2 text-gray-600">
                Your wallet has been connected and authenticated.
              </p>
            </div>

            {/* Wallet Info Card */}
            <Card className="max-w-2xl mx-auto mb-8">
              <div className="p-6">
                <WalletConnect 
                  onConnect={handleWalletConnect}
                  onDisconnect={handleWalletDisconnect}
                  showRole={true}
                  className="justify-center mb-6"
                />

                {(() => {
                  const roleInfo = getRoleInfo(connectedWallet.role);
                  return (
                    <div className="text-left">
                      <h3 className="text-lg font-medium mb-3 text-blue-600">
                        {roleInfo.title}
                      </h3>
                      <p className="text-gray-600 mb-4">
                        {roleInfo.description}
                      </p>
                      
                      <div className="mb-6">
                        <h4 className="text-sm font-medium text-gray-900 mb-2">Available Features:</h4>
                        <ul className="text-sm text-gray-600 space-y-1">
                          {roleInfo.features.map((feature, index) => (
                            <li key={index}>• {feature}</li>
                          ))}
                        </ul>
                      </div>

                      <Link href={roleInfo.dashboardLink}>
                        <Button className="w-full bg-blue-600 hover:bg-blue-700">
                          Access Your Dashboard
                        </Button>
                      </Link>
                    </div>
                  );
                })()}
              </div>
            </Card>

            {/* Quick Links */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link href="/tracking">
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <div className="p-4 text-center">
                    <h3 className="font-medium text-gray-900">Supply Tracking</h3>
                    <p className="text-sm text-gray-600 mt-1">View all transactions</p>
                  </div>
                </Card>
              </Link>

              <Link href="/dashboard">
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <div className="p-4 text-center">
                    <h3 className="font-medium text-gray-900">Public Dashboard</h3>
                    <p className="text-sm text-gray-600 mt-1">System overview</p>
                  </div>
                </Card>
              </Link>

              <Link href="/">
                <Card className="hover:shadow-md transition-shadow cursor-pointer">
                  <div className="p-4 text-center">
                    <h3 className="font-medium text-gray-900">Home</h3>
                    <p className="text-sm text-gray-600 mt-1">Back to main page</p>
                  </div>
                </Card>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}