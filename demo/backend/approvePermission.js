import { createWalletClient, http, publicActions, parseEther } from "viem"
import { privateKeyToAccount } from "viem/accounts"
import { baseSepolia } from "viem/chains"
import dotenv from "dotenv"

dotenv.config()

const account = privateKeyToAccount(process.env.PRIVATE_KEY)
const client = createWalletClient({
    account,
    chain: baseSepolia,
    transport: http(process.env.RPC_URL),    
    
}).extend(publicActions)

const SPEND_PERMISSION_MANAGER = process.env.SPEND_PERMISSION_MANAGER

const permission = {
    
   "account": "0x96CF4faE4F63E12F0F9e8D4EE64d9f4188E373C5",
    "spender": "0xD0d0C6436b90f610e14ae8d9cEBa79C8586140dD",
    "token": "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE",
    "allowance": "50000000000000",
    "period": 2592000,
    "start": 1760933334,
    "end": 281474976710655,
    "salt": "0x844692a7cb5b3fcb8cbb50b6a5",
    "extraData": "0x"
}

const signature = "0x0000000000000000000000000000000000000000000000000000000000000020000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000400000000000000000000000000000000000000000000000000000000000000200000000000000000000000000000000000000000000000000000000000000002000000000000000000000000000000000000000000000000000000000000000c00000000000000000000000000000000000000000000000000000000000000120000000000000000000000000000000000000000000000000000000000000001700000000000000000000000000000000000000000000000000000000000000010a9406c88158e0a8d7247494b01e3ffedd73ce5f55bf1e53789dc0ed9fd9d60a64763eb37d74d3f426a20ecb041a85040c63b6f6111af87e584293e58924a0980000000000000000000000000000000000000000000000000000000000000025f198086b2db17256731bc456673b96bcef23f51d1fbacdd7c4379ef65465572f0500000010000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000008a7b2274797065223a22776562617574686e2e676574222c226368616c6c656e6765223a224651494c724c6d75696970614c4b58414f6a794b4d4e6d394e47332d694a7434305265456d4c7047624245222c226f726967696e223a2268747470733a2f2f6b6579732e636f696e626173652e636f6d222c2263726f73734f726967696e223a66616c73657d00000000000000000000000000000000000000000000"

const approve_abi= [{
    name: 'approveWithSignature',
    type: 'function',    
    inputs:[
        {
            name: 'spendPermission',
            type: 'tuple',
            components: [
                {name: 'account', type: 'address'},
                {name: 'spender', type: 'address'},
                {name: 'token', type: 'address'},
                {name: 'allowance', type: 'uint160'},
                {name: 'period', type: 'uint48'},
                {name: 'start', type: 'uint48'},
                {name: 'end', type: 'uint48'},
                {name: 'salt', type: 'uint256'},
                {name: 'extraData', type: 'bytes'},
            ]
        },
        {
            name: 'signature',
            type: 'bytes'
        }
    ]
}]

const spend_abi=[{
    name: 'spend',
    type: 'function',    
    inputs:[
        {
            name: 'spendPermission',
            type: 'tuple',
            components: [
                {name: 'account', type: 'address'},
                {name: 'spender', type: 'address'},
                {name: 'token', type: 'address'},
                {name: 'allowance', type: 'uint160'},
                {name: 'period', type: 'uint48'},
                {name: 'start', type: 'uint48'},
                {name: 'end', type: 'uint48'},
                {name: 'salt', type: 'uint256'},
                {name: 'extraData', type: 'bytes'},
            ]
        },
        {
            name: 'value',
            type: 'uint160'
        }
    ]
}]

async function spend(){
 const amount = parseEther('0.0000001')   

 const hash = await client.writeContract({
    address: SPEND_PERMISSION_MANAGER,
    abi: spend_abi,
    functionName: 'spend',
    args: [permission, amount]
 })

    console.log(`\n✅ Transaction sent: ${hash}`)

    console.log("⏳ Waiting for confirmation...")

    const receipt = await client.waitForTransactionReceipt({hash})
    console.log(`✅ Confirmed in Block: ${receipt.blockNumber.toString()}`)
}

async function main(){
 console.log('🔍 Backend Wallet Address:', account.address)
 console.log('🔍 Spend Permission Manager:', SPEND_PERMISSION_MANAGER)
 console.log('\n📝 Permission being approved:')
 console.log(JSON.stringify(permission, null, 2))
 console.log('\n✍️ Signature being used:')
 console.log(signature)
 console.log('\n🔍 Signature length:', signature.length)
 
 try {
   const hash= await client.writeContract({
      address: SPEND_PERMISSION_MANAGER,
      abi: approve_abi,
      functionName: 'approveWithSignature',
      args: [permission, signature]
   })   
   console.log(`\n✅ Approve transaction sent: ${hash}`)

   console.log("⏳ Waiting for confirmation...")

   const receipt = await client.waitForTransactionReceipt({hash})
   console.log(`✅ Approve confirmed in Block: ${receipt.blockNumber.toString()}`)
   console.log('✅ Permission approved successfully!')
 } catch(error) {
   console.error('\n❌ Approve failed!')
   console.error('Error name:', error.name)
   console.error('Error message:', error.message)
   if (error.cause) {
     console.error('Error cause:', error.cause)
   }
   throw error
 }
}

// Execute in sequence: approve first, then spend
async function run() {
  // await main()  // First approve the permission - ALREADY DONE!
  await spend() // Then use the permission
}

run().catch(console.error)
