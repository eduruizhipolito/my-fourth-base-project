import { useState, useEffect } from "react"
import {createBaseAccountSDK} from "@base-org/account"
import {encodeFunctionData, parseEther} from "viem"
import {createPublicClient, http} from "viem"
import {baseSepolia} from "viem/chains"
import './App.css'

const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS;
const FUND_AMOUNT = 0.00009

const FUNDME_ABI= [
  {
    inputs: [],
    name: 'fundMe',
    outputs: [],
    stateMutability: 'payable',
    type: 'function'
  }
]

function App(){
  const [connected, setConnected] = useState(false);
  const [universalAccount, setUniversalAccount] = useState('');
  const [subAccount, setSubAccount] = useState(null);
  const [status, setStatus] = useState('');
  const [provider, setProvider] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const initializeSDK = async () => {
    try{
      const sdk = createBaseAccountSDK({
        appname: "FundMe Demo",
        appChainIds: [baseSepolia.id]
        
      })

      const providerInstance = sdk.getProvider()
      setProvider(providerInstance)
      setStatus('Ready to connect')
    }catch(error){
      console.error('SDK failed to initialize:', error);
      setStatus('SDK initialization failed')
    }
  }
  initializeSDK()
  },[])

  const handleConnect= async () => {
    if(!provider){
      setStatus('Provider not found/initialized')
      return
    }
    
    setLoading(true)
    setStatus('Connecting to Base Account...')

    try{
      const accounts = await provider.request({
        method: 'eth_requestAccounts',
        params: []
      })

      const universalAddr= accounts[0]
      setUniversalAccount(universalAddr)
      
      // Check for existing sub account
      setStatus('Checking for existing Sub Account...')
      const { subAccounts } = await provider.request({
        method: 'wallet_getSubAccounts',
        params: [{
          account: universalAddr,
          domain: window.location.origin,
        }]
      })

      let subAccountData
      
      if (subAccounts && subAccounts.length > 0) {
        // Use existing sub account
        subAccountData = subAccounts[0]
        console.log('Existing Sub Account found:', subAccountData.address)
        setStatus('Sub Account found!')
      } else {
        // Create new sub account
        setStatus('Creating new Sub Account...')
        subAccountData = await provider.request({
          method: 'wallet_addSubAccount',
          params: [{
            account: {
              type: 'create',
            },
          }]
        })
        console.log('New Sub Account created:', subAccountData.address)
      }
      
      setSubAccount(subAccountData)
      setStatus('Connected! Sub Account created and ready!')
      setConnected(true)
      
    }catch(error){
      console.error('Connection error:', error)
      setStatus(`error : ${error.message}`)
    }finally{
      setLoading(false)
    }
  }
  const handleFund= async () => {
    setLoading(true)

    try{
     if(!provider || !subAccount) {
      throw new Error('Wallet or subaccount not ready')
     }

     setStatus('Encoding contract call')
     const data = encodeFunctionData({
      abi: FUNDME_ABI,
      functionName: 'fundMe',
      args:[]
     })

     const valueinWei = parseEther(FUND_AMOUNT.toString())
     const valueHex = `0x${valueinWei.toString(16)}`

     setStatus('Sending transaction from SubAccount')

     const callsId= await provider.request({
      method: 'wallet_sendCalls',
      params: [{
        version: '1.0',
        from: subAccount.address,
        chainId: `0x${baseSepolia.id.toString(16)}`,
        calls: [{
          to: CONTRACT_ADDRESS,
          data: data,
          value: valueHex
        }]
      }]
    })
    
    console.log(`Calls ID: ${callsId}`)
    setStatus(`funded ${FUND_AMOUNT} from sub account`)

  }catch(error){
    console.log(`Error: ${error}`)
    setStatus(error.message)
    
  }finally{
    setLoading(false)
  }
}

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0052FF] via-[#0041CC] to-[#0052FF] flex items-center justify-center p-4">
      <div className="max-w-2xl w-full text-center space-y-6">
        <h1 className="text-5xl font-bold text-white mb-8 drop-shadow-lg">
          Base Sepolia Fund Me
        </h1>

        {connected && (
          <div className="bg-white/15 backdrop-blur-md rounded-2xl p-6 mb-6 text-left border border-white/20 shadow-xl">
            <div className="space-y-4">
              <div>
                <p className="text-white/80 text-xs mb-2 font-semibold">Universal Account</p>
                <p className="text-white font-mono text-sm break-all bg-white/10 p-3 rounded-lg">
                  {universalAccount}
                </p>
              </div>
              <div className="border-t border-white/30 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-white/80 text-sm font-semibold">Subaccount (Smart Wallet)</p>
                  <span className="text-xs bg-green-500/20 text-green-300 px-2 py-1 rounded-full border border-green-500/30">
                    Funding Account
                  </span>
                </div>
                <p className="text-white font-mono text-sm break-all bg-white/10 p-3 rounded-lg">
                  {subAccount ? subAccount.address : 'Creating...'}
                </p>
              </div>
              {subAccount && (
                <p className="text-white/60 text-xs mt-2">
                  ⚠️ Make sure this Subaccount has {FUND_AMOUNT} ETH + gas fees on Base Sepolia
                </p>
              )}
            </div>
          </div>
        )}

        <div className="space-y-4">
          {!connected ? (
            <button
              onClick={handleConnect}
              disabled={loading || !provider}
              className="bg-white text-[#0052FF] px-10 py-4 rounded-xl font-bold text-xl hover:bg-gray-100 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {loading ? 'Connecting...' : 'Connect Wallet'}
            </button>
          ) : (
            <button
              onClick={handleFund}
              disabled={loading}
              className="bg-white text-[#0052FF] px-10 py-4 rounded-xl font-bold text-xl hover:bg-gray-100 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {loading ? 'Processing...' : 'Fund Me'}
            </button>
          )}
        </div>

        {status && (
          <div className="mt-6 bg-white/15 backdrop-blur-md text-white px-6 py-4 rounded-xl border border-white/20 shadow-lg">
            <p className="text-sm whitespace-pre-line text-center break-all">{status}</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default App;
