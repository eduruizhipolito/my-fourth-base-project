import { useState, useEffect } from "react"
import {createBaseAccountSDK} from "@base-org/account"
import {baseSepolia} from "viem/chains"
import {parseEther} from "viem"
import "./App.css"

const BACKEND_WALLET = import.meta.env.VITE_BACKEND_WALLET_ADDRESS
const TOKEN_ADDRESS = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'

const App = () => {

    const [connected, setConnected] = useState(false)
    const [account, setAccount] = useState('')
    const [sdk,setSdk] = useState(null)
    const [provider,setProvider] =useState(null)
    const [loading,setLoading] = useState(false)
    const [permission,setPermission] = useState(null)
    const [allowance, setAllowance] = useState(0.00009);

    useEffect(() => {
      const initSDK = () => {
       try  {
        const baseSDK = createBaseAccountSDK({
          appName: "Spend Permission Demo",
          appChainIds: [baseSepolia.id]
        })

        setSdk(baseSDK)
        setProvider(baseSDK.getProvider())
        console.log("✅ Base Account SDK initialized")

       }catch(error){
         console.error("❌ Failed to initialized SDK:", error)
       }
      }

      initSDK()
    },[])

    const handleConnect = async () => {

      if (!provider || !sdk) {
        alert ('SDK not initialized. Please refresh the page')
        return
      }

      setLoading(true)
      try {
        // Connect to Base Account using wallet_connect
        await provider.request({method: "wallet_connect"})

        // Get the connected account
        const accounts = await provider.request({method: "eth_requestAccounts"})

        setAccount(accounts[0]) //user account
        setConnected(true)
        console.log("✅ Connected to Base Account", accounts[0])
        
      }catch(error){
        console.error("❌ Failed to connect to Base Account. Please try again")
      }finally{
        setLoading(false)
      }
    }

    const handleCreatePermission = async () => {
      if(!BACKEND_WALLET){
        alert('Please set the spender address!')
        return
      }
      
      setLoading(true)
      console.log('🔄 Creating spend permission...')

      try {
        const allowanceInWei = parseEther(allowance.toString())
        
        const permission = {
          account,
          spender: BACKEND_WALLET,
          token: TOKEN_ADDRESS,
          allowance: allowanceInWei.toString(),
          period: 2592000, // 30 days in seconds
          start: Math.floor(Date.now() / 1000),
          end: 281474976710655, // Max uint48
          salt: `0x${Math.random().toString(16).slice(2)}${Math.random().toString(16).slice(2)}`,
          extraData: '0x'
        }

        const domain = {
          name: "Spend Permission Manager",
          version: '1',
          chainId: baseSepolia.id,
          verifyingContract: '0xf85210B21cC50302F477BA56686d2019dC9b67Ad'
        }

        const types = {
          SpendPermission: [
            { name: 'account', type: 'address' },
            { name: 'spender', type: 'address' },
            { name: 'token', type: 'address' },
            { name: 'allowance', type: 'uint160' },
            { name: 'period', type: 'uint48' },
            { name: 'start', type: 'uint48' },
            { name: 'end', type: 'uint48' },
            { name: 'salt', type: 'uint256' },
            { name: 'extraData', type: 'bytes' },
          ],
        }

        console.log('📝 Permission object before signing:')
        console.log(JSON.stringify(permission, null, 2))
        
        console.log('\n📝 Domain:')
        console.log(JSON.stringify(domain, null, 2))
        
        const signature = await provider.request({
          method: 'eth_signTypedData_v4',
          params: [account, JSON.stringify({domain,types,primaryType: 'SpendPermission', message: permission})]
        })

        console.log('\n✍️ Signature received:')
        console.log(signature)

        const newPermission = {
          permission,
          signature
        }

        setPermission(newPermission)
        console.log('\n=============================')
        console.log('✅ SPEND PERMISSION CREATED!')
        console.log('=============================')
        console.log('\n📋 COPY THIS TO BACKEND SCRIPTS:\n')
        console.log('// Permission object:')
        console.log(JSON.stringify(newPermission, null, 2))
        console.log('\n// Signature:')
        console.log(`"${newPermission.signature}"`)
        

      }catch(error){
        console.log(`Error: ${error}`)
      }finally{
        setLoading(false)
      }
    }

    return (
        <div className="app-container">
          <div className="app-card">
            <div className="app-header">
              <span className="app-icon">💰</span>
              <h1 className="app-title">Spend Permissions Demo</h1>
            </div>
            <p className="app-subtitle">Create a spend permission for the backend wallet</p>

            {!connected ? (
              <button onClick={handleConnect} disabled={loading} className="app-button">
                {loading ? 'Connecting...' : 'Connect Wallet'}
              </button>
            ) : (
              <div className="app-content">
                <div className="app-info-box">
                  <p className="app-label">YOUR ADDRESS</p>
                  <p className="app-value">{account.slice(0, 6)}...{account.slice(-4)}</p>
                </div>

                <div className="app-info-box">
                  <p className="app-label">BACKEND WALLET (SPENDER)</p>
                  <p className="app-value">{BACKEND_WALLET.slice(0, 6)}...{BACKEND_WALLET.slice(-4)}</p>
                </div>

                <div className="app-input-group">
                  <label className="app-label">ALLOWANCE (ETH PER 30 DAYS)</label>
                  <input
                    type="number"
                    value={allowance}
                    onChange={(e) => setAllowance(e.target.value)}
                    disabled={loading || permission}
                    className="app-input"
                    step="0.00001"
                    placeholder="0.00009"
                  />
                </div>

                <button
                  onClick={handleCreatePermission}
                  disabled={loading || permission}
                  className="app-button"
                >
                  {permission ? '✅ Permission Created' : loading ? 'Creating...' : 'Create Permission'}
                </button>

                {permission && (
                  <>
                    <div className="app-success-badge">
                      ✅ Permission Created
                    </div>
                    
                    <div className="app-success">
                      <p className="app-success-title">
                        ✅ Permission Created Successfully!
                      </p>

                      <div className="app-permission-details">
                        <div className="app-detail-row">
                          <span className="app-detail-label">User:</span>
                          <span className="app-detail-value">{permission.permission.account}</span>
                        </div>
                        <div className="app-detail-row">
                          <span className="app-detail-label">Spender:</span>
                          <span className="app-detail-value">{permission.permission.spender}</span>
                        </div>
                        <div className="app-detail-row">
                          <span className="app-detail-label">Allowance:</span>
                          <span className="app-detail-value">{allowance} ETH / 30 days</span>
                        </div>
                      </div>

                      <div className="app-instructions">
                        <p className="app-instructions-title">☑️ Next Steps:</p>
                        <ol className="app-instructions-list">
                          <li>Open browser console (F12)</li>
                          <li>Copy permission object and signature</li>
                          <li>Paste into <code>backend/approvePermission.js</code></li>
                          <li>Run: <code>npm run approve</code></li>
                          <li>Then run: <code>npm run spend</code></li>
                        </ol>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
    )
}

export default App