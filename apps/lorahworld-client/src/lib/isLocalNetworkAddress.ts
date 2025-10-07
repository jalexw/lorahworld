function isLocalNetworkAddress(address: string): boolean {
  return /^192\.168\.\d+\.\d+$/.test(address);
}

export { isLocalNetworkAddress, isLocalNetworkAddress as default };
