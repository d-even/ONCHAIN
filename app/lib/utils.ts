import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO } from 'date-fns';
import { FoodQuota } from '@/app/types';

/**
 * Combines class names using clsx and tailwind-merge
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency values
 */
export function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

/**
 * Format dates in a consistent manner
 */
export function formatDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, 'PPP'); // Example: Jan 1, 2023
}

/**
 * Format dates for datetime-local input
 */
export function formatDateForInput(date: Date | string): string {
  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  return format(dateObj, "yyyy-MM-dd'T'HH:mm");
}

/**
 * Format month for display
 */
export function formatMonth(month: string): string {
  const [year, monthNum] = month.split('-');
  const date = new Date(parseInt(year), parseInt(monthNum) - 1);
  return format(date, 'MMMM yyyy');
}

/**
 * Get current month in YYYY-MM format
 */
export function getCurrentMonth(): string {
  return format(new Date(), 'yyyy-MM');
}

/**
 * Generate unique ID
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Generate ration ID with format: RATION-YYYY-XXXXXX
 */
export function generateRationId(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(100000 + Math.random() * 900000);
  return `RATION-${year}-${random}`;
}

/**
 * Generate shop ID with format: SHOP-XXX
 */
export function generateShopId(): string {
  const random = Math.floor(100 + Math.random() * 900);
  return `SHOP-${random}`;
}

/**
 * Calculate total weight of food quota
 */
export function calculateTotalWeight(quota: FoodQuota): number {
  return quota.rice + quota.wheat + quota.sugar + quota.oil;
}

/**
 * Calculate remaining quota
 */
export function calculateRemainingQuota(allocated: FoodQuota, distributed: FoodQuota): FoodQuota {
  return {
    rice: Math.max(0, allocated.rice - distributed.rice),
    wheat: Math.max(0, allocated.wheat - distributed.wheat),
    sugar: Math.max(0, allocated.sugar - distributed.sugar),
    oil: Math.max(0, allocated.oil - distributed.oil),
  };
}

/**
 * Check if quota is available for distribution
 */
export function isQuotaAvailable(remainingQuota: FoodQuota): boolean {
  return remainingQuota.rice > 0 || 
         remainingQuota.wheat > 0 || 
         remainingQuota.sugar > 0 || 
         remainingQuota.oil > 0;
}

/**
 * Format food quota for display
 */
export function formatFoodQuota(quota: FoodQuota): string {
  const parts = [];
  if (quota.rice > 0) parts.push(`${quota.rice}kg Rice`);
  if (quota.wheat > 0) parts.push(`${quota.wheat}kg Wheat`);
  if (quota.sugar > 0) parts.push(`${quota.sugar}kg Sugar`);
  if (quota.oil > 0) parts.push(`${quota.oil}L Oil`);
  return parts.join(', ') || 'No items';
}

/**
 * Validate food quota values
 */
export function validateFoodQuota(quota: Partial<FoodQuota>): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (quota.rice !== undefined && (quota.rice < 0 || quota.rice > 100)) {
    errors.push('Rice quantity must be between 0 and 100 kg');
  }
  
  if (quota.wheat !== undefined && (quota.wheat < 0 || quota.wheat > 100)) {
    errors.push('Wheat quantity must be between 0 and 100 kg');
  }
  
  if (quota.sugar !== undefined && (quota.sugar < 0 || quota.sugar > 50)) {
    errors.push('Sugar quantity must be between 0 and 50 kg');
  }
  
  if (quota.oil !== undefined && (quota.oil < 0 || quota.oil > 20)) {
    errors.push('Oil quantity must be between 0 and 20 L');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Debounce function for search inputs
 */
export function debounce<T extends (...args: any[]) => void>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Convert file to base64
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
}

/**
 * Download data as JSON file
 */
export function downloadJSON(data: any, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Copy text to clipboard
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textArea);
    return success;
  }
}

/**
 * Get status color for different states
 */
export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    // Dispatch statuses
    'dispatched': 'bg-blue-100 text-blue-800',
    'in_transit': 'bg-yellow-100 text-yellow-800',
    'delivered': 'bg-green-100 text-green-800',
    'confirmed': 'bg-green-100 text-green-800',
    
    // General statuses
    'active': 'bg-green-100 text-green-800',
    'inactive': 'bg-red-100 text-red-800',
    'pending': 'bg-yellow-100 text-yellow-800',
    'completed': 'bg-green-100 text-green-800',
    'failed': 'bg-red-100 text-red-800',
    
    // Distribution statuses
    'partially_completed': 'bg-orange-100 text-orange-800',
  };
  
  return colors[status] || 'bg-gray-100 text-gray-800';
}

/**
 * Validate Indian phone number
 */
export function validateIndianPhone(phone: string): boolean {
  const indianPhoneRegex = /^(\+91|91|0)?[6-9]\d{9}$/;
  return indianPhoneRegex.test(phone.replace(/\s+/g, ''));
}

/**
 * Format Indian phone number
 */
export function formatIndianPhone(phone: string): string {
  const cleaned = phone.replace(/\s+/g, '').replace(/\+91|91|0/, '');
  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
}

/**
 * Calculate percentage
 */
export function calculatePercentage(value: number, total: number): string {
  if (total === 0) return '0%';
  return `${Math.round((value / total) * 100)}%`;
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength)}...`;
}

/**
 * Sort array by multiple fields
 */
export function sortBy<T>(array: T[], ...sortKeys: (keyof T)[]): T[] {
  return array.sort((a, b) => {
    for (const key of sortKeys) {
      const aVal = a[key];
      const bVal = b[key];
      
      if (aVal < bVal) return -1;
      if (aVal > bVal) return 1;
    }
    return 0;
  });
}