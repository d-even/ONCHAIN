import { ethers } from 'ethers';
import { randomBytes } from 'crypto';
import { User } from '@/app/types';

const ADMIN_ADDRESS = '0x30e77463369433E6D3d33873C1CCD965ca308440';
const OTP_EXPIRY_TIME = 5 * 60 * 1000; // 5 minutes

interface WalletAuth {
  address: string;
  isConnected: boolean;
  role: 'admin' | 'distributor' | 'user' | 'public';
  signature?: string;
  nonce?: string;
}

interface OTPData {
  code: string;
  phoneNumber: string;
  beneficiaryId: string;
  expiresAt: Date;
  attempts: number;
}

// In-memory storage (in production, use Redis or database)
const otpStorage = new Map<string, OTPData>();
const nonceStorage = new Map<string, { nonce: string; expiresAt: Date }>();

// Wallet connection state
let currentWallet: WalletAuth | null = null;

export class WalletAuthService {
  
  /**
   * Connect to user's wallet (MetaMask, etc.)
   */
  static async connectWallet(): Promise<WalletAuth> {
    try {
      // Check if wallet is available
      if (typeof window === 'undefined' || !window.ethereum) {
        throw new Error('Please install MetaMask or another Web3 wallet');
      }

      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });

      if (!accounts || accounts.length === 0) {
        throw new Error('No accounts found. Please connect your wallet.');
      }

      const address = accounts[0];
      const role = this.determineUserRole(address);
      
      const walletAuth: WalletAuth = {
        address,
        isConnected: true,
        role
      };

      currentWallet = walletAuth;
      
      // Store in localStorage for persistence
      if (typeof window !== 'undefined') {
        localStorage.setItem('walletAuth', JSON.stringify(walletAuth));
      }

      return walletAuth;
    } catch (error: any) {
      console.error('Failed to connect wallet:', error);
      throw new Error(error.message || 'Failed to connect wallet');
    }
  }

  /**
   * Disconnect wallet
   */
  static disconnectWallet(): void {
    currentWallet = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('walletAuth');
      localStorage.removeItem('walletSignature');
    }
  }

  /**
   * Get current wallet connection
   */
  static getCurrentWallet(): WalletAuth | null {
    if (currentWallet) {
      return currentWallet;
    }

    // Try to restore from localStorage
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('walletAuth');
      if (stored) {
        try {
          currentWallet = JSON.parse(stored);
          return currentWallet;
        } catch (error) {
          console.error('Failed to parse stored wallet auth:', error);
        }
      }
    }

    return null;
  }

  /**
   * Determine user role based on wallet address
   */
  static determineUserRole(address: string): 'admin' | 'distributor' | 'user' | 'public' {
    const lowerAddress = address.toLowerCase();
    const adminAddress = ADMIN_ADDRESS.toLowerCase();
    
    if (lowerAddress === adminAddress) {
      return 'admin';
    }
    
    return 'public';
  }

  /**
   * Generate nonce for signature verification
   */
  static generateNonce(address: string): string {
    const nonce = randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    
    nonceStorage.set(address, { nonce, expiresAt });
    return nonce;
  }

  /**
   * Verify wallet signature
   */
  static async verifySignature(
    address: string, 
    message: string, 
    signature: string
  ): Promise<boolean> {
    try {
      const recoveredAddress = ethers.verifyMessage(message, signature);
      return recoveredAddress.toLowerCase() === address.toLowerCase();
    } catch (error) {
      console.error('Signature verification failed:', error);
      return false;
    }
  }

  /**
   * Sign message for authentication
   */
  static async signAuthMessage(address: string): Promise<string> {
    try {
      if (typeof window === 'undefined' || !window.ethereum) {
        throw new Error('Wallet not available');
      }

      const nonce = this.generateNonce(address);
      const message = `Sign this message to authenticate with Ration Distribution System.\n\nAddress: ${address}\nNonce: ${nonce}\nTimestamp: ${new Date().toISOString()}`;
      
      const signature = await window.ethereum.request({
        method: 'personal_sign',
        params: [message, address]
      });

      if (await this.verifySignature(address, message, signature)) {
        // Store signature for session
        if (typeof window !== 'undefined') {
          localStorage.setItem('walletSignature', JSON.stringify({
            address,
            signature,
            message,
            timestamp: new Date().toISOString()
          }));
        }
        return signature;
      } else {
        throw new Error('Signature verification failed');
      }
    } catch (error: any) {
      console.error('Failed to sign message:', error);
      throw new Error(error.message || 'Failed to sign authentication message');
    }
  }

  /**
   * Check if wallet is authenticated
   */
  static isAuthenticated(): boolean {
    const wallet = this.getCurrentWallet();
    if (!wallet || !wallet.isConnected) {
      return false;
    }

    // Check if we have a valid signature
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('walletSignature');
      if (stored) {
        try {
          const sigData = JSON.parse(stored);
          const sigTime = new Date(sigData.timestamp).getTime();
          const now = new Date().getTime();
          
          // Signature valid for 24 hours
          return (now - sigTime) < (24 * 60 * 60 * 1000);
        } catch (error) {
          console.error('Failed to parse stored signature:', error);
        }
      }
    }

    return false;
  }

  /**
   * Get wallet provider for transactions
   */
  static async getProvider(): Promise<ethers.BrowserProvider | null> {
    try {
      if (typeof window === 'undefined' || !window.ethereum) {
        return null;
      }
      
      return new ethers.BrowserProvider(window.ethereum);
    } catch (error) {
      console.error('Failed to get provider:', error);
      return null;
    }
  }

  /**
   * Get signer for transactions
   */
  static async getSigner(): Promise<ethers.JsonRpcSigner | null> {
    try {
      const provider = await this.getProvider();
      if (!provider) return null;
      
      return await provider.getSigner();
    } catch (error) {
      console.error('Failed to get signer:', error);
      return null;
    }
  }

  /**
   * Switch to correct network if needed
   */
  static async switchNetwork(chainId: string = '0x1'): Promise<boolean> {
    try {
      if (typeof window === 'undefined' || !window.ethereum) {
        return false;
      }

      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId }]
      });

      return true;
    } catch (error: any) {
      // If network doesn't exist, add it
      if (error.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId,
              chainName: 'Ethereum Mainnet',
              rpcUrls: ['https://mainnet.infura.io/v3/YOUR_INFURA_KEY'],
              nativeCurrency: {
                name: 'Ethereum',
                symbol: 'ETH',
                decimals: 18
              },
              blockExplorerUrls: ['https://etherscan.io']
            }]
          });
          return true;
        } catch (addError) {
          console.error('Failed to add network:', addError);
          return false;
        }
      }
      console.error('Failed to switch network:', error);
      return false;
    }
  }

  /**
   * Generate OTP for beneficiary authentication
   */
  static generateOTP(phoneNumber: string, beneficiaryId: string): string {
    const code = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_TIME);
    
    const otpData: OTPData = {
      code,
      phoneNumber,
      beneficiaryId,
      expiresAt,
      attempts: 0
    };
    
    otpStorage.set(phoneNumber, otpData);
    
    // In production, send SMS here
    console.log(`OTP for ${phoneNumber}: ${code}`);
    
    return code;
  }

  /**
   * Verify OTP
   */
  static verifyOTP(phoneNumber: string, code: string, beneficiaryId: string): {
    success: boolean;
    message: string;
  } {
    const otpData = otpStorage.get(phoneNumber);
    
    if (!otpData) {
      return { success: false, message: 'No OTP found for this number' };
    }
    
    if (otpData.beneficiaryId !== beneficiaryId) {
      return { success: false, message: 'Invalid beneficiary ID' };
    }
    
    if (Date.now() > otpData.expiresAt.getTime()) {
      otpStorage.delete(phoneNumber);
      return { success: false, message: 'OTP expired' };
    }
    
    if (otpData.attempts >= 3) {
      otpStorage.delete(phoneNumber);
      return { success: false, message: 'Too many attempts. Please generate new OTP' };
    }
    
    if (otpData.code !== code) {
      otpData.attempts++;
      return { success: false, message: 'Invalid OTP' };
    }
    
    // OTP verified successfully
    otpStorage.delete(phoneNumber);
    return { success: true, message: 'OTP verified successfully' };
  }

  /**
   * Generate QR code data for beneficiary authentication
   */
  static generateQRData(beneficiaryId: string, month: string): string {
    const timestamp = Date.now();
    const nonce = randomBytes(16).toString('hex');
    
    const data = {
      beneficiaryId,
      month,
      timestamp,
      nonce,
      type: 'ration_auth'
    };
    
    return Buffer.from(JSON.stringify(data)).toString('base64');
  }

  /**
   * Verify QR code data
   */
  static verifyQRData(qrData: string): {
    success: boolean;
    message: string;
    beneficiaryId?: string;
    month?: string;
  } {
    try {
      const decoded = JSON.parse(Buffer.from(qrData, 'base64').toString());
      
      // Check if QR code is not too old (5 minutes)
      if (Date.now() - decoded.timestamp > 5 * 60 * 1000) {
        return { success: false, message: 'QR code expired' };
      }
      
      if (decoded.type !== 'ration_auth') {
        return { success: false, message: 'Invalid QR code' };
      }
      
      return {
        success: true,
        message: 'QR code verified',
        beneficiaryId: decoded.beneficiaryId,
        month: decoded.month
      };
    } catch (error) {
      return { success: false, message: 'Invalid QR code format' };
    }
  }

  /**
   * Send SMS verification (mock implementation)
   */
  static async sendSMSVerification(phoneNumber: string, message: string): Promise<boolean> {
    // In production, integrate with SMS service like Twilio, AWS SNS, etc.
    console.log(`SMS to ${phoneNumber}: ${message}`);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return true; // Assume success
  }

  /**
   * Generate session token for temporary access
   */
  static generateSessionToken(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Check if user has required role
   */
  static hasRole(userRole: string, requiredRoles: string[]): boolean {
    return requiredRoles.includes(userRole);
  }

  /**
   * Clean expired OTPs (should be run periodically)
   */
  static cleanExpiredOTPs(): void {
    const now = Date.now();
    for (const [phoneNumber, otpData] of otpStorage.entries()) {
      if (now > otpData.expiresAt.getTime()) {
        otpStorage.delete(phoneNumber);
      }
    }
  }
}

// Utility functions
export const authUtils = {
  /**
   * Extract token from Authorization header
   */
  extractTokenFromHeader: (authHeader: string | undefined): string | null => {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.substring(7);
  },

  /**
   * Generate random password
   */
  generateRandomPassword: (length: number = 12): string => {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  },

  /**
   * Validate phone number format
   */
  isValidPhoneNumber: (phone: string): boolean => {
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return phoneRegex.test(phone);
  },

  /**
   * Validate email format
   */
  isValidEmail: (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
};