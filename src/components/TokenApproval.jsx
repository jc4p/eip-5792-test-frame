'use client';

import { useState, useEffect } from 'react';
import { encodeFunctionData, maxUint256 } from 'viem';
import { getWalletAddress, sendBatchTransaction, switchToBase } from '@/lib/frame';

const erc20Abi = [
  {
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    name: 'approve',
    outputs: [{ name: '', type: 'bool' }],
    stateMutability: 'nonpayable',
    type: 'function'
  }
];

export function TokenApproval() {
  const [tokens, setTokens] = useState([]);
  const [selectedTokens, setSelectedTokens] = useState([]);
  const [loading, setLoading] = useState(false);
  const [walletAddress, setWalletAddress] = useState(null);
  const [error, setError] = useState(null);
  const [txResult, setTxResult] = useState(null);

  useEffect(() => {
    loadWalletAndTokens();
  }, []);

  const loadWalletAndTokens = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const address = await getWalletAddress();
      setWalletAddress(address);
      
      await switchToBase();
      
      const response = await fetch(`/api/tokens?address=${address}`);
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      setTokens(data.tokens);
    } catch (err) {
      setError(err.message);
      console.error('Error loading wallet and tokens:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTokenSelection = (token, isChecked) => {
    if (isChecked) {
      setSelectedTokens([...selectedTokens, token]);
    } else {
      setSelectedTokens(selectedTokens.filter(t => t.contractAddress !== token.contractAddress));
    }
  };

  const selectRandomTokens = () => {
    const shuffled = [...tokens].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, Math.min(10, tokens.length));
    setSelectedTokens(selected);
  };

  const createBatchApprovalRequest = (tokens, spenderAddress, amount = maxUint256) => {
    return tokens.map(token => {
      const data = encodeFunctionData({
        abi: erc20Abi,
        functionName: 'approve',
        args: [spenderAddress, amount]
      });

      return {
        to: token.contractAddress,
        data: data,
        value: '0x0',
        chainId: '0x2105'
      };
    });
  };

  const handleBatchApproval = async () => {
    if (selectedTokens.length === 0) {
      setError('Please select at least one token');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setTxResult(null);

      const spenderAddress = process.env.NEXT_PUBLIC_SPENDER_ADDRESS;
      if (!spenderAddress) {
        throw new Error('Spender address not configured');
      }

      const batchTransactions = createBatchApprovalRequest(selectedTokens, spenderAddress);
      const result = await sendBatchTransaction(batchTransactions);
      
      setTxResult(result);
      console.log('Batch approval successful:', result);
    } catch (err) {
      setError(err.message);
      console.error('Error in batch approval:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBatchRevoke = async () => {
    if (selectedTokens.length === 0) {
      setError('Please select at least one token');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setTxResult(null);

      const spenderAddress = process.env.NEXT_PUBLIC_SPENDER_ADDRESS;
      if (!spenderAddress) {
        throw new Error('Spender address not configured');
      }

      // Use 0 as the amount to revoke approvals
      const batchTransactions = createBatchApprovalRequest(selectedTokens, spenderAddress, BigInt(0));
      const result = await sendBatchTransaction(batchTransactions);
      
      setTxResult(result);
      console.log('Batch revoke successful:', result);
    } catch (err) {
      setError(err.message);
      console.error('Error in batch revoke:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatBalance = (balance, decimals) => {
    if (!balance || !decimals) return 'N/A';
    const balanceBigInt = BigInt(balance);
    const divisor = BigInt(10) ** BigInt(decimals);
    const formatted = (Number(balanceBigInt) / Number(divisor)).toFixed(4);
    return formatted;
  };

  if (loading && !walletAddress) {
    return <div style={{ padding: '20px' }}>Loading wallet and tokens...</div>;
  }

  if (error && !walletAddress) {
    return (
      <div style={{ padding: '20px', color: 'red' }}>
        <p>Error: {error}</p>
        <button onClick={loadWalletAndTokens}>Retry</button>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>ERC20 Token Batch Operations</h1>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        Use EIP-5792 to approve or revoke multiple token approvals in a single transaction.
      </p>
      
      {walletAddress && (
        <p><strong>Wallet:</strong> {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</p>
      )}

      {error && (
        <div style={{ background: '#fee', border: '1px solid #fcc', padding: '10px', margin: '10px 0', borderRadius: '4px' }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {txResult && (
        <div style={{ background: '#efe', border: '1px solid #cfc', padding: '10px', margin: '10px 0', borderRadius: '4px' }}>
          <strong>Transaction Result:</strong> {JSON.stringify(txResult)}
        </div>
      )}

      <div style={{ margin: '20px 0' }}>
        <button 
          onClick={selectRandomTokens} 
          disabled={loading || tokens.length === 0}
          style={{ marginRight: '10px', padding: '8px 16px' }}
        >
          Select 10 Random Tokens
        </button>
        <button 
          onClick={handleBatchApproval} 
          disabled={loading || selectedTokens.length === 0}
          style={{ marginRight: '10px', padding: '8px 16px', backgroundColor: '#007cba', color: 'white', border: 'none', borderRadius: '4px' }}
        >
          {loading ? 'Processing...' : `Approve ${selectedTokens.length} Tokens`}
        </button>
        <button 
          onClick={handleBatchRevoke} 
          disabled={loading || selectedTokens.length === 0}
          style={{ padding: '8px 16px', backgroundColor: '#dc3545', color: 'white', border: 'none', borderRadius: '4px' }}
        >
          {loading ? 'Processing...' : `Revoke ${selectedTokens.length} Approvals`}
        </button>
      </div>

      <h2>Your ERC20 Tokens ({tokens.length})</h2>
      
      {tokens.length === 0 ? (
        <p>No ERC20 tokens found for this address.</p>
      ) : (
        <div style={{ maxHeight: '400px', overflowY: 'auto', border: '1px solid #ddd', borderRadius: '4px' }}>
          {tokens.map((token, index) => (
            <div 
              key={token.contractAddress} 
              style={{ 
                padding: '10px', 
                borderBottom: index < tokens.length - 1 ? '1px solid #eee' : 'none',
                display: 'flex',
                alignItems: 'center'
              }}
            >
              <input
                type="checkbox"
                checked={selectedTokens.some(t => t.contractAddress === token.contractAddress)}
                onChange={(e) => handleTokenSelection(token, e.target.checked)}
                style={{ marginRight: '10px' }}
              />
              <div style={{ flex: 1 }}>
                <strong>{token.symbol || 'Unknown'}</strong> - {token.name || 'Unknown Token'}
                <br />
                <small>
                  Balance: {formatBalance(token.tokenBalance, token.decimals)} | 
                  Address: {token.contractAddress.slice(0, 6)}...{token.contractAddress.slice(-4)}
                </small>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {selectedTokens.length > 0 && (
        <div style={{ marginTop: '20px', padding: '10px', background: '#f0f8ff', borderRadius: '4px' }}>
          <strong>Selected for approval: {selectedTokens.length} tokens</strong>
          <div style={{ fontSize: '12px', marginTop: '5px' }}>
            {selectedTokens.map(token => token.symbol || 'Unknown').join(', ')}
          </div>
        </div>
      )}
    </div>
  );
}