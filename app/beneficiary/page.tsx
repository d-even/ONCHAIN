"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { WalletConnect } from '../components/ui/WalletConnect';
import { WalletAuthService } from '../lib/auth';
import { blockchainUtils } from '../lib/blockchain';

export default function BeneficiaryPage() {
  const [wallet, setWallet] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const existing = WalletAuthService.getCurrentWallet();
    if (existing && existing.isConnected) {
      setWallet(existing);
    }
    setLoading(false);
  }, []);

  const handleWalletConnect = (address: string, role?: string) => {
    setWallet({ address, role, isConnected: true });
    setLoading(false);
  };

  const handleWalletDisconnect = () => {
    WalletAuthService.disconnect();
    setWallet(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-24 w-24 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading beneficiary portal...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Admin-style Navbar (shared look) */}
      <header className="bg-yellow-400 border-t-4 border-purple-600 py-4 px-8">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-extrabold tracking-wide text-black">RATION-ONCHAIN</h1>

          {wallet && wallet.isConnected ? (
            <div className="relative flex flex-col items-end">
              <span className="text-xs font-bold tracking-widest text-black mb-1">BENEFICIARY</span>
              <div className="relative inline-flex items-center justify-center px-4 py-2 bg-white border-2 border-black text-sm font-mono font-bold text-black">
                {blockchainUtils.formatAddress(wallet.address)}
              </div>
              <div className="flex items-center justify-end mt-1">
                <div className="w-24 h-[2px] bg-black mr-1" />
                <div className="w-[2px] h-4 bg-black" />
              </div>
            </div>
          ) : (
            <div>
              <WalletConnect onConnect={handleWalletConnect} onDisconnect={handleWalletDisconnect} showRole={false} />
            </div>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {!wallet || !wallet.isConnected ? (
          <Card className="text-center p-8">
            <h2 className="text-2xl font-bold mb-4">Connect your wallet</h2>
            <p className="text-gray-600 mb-6">Connect to access your beneficiary dashboard.</p>
            <div className="flex justify-center">
              <WalletConnect onConnect={handleWalletConnect} showRole={false} />
            </div>
            <div className="mt-6">
              <Link href="/">
                <Button variant="secondary">Back Home</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="space-y-6">
            <Card>
              <div className="p-6">
                <h3 className="text-xl font-bold">Welcome</h3>
                <p className="text-sm text-gray-600">Connected as {blockchainUtils.formatAddress(wallet.address)}</p>
              </div>
            </Card>

            <Card>
              <div className="p-6">
                <h3 className="text-lg font-medium">Your Ration Info</h3>
                <p className="text-gray-600">(Ration details will appear here once registered)</p>
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
