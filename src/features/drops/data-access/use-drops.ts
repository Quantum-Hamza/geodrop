import { type Address, type Base58EncodedBytes, getBase58Decoder, getBase64Encoder } from '@solana/kit'
import { useQuery } from '@tanstack/react-query'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import {
  type Claim,
  CLAIM_DISCRIMINATOR,
  type Drop,
  DROP_DISCRIMINATOR,
  findClaimPda,
  GEODROP_PROGRAM_PROGRAM_ADDRESS,
  getClaimDecoder,
  getDropDecoder,
} from '@/generated/geodrop'

export type DropWithAddress = Drop & { address: Address }

export function useDrops() {
  const { client, cluster } = useAppCluster()

  return useQuery({
    queryKey: ['drops', cluster.id],
    queryFn: async (): Promise<DropWithAddress[]> => {
      const accounts = await client.rpc
        .getProgramAccounts(GEODROP_PROGRAM_PROGRAM_ADDRESS, {
          encoding: 'base64',
          filters: [
            {
              memcmp: {
                bytes: getBase58Decoder().decode(DROP_DISCRIMINATOR) as Base58EncodedBytes,
                encoding: 'base58',
                offset: 0n,
              },
            },
          ],
        })
        .send()

      const decoder = getDropDecoder()
      const drops: DropWithAddress[] = []
      for (const { account, pubkey } of accounts) {
        try {
          const data = getBase64Encoder().encode(account.data[0])
          drops.push({ ...decoder.decode(data), address: pubkey })
        } catch {
          // Skip anything that doesn't decode — on-chain data is untrusted.
        }
      }
      return drops.sort((a, b) => Number(b.createdAt - a.createdAt))
    },
    refetchInterval: 20_000,
  })
}

/** Whether this wallet already claimed this drop (its claim PDA exists). */
export function useMyClaim(drop: Address | undefined, claimer: Address | undefined) {
  const { client, cluster } = useAppCluster()

  return useQuery({
    enabled: !!drop && !!claimer,
    queryKey: ['claim', cluster.id, drop, claimer],
    queryFn: async (): Promise<Claim | null> => {
      const [pda] = await findClaimPda({ claimer: claimer!, drop: drop! })
      const { value } = await client.rpc.getAccountInfo(pda, { encoding: 'base64' }).send()
      if (!value) return null
      return getClaimDecoder().decode(getBase64Encoder().encode(value.data[0]))
    },
  })
}

export type ClaimWithAddress = Claim & { address: Address }

/** Every claim this wallet has made (claimer pubkey sits right after the 8-byte discriminator + 32-byte drop). */
export function useMyClaims(claimer: Address | undefined) {
  const { client, cluster } = useAppCluster()

  return useQuery({
    enabled: !!claimer,
    queryKey: ['claims', cluster.id, claimer],
    queryFn: async (): Promise<ClaimWithAddress[]> => {
      const accounts = await client.rpc
        .getProgramAccounts(GEODROP_PROGRAM_PROGRAM_ADDRESS, {
          encoding: 'base64',
          filters: [
            {
              memcmp: {
                bytes: getBase58Decoder().decode(CLAIM_DISCRIMINATOR) as Base58EncodedBytes,
                encoding: 'base58',
                offset: 0n,
              },
            },
            { memcmp: { bytes: claimer! as unknown as Base58EncodedBytes, encoding: 'base58', offset: 40n } },
          ],
        })
        .send()

      const decoder = getClaimDecoder()
      const claims: ClaimWithAddress[] = []
      for (const { account, pubkey } of accounts) {
        try {
          claims.push({ ...decoder.decode(getBase64Encoder().encode(account.data[0])), address: pubkey })
        } catch {
          // Skip anything that doesn't decode.
        }
      }
      return claims.sort((a, b) => Number(b.claimedAt - a.claimedAt))
    },
  })
}
