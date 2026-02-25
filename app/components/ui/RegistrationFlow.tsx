'use client';

import { useState } from 'react';
import { WalletConnect } from './WalletConnect';
import { Button } from './Button';
import { Card } from './Card';
import { Input } from './Input';
import { ArrowLeftIcon, CheckCircleIcon, UserIcon, CreditCardIcon } from '@heroicons/react/24/outline';

interface RegistrationFlowProps {
  userType: 'citizen' | 'distributor';
  onClose: () => void;
  onSuccess: (data: any) => void;
}

interface AadhaarData {
  uid: string;
  name: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  timestamp: string;
}

export function RegistrationFlow({ userType, onClose, onSuccess }: RegistrationFlowProps) {
  // QR-based Aadhaar scan temporarily disabled
  const [step, setStep] = useState<'wallet' | 'details' | 'complete'>('wallet');
  const [aadhaarData, setAadhaarData] = useState<AadhaarData | null>(null);
  const [walletAddress, setWalletAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [additionalData, setAdditionalData] = useState({
    phone: '',
    email: '',
    shopName: '', // for distributors
    shopAddress: '', // for distributors
    licenseNumber: '' // for distributors
  });

  // QR scan handler & address builder are kept for future use but disabled from UI
  // const handleQRScan = (qrData: string) => { ... }
  // const buildAddress = (element: Element): string => { ... };

  const handleWalletConnect = async (address: string, role: string) => {
    setWalletAddress(address);

    // Submit registration request to blockchain service
    try {
      const roleId = userType === 'citizen' ? 1 : 2;
      const metadata = JSON.stringify({ additionalData, aadhaar: aadhaarData });
      // Call BlockchainService via window (importing here causes circular issues in some setups)
      const { BlockchainService } = (await import('../../app/lib/blockchain')) as any;
      const result = await BlockchainService.submitRegistration(roleId, metadata);

      // Inform parent that registration request was submitted and is pending
      const registrationData = {
        userType,
        aadhaar: aadhaarData,
        walletAddress: address,
        additionalData,
        registrationDate: new Date().toISOString(),
        pending: true,
        txHash: result.txHash
      };

      onSuccess(registrationData);
    } catch (error) {
      console.error('Failed to submit registration request:', error);
      alert('Failed to submit registration request. Please try again.');
    }
  };

  const handleRegistration = async () => {
    // Temporarily allow registration without Aadhaar QR data
    if (!walletAddress) return;

    setLoading(true);
    
    try {
      // Simulate API call - replace with actual blockchain registration
      const registrationData = {
        userType,
        aadhaar: aadhaarData, // may be null while QR feature is disabled
        walletAddress,
        additionalData,
        registrationDate: new Date().toISOString()
      };

      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      // In real implementation, this would call smart contract
      console.log('Registration data:', registrationData);
      
      setStep('complete');
      
      // Auto-close after success
      setTimeout(() => {
        onSuccess(registrationData);
      }, 3000);
      
    } catch (error) {
      console.error('Registration error:', error);
      alert('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (name: string, value: string) => {
    setAdditionalData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-lg">
        {step === 'wallet' && (
          <Card className="bg-white">
            <div className="p-6">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <h3 className="text-lg font-bold text-gray-900">Step 1: Connect Wallet</h3>
                </div>
              </div>

              {/* Aadhaar confirmation temporarily disabled */}

              {/* Wallet Connection */}
              <div className="text-center">
                <UserIcon className="h-12 w-12 text-blue-600 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-gray-900 mb-2">
                  Connect Your Wallet
                </h4>
                <p className="text-sm text-gray-600 mb-6">
                  Connect your Web3 wallet to complete {userType} registration
                </p>

                <WalletConnect
                  onConnect={handleWalletConnect}
                  onDisconnect={() => setWalletAddress('')}
                  showRole={false}
                />

                <div className="mt-4">
                  <Button
                    onClick={onClose}
                    variant="outline"
                    className="w-full"
                  >
                    Cancel Registration
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {step === 'details' && (
          <Card className="bg-white">
            <div className="p-6">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => setStep('wallet')}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <ArrowLeftIcon className="h-5 w-5" />
                  </button>
                  <h3 className="text-lg font-bold text-gray-900">Step 2: Additional Details</h3>
                </div>
              </div>

              {/* Form */}
              <div className="space-y-4">
                {/* Common Fields */}
                <Input
                  label="Phone Number"
                  type="tel"
                  value={additionalData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  placeholder="Enter your mobile number"
                  required
                />

                <Input
                  label="Email Address"
                  type="email"
                  value={additionalData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="Enter your email address"
                  required
                />

                {/* Distributor-specific fields */}
                {userType === 'distributor' && (
                  <>
                    <Input
                      label="Shop/Store Name"
                      value={additionalData.shopName}
                      onChange={(e) => handleInputChange('shopName', e.target.value)}
                      placeholder="Enter your shop name"
                      required
                    />

                    <Input
                      label="Shop Address"
                      value={additionalData.shopAddress}
                      onChange={(e) => handleInputChange('shopAddress', e.target.value)}
                      placeholder="Enter your shop address"
                      required
                    />

                    <Input
                      label="License Number"
                      value={additionalData.licenseNumber}
                      onChange={(e) => handleInputChange('licenseNumber', e.target.value)}
                      placeholder="Enter your trade license number"
                      required
                    />
                  </>
                )}
              </div>

              {/* Summary */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Registration Summary:</h4>
                <div className="text-sm text-gray-600 space-y-1">
                  <p>• Type: {userType === 'citizen' ? 'Citizen/Beneficiary' : 'Distributor'}</p>
                  <p>• Name: {aadhaarData?.name || 'N/A (QR not used)'}</p>
                  <p>• Wallet: {walletAddress.slice(0, 8)}...{walletAddress.slice(-6)}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-6 space-y-3">
                <Button
                  onClick={handleRegistration}
                  loading={loading}
                  disabled={!additionalData.phone || !additionalData.email || 
                    (userType === 'distributor' && (!additionalData.shopName || !additionalData.shopAddress || !additionalData.licenseNumber))}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  Complete Registration
                </Button>

                <Button
                  onClick={onClose}
                  variant="outline"
                  className="w-full"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </Card>
        )}

        {step === 'complete' && (
          <Card className="bg-white">
            <div className="p-6 text-center">
              <CheckCircleIcon className="h-16 w-16 text-green-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Registration Successful!
              </h3>
              <p className="text-sm text-gray-600 mb-6">
                Your {userType} registration has been completed and recorded on the blockchain.
              </p>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <div className="text-sm text-green-800">
                  <p><strong>Registration ID:</strong> {Date.now()}</p>
                  <p><strong>Wallet:</strong> {walletAddress.slice(0, 8)}...{walletAddress.slice(-6)}</p>
                  <p><strong>Status:</strong> Pending Admin Approval</p>
                </div>
              </div>

              <div className="text-xs text-gray-500">
                Redirecting to dashboard in 3 seconds...
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}