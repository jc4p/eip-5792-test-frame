import { sdk } from '@farcaster/miniapp-sdk'

export async function initializeFrame() {
  console.log('🔧 Initializing frame...');
  const context = await sdk.context
  console.log('📋 Context received:', context);

  if (!context || !context.user) {
    console.log('❌ Not in mini app context')
    return
  }

  const user = context.user
  console.log('👤 User:', user);

  window.userFid = user.fid;
  window.frameContext = context;

  console.log('✅ Frame ready, calling sdk.actions.ready()');
  await sdk.actions.ready();
  console.log('✅ SDK actions ready complete');
}

export async function getWalletAddress() {
  console.log('🔍 Getting wallet address...');
  console.log('📱 SDK wallet available:', !!sdk.wallet);
  console.log('🔗 SDK wallet ethProvider available:', !!sdk.wallet?.ethProvider);
  
  if (!sdk.wallet?.ethProvider) {
    console.error('❌ Wallet not available in mini app context');
    throw new Error('Wallet not available in mini app context');
  }

  console.log('🔐 Requesting accounts...');
  const accounts = await sdk.wallet.ethProvider.request({
    method: 'eth_requestAccounts'
  });
  console.log('📝 Accounts received:', accounts);
  
  if (!accounts || !accounts[0]) {
    console.error('❌ No wallet connected');
    throw new Error('No wallet connected');
  }

  console.log('✅ Wallet address:', accounts[0]);
  return accounts[0];
}

export async function switchToBase() {
  if (!sdk.wallet?.ethProvider) {
    throw new Error('Wallet not available in mini app context');
  }

  await sdk.wallet.ethProvider.request({
    method: 'wallet_switchEthereumChain',
    params: [{ chainId: '0x2105' }]
  });
}

export async function sendBatchTransaction(calls) {
  if (!sdk.wallet?.ethProvider) {
    throw new Error('Wallet not available in mini app context');
  }

  const walletAddress = await getWalletAddress();

  try {
    const result = await sdk.wallet.ethProvider.request({
      method: 'wallet_sendCalls',
      params: [{
        version: '1.0',
        chainId: '0x2105',
        from: walletAddress,
        calls: calls,
        atomicRequired: false
      }]
    });

    console.log('Batch transaction request sent:', result);
    return result;
  } catch (error) {
    console.error('Error sending batch transaction:', error);
    
    if (error.message?.includes('not supported') || error.code === -32601) {
      throw new Error('Wallet does not support EIP-5792 batch transactions. Please use a compatible wallet.');
    }
    
    throw error;
  }
}