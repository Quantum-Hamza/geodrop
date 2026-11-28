import type { Account } from '@wallet-ui/react-native-kit'
import {
  type Address,
  appendTransactionMessageInstructions,
  assertIsTransactionMessageWithSingleSendingSigner,
  createTransactionMessage,
  getBase58Decoder,
  type Instruction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signAndSendTransactionMessageWithSigners,
  type TransactionSendingSigner,
} from '@solana/kit'

import type { SolanaClient } from '@/features/cluster/data-access/create-solana-client'
import { formatError } from '@/features/wallet/util/format-error'

const EXPIRY_HINT_MS = 45_000

export type GetTransactionSigner = (address: Address, minContextSlot: bigint) => TransactionSendingSigner

/**
 * Build a transaction with the given instructions, have the wallet sign and send it
 * over Mobile Wallet Adapter, then wait until the cluster confirms it.
 */
export async function sendProgramTransaction({
  account,
  client,
  getTransactionSigner,
  buildInstructions,
}: {
  account: Account
  client: SolanaClient
  getTransactionSigner: GetTransactionSigner
  buildInstructions: (signer: TransactionSendingSigner) => Promise<Instruction[]>
}): Promise<string> {
  const {
    context: { slot: minContextSlot },
    value: latestBlockhash,
  } = await client.rpc.getLatestBlockhash({ commitment: 'confirmed' }).send()
  const signer = getTransactionSigner(account.address, minContextSlot)
  const instructions = await buildInstructions(signer)

  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(signer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, m),
    (m) => appendTransactionMessageInstructions(instructions, m),
  )
  assertIsTransactionMessageWithSingleSendingSigner(message)

  let signature: string
  const startedAt = Date.now()
  try {
    signature = getBase58Decoder().decode(await signAndSendTransactionMessageWithSigners(message))
  } catch (e) {
    // A blockhash lives ~60-90 s. If the wallet sat open that long, whatever error it reports
    // (wallets word this differently) the real cause is an expired transaction.
    const slow = Date.now() - startedAt > EXPIRY_HINT_MS
    const declined = /declined|rejected|cancel/i.test(String((e as Error)?.message ?? e))
    if (slow && !declined) {
      throw new Error('That took a bit too long to approve, so the transaction expired. Please try again.')
    }
    throw new Error(friendlyError(e))
  }

  await waitForConfirmation(client, signature, latestBlockhash.lastValidBlockHeight)
  return signature
}

async function waitForConfirmation(client: SolanaClient, signature: string, lastValidBlockHeight: bigint) {
  for (let i = 0; i < 60; i++) {
    const { value } = await client.rpc.getSignatureStatuses([signature as never]).send()
    const status = value[0]
    if (status?.err) {
      throw new Error(friendlyError(status.err))
    }
    if (status?.confirmationStatus === 'confirmed' || status?.confirmationStatus === 'finalized') {
      return
    }
    const height = await client.rpc.getBlockHeight({ commitment: 'confirmed' }).send()
    if (height > lastValidBlockHeight) {
      throw new Error('The transaction expired before it landed. Please try again.')
    }
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error('Timed out waiting for confirmation. Check the Activity tab before retrying.')
}

// Anchor custom error codes from the Geodrop program (see anchor/.../error.rs).
const PROGRAM_ERRORS: Record<number, string> = {
  6000: 'Title is too long (max 32 characters).',
  6001: 'Those coordinates are out of range.',
  6002: 'Radius must be between 10 and 1000 meters.',
  6003: 'Number of claims must be between 1 and 1000.',
  6004: 'Amount per claim must be greater than zero.',
  6005: 'The numbers are too large.',
  6006: 'This drop is empty: every claim has been taken.',
  6007: "You're too far from the drop. Get closer and try again.",
  6008: 'That icon is too long.',
  6009: 'Hint is too long (max 100 bytes).',
  6010: 'Reward message is too long (max 140 bytes).',
  6011: 'Unknown color.',
}

/** Turn wallet / RPC / program failures into something a person can act on. */
export function friendlyError(e: unknown): string {
  const raw =
    typeof e === 'object' && e !== null && !(e instanceof Error) ? JSON.stringify(e, bigintSafe) : formatError(e)
  const text = `${raw} ${describeCause(e)}`

  const custom = text.match(/"?Custom"?\D{0,4}(\d{4})/) ?? text.match(/custom program error: 0x([0-9a-f]+)/i)
  if (custom) {
    const code = custom[0].includes('0x') ? parseInt(custom[1], 16) : Number(custom[1])
    if (PROGRAM_ERRORS[code]) return PROGRAM_ERRORS[code]
  }
  if (/already in use/i.test(text)) return "You've already claimed this drop."
  if (/blockhash not found|block height exceeded|expired/i.test(text)) {
    return 'The transaction took too long to approve and expired. Please try again.'
  }
  if (/insufficient (funds|lamports)|0x1\b/i.test(text)) {
    return 'Not enough SOL in your wallet to cover this. Top up on devnet and try again.'
  }
  if (/declined|rejected|cancel/i.test(text)) return 'You declined the request in your wallet.'
  if (/payloads invalid/i.test(text)) {
    return 'The wallet could not send the transaction (it may have expired). Please try again.'
  }
  return formatError(e)
}

function describeCause(e: unknown): string {
  let out = ''
  let cur: unknown = e
  for (let i = 0; i < 5 && cur && typeof cur === 'object'; i++) {
    const c = cur as { context?: unknown; cause?: unknown; message?: string }
    if (c.context) out += ' ' + JSON.stringify(c.context, bigintSafe)
    if (c.message) out += ' ' + c.message
    cur = c.cause
  }
  return out
}

function bigintSafe(_k: string, v: unknown) {
  return typeof v === 'bigint' ? v.toString() : v
}
