import type { Eip1193Provider } from "ethers";

export interface MetaMaskProvider extends Eip1193Provider {
  isMetaMask?: boolean;
  isBraveWallet?: boolean;
  providers?: MetaMaskProvider[];
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
}

declare global {
  interface Window {
    ethereum?: MetaMaskProvider;
  }
}

/**
 * Returns the injected MetaMask EIP-1193 provider if available.
 */
export function getMetaMaskProvider(): MetaMaskProvider | null {
  if (typeof window === "undefined" || !window.ethereum) {
    return null;
  }

  const { ethereum } = window;
  if (Array.isArray(ethereum.providers) && ethereum.providers.length > 0) {
    const mm = ethereum.providers.find(
      (provider) => provider.isMetaMask && !provider.isBraveWallet,
    );
    if (mm) return mm;
  }

  if (ethereum.isMetaMask) {
    return ethereum;
  }

  return null;
}

export function formatAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
