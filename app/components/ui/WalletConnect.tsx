'use client';

import { useState, useEffect } from 'react';
import { Button } from './Button';
import { WalletAuthService } from '../../lib/auth';
import { blockchainUtils } from '../../lib/blockchain';

interface WalletConnectProps {
  onConnect?: (address: string, role: string) => void;
  onDisconnect?: () => void;
  showRole?: boolean;
  className?: string;
}

export function WalletConnect({ 
  onConnect, 
  onDisconnect, 
  showRole = true, 
  className = '' 
}: WalletConnectProps) {
  const [wallet, setWallet] = useState<any>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    // Check for existing wallet connection on mount
    const existingWallet = WalletAuthService.getCurrentWallet();
    if (existingWallet && existingWallet.isConnected) {
      setWallet(existingWallet);
    }

    // Listen for account changes
    if (typeof window !== 'undefined' && window.ethereum) {
      const handleAccountsChanged = (accounts: string[]) => {
        if (accounts.length === 0) {
          handleDisconnect();
        } else if (accounts[0] !== wallet?.address) {
          // Account changed, reconnect
          handleConnect();
        }
      };

      const handleChainChanged = () => {
        // Reload the page when chain changes
        window.location.reload();
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      return () => {
        if (window.ethereum && window.ethereum.removeListener) {
          window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
          window.ethereum.removeListener('chainChanged', handleChainChanged);
        }
      };
    }
  }, [wallet?.address]);

  const handleConnect = async () => {
    try {
      setConnecting(true);
      setError('');

      // Check if MetaMask is installed
      if (typeof window === 'undefined' || !window.ethereum) {
        throw new Error('Please install MetaMask to connect your wallet');
      }

      const walletAuth = await WalletAuthService.connectWallet();
      
      // Sign authentication message
      await WalletAuthService.signAuthMessage(walletAuth.address);
      
      setWallet(walletAuth);
      
      if (onConnect) {
        onConnect(walletAuth.address, walletAuth.role);
      }
    } catch (error: any) {
      console.error('Wallet connection failed:', error);
      setError(error.message || 'Failed to connect wallet');
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = () => {
    WalletAuthService.disconnectWallet();
    setWallet(null);
    setError('');
    
    if (onDisconnect) {
      onDisconnect();
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return 'bg-red-100 text-red-800';
      case 'distributor':
        return 'bg-blue-100 text-blue-800';
      case 'user':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin':
        return 'Admin';
      case 'distributor':
        return 'Distributor';
      case 'user':
        return 'User';
      default:
        return 'Public';
    }
  };

  if (wallet && wallet.isConnected) {
    return (
      <div className={`flex items-center space-x-4 ${className}`}>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
          <div>
            <p className="text-sm font-medium text-gray-900">
              {blockchainUtils.formatAddress(wallet.address)}
            </p>
            {showRole && (
              <span className={`inline-block px-2 py-1 text-xs rounded-full ${getRoleColor(wallet.role)}`}>
                {getRoleLabel(wallet.role)}
              </span>
            )}
          </div>
        </div>
        
        <Button 
          variant="secondary" 
          onClick={handleDisconnect}
          className="text-sm"
        >
          Disconnect
        </Button>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}
      
      <div className="flex flex-col space-y-2">
        <Button 
          onClick={handleConnect} 
          disabled={connecting}
          className="flex items-center space-x-2"
        >
          {connecting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0C5.374 0 0 5.374 0 12s5.374 12 12 12 12-5.374 12-12S18.626 0 12 0zm5.568 8.16c-.318 1.136-1.164 2.013-2.298 2.347-.444.131-.9.197-1.353.197-.828 0-1.642-.197-2.378-.579L10.4 11.2c-.318.318-.735.493-1.173.493-.437 0-.855-.175-1.173-.493-.318-.318-.493-.736-.493-1.173s.175-.855.493-1.173L9.227 7.68c-.382-.736-.579-1.55-.579-2.378 0-.453.066-.909.197-1.353.334-1.134 1.211-1.98 2.347-2.298C11.522 1.582 11.758 1.5 12 1.5s.478.082.808.151c1.136.318 2.013 1.164 2.347 2.298.131.444.197.9.197 1.353 0 .828-.197 1.642-.579 2.378l1.173 1.173c.318.318.493.736.493 1.173s-.175.855-.493 1.173c-.318.318-.736.493-1.173.493-.438 0-.855-.175-1.173-.493L12.435 9.92c-.736.382-1.55.579-2.378.579-.453 0-.909-.066-1.353-.197-1.134-.334-1.98-1.211-2.298-2.347C6.335 7.627 6.253 7.391 6.253 7.149s.082-.478.151-.808z"/>
              </svg>
              <span>Connect Wallet</span>
            </>
          )}
        </Button>
        
        <p className="text-xs text-gray-500 text-center">
          Connect your MetaMask or other Web3 wallet to continue
        </p>
      </div>
    </div>
  );
}