import { type Address } from '@solana/kit'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { toE6 } from '@/features/drops/data-access/geo'
import { sendProgramTransaction } from '@/features/drops/data-access/send-program-tx'
import { getClaimDropInstructionAsync, getCloseDropInstruction, getCreateDropInstruction } from '@/generated/geodrop'
import { findDropAddress } from '@/features/drops/data-access/pda'

export const LAMPORTS_PER_SOL = 1_000_000_000

export type CreateDropInput = {
  title: string
  latitude: number
  longitude: number
  radiusM: number
  solPerClaim: number
  maxClaims: number
  emoji: string
  color: number
  hint: string
  rewardMessage: string
}

function useProgramTx() {
  const wallet = useMobileWallet()
  const { client } = useAppCluster()
  return { client, wallet }
}

export function useCreateDrop() {
  const { client, wallet } = useProgramTx()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateDropInput) => {
      if (!wallet.account) throw new Error('Connect your wallet first.')
      return sendProgramTransaction({
        account: wallet.account,
        client,
        getTransactionSigner: wallet.getTransactionSigner,
        buildInstructions: async (creator) => {
          const id = BigInt(Date.now())
          return [
            getCreateDropInstruction({
              amountPerClaim: BigInt(Math.round(input.solPerClaim * LAMPORTS_PER_SOL)),
              color: input.color,
              creator,
              drop: await findDropAddress(creator.address, id),
              emoji: input.emoji,
              hint: input.hint.trim(),
              id,
              rewardMessage: input.rewardMessage.trim(),
              latE6: toE6(input.latitude),
              lngE6: toE6(input.longitude),
              maxClaims: input.maxClaims,
              radiusM: input.radiusM,
              title: input.title.trim(),
            }),
          ]
        },
      })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drops'] }),
  })
}

export function useClaimDrop() {
  const { client, wallet } = useProgramTx()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: { drop: Address; latitude: number; longitude: number; photoHash: Uint8Array }) => {
      if (!wallet.account) throw new Error('Connect your wallet first.')
      return sendProgramTransaction({
        account: wallet.account,
        client,
        getTransactionSigner: wallet.getTransactionSigner,
        buildInstructions: async (claimer) => [
          await getClaimDropInstructionAsync({
            claimer,
            drop: input.drop,
            latE6: toE6(input.latitude),
            lngE6: toE6(input.longitude),
            photoHash: input.photoHash,
          }),
        ],
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['drops'] })
      queryClient.invalidateQueries({ queryKey: ['claim'] })
      queryClient.invalidateQueries({ queryKey: ['claims'] })
      queryClient.invalidateQueries({ queryKey: ['get-balance'] })
    },
  })
}

export function useCloseDrop() {
  const { client, wallet } = useProgramTx()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (drop: Address) => {
      if (!wallet.account) throw new Error('Connect your wallet first.')
      return sendProgramTransaction({
        account: wallet.account,
        client,
        getTransactionSigner: wallet.getTransactionSigner,
        buildInstructions: async (creator) => [getCloseDropInstruction({ creator, drop })],
      })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drops'] }),
  })
}
