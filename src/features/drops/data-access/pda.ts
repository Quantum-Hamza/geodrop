import { type Address, getAddressEncoder, getProgramDerivedAddress, getU64Encoder } from '@solana/kit'

import { GEODROP_PROGRAM_PROGRAM_ADDRESS } from '@/generated/geodrop'

/** Drop PDA: ["drop", creator, id (u64 LE)] — mirrors CreateDrop's seeds in the program. */
export async function findDropAddress(creator: Address, id: bigint) {
  const [address] = await getProgramDerivedAddress({
    programAddress: GEODROP_PROGRAM_PROGRAM_ADDRESS,
    seeds: ['drop', getAddressEncoder().encode(creator), getU64Encoder().encode(id)],
  })
  return address
}
