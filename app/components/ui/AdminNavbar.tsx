"use client";

import { WalletConnect } from './WalletConnect';
import Link from 'next/link';
import { blockchainUtils } from '../../lib/blockchain';

type Props = {
  wallet: any;
  onDisconnect?: () => void;
  onConnect?: (address: string, role: string) => void;
};

export default function AdminNavbar({ wallet, onDisconnect, onConnect }: Props) {
  return (
    <div className="bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-600">Administrator control panel</p>
          </div>

          <div className="text-right">
            {wallet && wallet.isConnected ? (
              <div className="mb-2">
                <p className="text-sm text-gray-500">Connected Address</p>
                <div className="inline-flex items-center justify-center px-4 py-2 bg-white border-2 border-black text-sm font-mono font-bold text-black">
                  {blockchainUtils.formatAddress(wallet.address)}
                </div>
              </div>
            ) : null}

            <WalletConnect
              onConnect={onConnect}
              onDisconnect={onDisconnect}
              showRole={true}
              className="justify-end"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
