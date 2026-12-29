export const PHOENIX_EGG_ADDRESS =
  (import.meta.env.VITE_CONTRACT_ADDRESS as string | undefined)?.trim() ?? "";

export const PHOENIX_EGG_ABI = [
  "function mint(address to) public",
  "function authorised(address) view returns (bool)",
  "function hasMinted(address) view returns (bool)",
  "function totalSupply() view returns (uint256)",
  "function MAX_EGGS() view returns (uint256)",
] as const;
