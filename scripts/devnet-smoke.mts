// End-to-end check of the deployed program on devnet using the Solana CLI wallet.
// Usage: npx tsx scripts/devnet-smoke.mts
import {
  appendTransactionMessageInstructions, createKeyPairSignerFromBytes, createSolanaRpc,
  createSolanaRpcSubscriptions, createTransactionMessage, generateKeyPairSigner, getSignatureFromTransaction,
  lamports, pipe, sendAndConfirmTransactionFactory, setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash, signTransactionMessageWithSigners, type Instruction,
  type TransactionSigner,
} from '@solana/kit'
import { getTransferSolInstruction } from '@solana-program/system'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import geodropCjs from '../src/generated/geodrop/index.ts'
import pdaCjs from '../src/features/drops/data-access/pda.ts'

// The generated client is TS compiled as CJS by tsx; grab its exports off the default.
const { findDropAddress } = pdaCjs as unknown as typeof import('../src/features/drops/data-access/pda.ts')
const { fetchDrop, findClaimPda, getClaimDropInstructionAsync, getCloseDropInstruction, getCreateDropInstruction } =
  geodropCjs as unknown as typeof import('../src/generated/geodrop/index.ts')

const rpc = createSolanaRpc('https://api.devnet.solana.com')
const rpcSubscriptions = createSolanaRpcSubscriptions('wss://api.devnet.solana.com')
const sendAndConfirm = sendAndConfirmTransactionFactory({ rpc, rpcSubscriptions })

async function send(payer: TransactionSigner, ixs: Instruction[]) {
  const { value: blockhash } = await rpc.getLatestBlockhash().send()
  const tx = await signTransactionMessageWithSigners(
    pipe(
      createTransactionMessage({ version: 0 }),
      (m) => setTransactionMessageFeePayerSigner(payer, m),
      (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
      (m) => appendTransactionMessageInstructions(ixs, m),
    ),
  )
  await sendAndConfirm(tx, { commitment: 'confirmed' })
  return getSignatureFromTransaction(tx)
}

async function expectFail(label: string, fn: () => Promise<unknown>) {
  try {
    await fn()
    throw new Error(`${label}: expected failure but succeeded`)
  } catch (e) {
    if ((e as Error).message.includes('expected failure')) throw e
    console.log(`✓ ${label} rejected as expected`)
  }
}

const creator = await createKeyPairSignerFromBytes(
  new Uint8Array(JSON.parse(readFileSync(`${homedir()}/.config/solana/id.json`, 'utf8'))),
)
const claimer = await generateKeyPairSigner()
const id = BigInt(Date.now())
const drop = await findDropAddress(creator.address, id)
// Puerta del Sol, Madrid
const lat = 40_416_775
const lng = -3_703_790

console.log('create:', await send(creator, [
  getCreateDropInstruction({
    creator, drop,
    id, title: 'Smoke test', latE6: lat, lngE6: lng, radiusM: 50, amountPerClaim: 10_000_000n, maxClaims: 2,
    emoji: '🧪', color: 3, hint: 'By the bear statue', rewardMessage: 'Smoke test passed!',
  }),
  // fund the throwaway claimer so it can pay fees + claim rent
  getTransferSolInstruction({ source: creator, destination: claimer.address, amount: lamports(20_000_000n) }),
]))

await expectFail('claim from ~200 m away', () =>
  getClaimDropInstructionAsync({ claimer, drop, latE6: lat + 1_800, lngE6: lng, photoHash: new Uint8Array(32) })
    .then((ix) => send(claimer, [ix])))

console.log('claim from ~30 m:', await send(claimer, [
  await getClaimDropInstructionAsync({ claimer, drop, latE6: lat + 270, lngE6: lng, photoHash: new Uint8Array(32).fill(7) }),
]))

await expectFail('second claim by same wallet', () =>
  getClaimDropInstructionAsync({ claimer, drop, latE6: lat, lngE6: lng, photoHash: new Uint8Array(32) })
    .then((ix) => send(claimer, [ix])))

const d = await fetchDrop(rpc, drop)
console.log(`drop state: claimed ${d.data.claimed}/${d.data.maxClaims} ${d.data.emoji} color=${d.data.color} hint="${d.data.hint}" msg="${d.data.rewardMessage}"`)
const [claimPda] = await findClaimPda({ drop, claimer: claimer.address })
console.log('claim record:', claimPda)

console.log('close:', await send(creator, [getCloseDropInstruction({ creator, drop })]))
console.log('ALL GOOD')
