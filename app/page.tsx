'use client';

import Link from 'next/link';
import { useState } from 'react';
import { WalletConnect } from './components/ui/WalletConnect';
import { Button } from './components/ui/Button';
import { RegistrationFlow } from './components/ui/RegistrationFlow';

export default function HomePage() {
  const [connectedWallet, setConnectedWallet] = useState<any>(null);
  const [showRegistration, setShowRegistration] = useState<'citizen' | 'distributor' | null>(null);
  const [adminWalletError, setAdminWalletError] = useState('');

  // Admin wallet address that's allowed to connect via header
  const ADMIN_WALLET_ADDRESS = '0x30e77463369433E6D3d33873C1CCD965ca308440';

  const handleAdminWalletConnect = (address: string, role: string) => {
    // Check if the connected wallet is the admin wallet
    if (address.toLowerCase() === ADMIN_WALLET_ADDRESS.toLowerCase()) {
      setConnectedWallet({ address, role });
      setAdminWalletError('');
      // Redirect to admin portal
      window.location.href = '/admin';
    } else {
      setAdminWalletError('Only the admin wallet can connect via this button. Use the registration section below for user access.');
      // Disconnect the wallet since it's not authorized
      setTimeout(() => {
        setAdminWalletError('');
      }, 5000);
    }
  };

  const handleWalletConnect = (address: string, role: string) => {
    setConnectedWallet({ address, role });
  };

  const handleWalletDisconnect = () => {
    setConnectedWallet(null);
  };

  const handleRegistrationClick = (type: 'citizen' | 'distributor') => {
    setShowRegistration(type);
  };

  const handleRegistrationSuccess = (data: any) => {
    console.log('Registration successful:', data);
    setShowRegistration(null);
    // Optionally redirect to appropriate dashboard
    if (data.userType === 'citizen') {
      window.location.href = '/beneficiary';
    } else {
      window.location.href = '/distributor';
    }
  };

  const handleRegistrationClose = () => {
    setShowRegistration(null);
  };

  return (
    <div className="min-h-screen bg-yellow-400">
      {/* Header */}
      <header className="bg-yellow-400 py-6 px-8">
        <div className="flex justify-between items-center">
          <h1 className="text-4xl font-bold text-black">
            RATION-ONCHAIN
          </h1>
          <div className="ml-4 relative">
            {/* Admin-only wallet connection */}
            <WalletConnect 
              onConnect={handleAdminWalletConnect}
              onDisconnect={handleWalletDisconnect}
              showRole={false}
              className="bg-black text-white border-2 border-black px-6 py-3 text-lg font-bold hover:bg-gray-800"
            />
            {/* Admin wallet error message */}
            {adminWalletError && (
              <div className="absolute top-full right-0 mt-2 w-80 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg shadow-lg z-10">
                <div className="text-sm font-medium">
                  {adminWalletError}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex min-h-[calc(100vh-200px)]">
        {/* Left Side - Main Message */}
        <div className="flex-1 flex items-center justify-center bg-yellow-400 px-8">
          <div className="text-center">
            <h2 className="text-6xl md:text-8xl font-bold text-black italic leading-tight">
              GET YOUR GOODS
            </h2>
            <h3 className="text-6xl md:text-8xl font-bold text-black italic mt-4">
              ONCHAIN
            </h3>
          </div>
        </div>

        {/* Right Side - Registration Panel */}
        <div className="w-96 bg-gray-100 border-4 border-black rounded-3xl m-8 p-8 flex flex-col justify-between">
          {/* Register Header */}
          <div>
            <div className="bg-yellow-400 text-black text-2xl font-bold px-6 py-4 rounded-2xl text-center mb-8 border-2 border-black">
              REGISTER NOW !!!
            </div>

            {/* Registration Buttons */}
            <div className="space-y-6">
              <Button 
                onClick={() => handleRegistrationClick('distributor')}
                className="w-full bg-white text-black border-2 border-black px-6 py-4 text-xl font-bold hover:bg-gray-100 rounded-lg"
              >
                DISTRIBUTOR
              </Button>
              
              <Button 
                onClick={() => handleRegistrationClick('citizen')}
                className="w-full bg-white text-black border-2 border-black px-6 py-4 text-xl font-bold hover:bg-gray-100 rounded-lg"
              >
                CITIZEN
              </Button>
            </div>
          </div>

          {/* Bottom Connect Wallet - For regular users */}
          <div className="mt-8">
            <div className="text-center">
              <WalletConnect 
                onConnect={handleWalletConnect}
                onDisconnect={handleWalletDisconnect}
                showRole={true}
                className="bg-black text-white border-2 border-black px-6 py-3 text-lg font-bold hover:bg-gray-800 w-full justify-center"
              />
              
              {connectedWallet && (
                <div className="mt-4 p-3 bg-green-100 border border-green-300 rounded-lg">
                  <div className="text-sm text-green-800 font-medium">
                    Connected as: {connectedWallet.role.toUpperCase()}
                  </div>
                  <div className="text-xs text-green-600 mt-1">
                    {connectedWallet.address.slice(0, 6)}...{connectedWallet.address.slice(-4)}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Links */}
          <div className="mt-6 space-y-2">
            <Link 
              href="/admin" 
              className="block text-center text-sm font-medium text-gray-600 hover:text-black"
            >
              Admin Portal
            </Link>
            <Link 
              href="/tracking" 
              className="block text-center text-sm font-medium text-gray-600 hover:text-black"
            >
              Supply Tracking
            </Link>
            <Link 
              href="/dashboard" 
              className="block text-center text-sm font-medium text-gray-600 hover:text-black"
            >
              Public Dashboard
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-yellow-400 py-4 px-8 border-t-4 border-black">
        <div className="text-center">
          <p className="text-black font-bold text-lg">
            @2026 Build by kohinoor
          </p>
        </div>
      </footer>

      {/* Registration Flow Modal */}
      {showRegistration && (
        <RegistrationFlow
          userType={showRegistration}
          onClose={handleRegistrationClose}
          onSuccess={handleRegistrationSuccess}
        />
      )}
    </div>
  );
}