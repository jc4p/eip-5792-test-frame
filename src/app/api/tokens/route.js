import { NextResponse } from 'next/server';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const userAddress = searchParams.get('address');

  if (!userAddress) {
    return NextResponse.json(
      { error: 'User address is required' },
      { status: 400 }
    );
  }

  const alchemyApiKey = process.env.NEXT_PUBLIC_ALCHEMY_API_KEY;
  if (!alchemyApiKey) {
    return NextResponse.json(
      { error: 'Alchemy API key not configured' },
      { status: 500 }
    );
  }

  try {
    const tokens = await fetchUserERC20Tokens(alchemyApiKey, userAddress);
    return NextResponse.json({ tokens });
  } catch (error) {
    console.error('Error fetching tokens:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tokens' },
      { status: 500 }
    );
  }
}

async function fetchUserERC20Tokens(alchemyApiKey, userAddress) {
  const baseUrl = `https://base-mainnet.g.alchemy.com/v2/${alchemyApiKey}`;
  
  try {
    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'alchemy_getTokenBalances',
        params: [userAddress],
        id: 1
      })
    });

    const data = await response.json();
    
    if (data.error) {
      throw new Error(`Alchemy API error: ${data.error.message}`);
    }

    const nonZeroBalances = data.result.tokenBalances.filter(
      token => token.tokenBalance !== '0x0'
    );

    const tokenMetadataPromises = nonZeroBalances.map(async (token) => {
      const metadataResponse = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'alchemy_getTokenMetadata',
          params: [token.contractAddress],
          id: 1
        })
      });

      const metadataData = await metadataResponse.json();
      
      return {
        contractAddress: token.contractAddress,
        tokenBalance: token.tokenBalance,
        ...metadataData.result
      };
    });

    const tokensWithMetadata = await Promise.all(tokenMetadataPromises);
    
    // Filter out tokens with balance less than 1 (considering decimals)
    const tokensWithMinBalance = tokensWithMetadata.filter(token => {
      if (!token.decimals || !token.tokenBalance) return false;
      
      const balanceBigInt = BigInt(token.tokenBalance);
      const divisor = BigInt(10) ** BigInt(token.decimals);
      const balanceNumber = Number(balanceBigInt) / Number(divisor);
      
      return balanceNumber >= 1;
    });
    
    console.log(`Found ${tokensWithMinBalance.length} ERC20 tokens with balance >= 1 for address ${userAddress}`);
    
    return tokensWithMinBalance;
  } catch (error) {
    console.error('Error fetching ERC20 tokens:', error);
    throw error;
  }
}