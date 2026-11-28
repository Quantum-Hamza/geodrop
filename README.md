# Geodrop

**Hide SOL in real places. Walk there to claim it.**

Geodrop is a native Android app for Solana Seeker. A creator locks SOL to a spot on the map;
anyone who physically goes there can claim a share. A Solana program holds the funds and checks
your distance on-chain before paying out, so nobody, including us, can move them.

It only makes sense on a phone: your **GPS** places you on a live radar, the **compass** turns
it as you walk and points an arrow at the drop, the **camera** takes a proof photo at the spot,
**haptics** buzz when you're in range, and **push notifications** tell you when you walk near a
drop, even with the app closed. Every action is signed in your own wallet through
**Mobile Wallet Adapter**.

| | |
| --- | --- |
| Network | Solana **devnet** |
| Program | [`5K7BZufF5rMBwrjM33UQ81KTrv9MD4nbxac7wzMJpuvQ`](https://explorer.solana.com/address/5K7BZufF5rMBwrjM33UQ81KTrv9MD4nbxac7wzMJpuvQ?cluster=devnet) |
| App | Expo / React Native, from the official `expo-kit-wallet` template (`npx solana-mobile create`) |
| Wallet | Mobile Wallet Adapter via `@wallet-ui/react-native-kit` |
| Client | `@solana/kit`, Codama-generated program client |

## Try it in two minutes (judges)

1. Install the APK and a Mobile Wallet Adapter wallet. On an emulator:
   `npx solana-mobile@latest device install fakewallet`. On a phone, Phantom or Solflare set
   to **devnet** also work.
2. Fund the wallet with devnet SOL at [faucet.solana.com](https://faucet.solana.com).
3. Open Geodrop and allow location. **Profile → Connect wallet** (MWA authorize).
4. **Radar → Hide a drop here.** Pick an icon, color, hint and reward message, then sign. The
   drop is created at your current position.
5. You're standing on it, so it shows as **You are at a drop**. Open it, **Take proof photo**,
   then **Claim**, and sign. The program checks your distance, pays you, and the creator's
   message is revealed.

Creators may claim their own drop, which is what makes the single-wallet test above possible.

On an emulator, set a location in *Extended controls → Location* before step 3. To test the
distance check, create a drop, then move the emulator's location 200 m away: **Claim** stays
disabled, and the program would reject it anyway (`TooFar`).

To see nearby alerts: **Profile → Nearby alerts**, allow notifications and location "Allow all
the time", then tap **Send a test alert**. Real alerts fire when you enter a drop's area (at
least 150 m around it) that you didn't create.

The plain MWA flows (sign in, sign message, sign transaction, sign and send) are also under
**Profile → Wallet test**.

## Features

- **Radar.** A compass-dial radar of nearby drops that rotates with your heading, auto-zooms to
  the nearest drops, and buzzes when one comes into range.
- **Drop page.** A live compass arrow pointing at the drop, distance and direction, hint, claims
  left, and the drop's unique on-chain ID with a link to verify it on Solana Explorer.
- **Nearby alerts.** Opt-in from Profile. Android geofences watch the 20 closest drops you
  haven't hidden or claimed and post a notification when you walk into one's area, even with
  Geodrop closed. Tapping it opens the drop. Battery-friendly (the OS does the watching) and
  private (nothing leaves the phone). Includes a "send a test alert" button.
- **Proof photo.** Taken at the spot. Only its SHA-256 fingerprint is stored on-chain; the
  photo never leaves the phone.
- **Customizable drops.** Emoji, color theme, a hint shown before claiming, and a reward
  message revealed after claiming.
- **My drops.** Drops you hid, with how many people found each one, and the drops you found.
- **Profile.** Wallet identity with **`.skr` name** resolution, balance, **Seeker Genesis
  Token** verification, stats, network switcher, transaction history.
- **Seeker.** Creators holding a Seeker Genesis Token get a verified Seeker badge on their
  drops; `.skr` names replace addresses wherever we show a creator.
- **Friendly failures.** Declined requests, expired blockhashes, "too far", "already claimed",
  "drop empty" and low balance all get a clear message instead of a raw error.

## How it works on-chain

Anchor program in [`anchor/programs/geodrop_program`](anchor/programs/geodrop_program/src).

| Instruction | What it does |
| --- | --- |
| `create_drop` | Creates a `Drop` PDA `["drop", creator, id]` holding the prize pool (`amount_per_claim × max_claims`) plus title, emoji, color, hint, reward message, location (micro-degrees) and radius (10 to 1000 m) |
| `claim_drop` | Checks the claimer's coordinates are within the radius (equirectangular distance with a Taylor-series cosine, no float syscalls), creates a `Claim` PDA `["claim", drop, claimer]` and pays out. The `Claim` PDA's existence blocks a second claim by the same wallet. Stores the photo hash, coordinates and distance |
| `close_drop` | Creator only. Closes the drop and returns unclaimed SOL plus rent |

Every drop's address is a PDA of its creator and a unique id, so a look-alike drop always has a
different ID and creator. The app shows a short ID (`#AVuux8`) everywhere and the full address
on the drop page.

The app reads drops with `getProgramAccounts` (discriminator filter) and a user's claims with an
extra `memcmp` on the claimer.

## Honest limitations

- **GPS can be spoofed.** The location check runs on-chain, but the coordinates come from the
  phone. Production would add attestation (for example Seeker's secure hardware) or
  creator-side verification of claims. Seeker Genesis Token badges show which creators are
  verified Seeker owners.
- Seeker Genesis Token and `.skr` lookups run against **mainnet** (where they exist); drops run
  on **devnet**.
- Drop text is public on-chain, and the app says so when you write a reward message.

## Build it

Requirements: Node 22+, JDK 17, Android SDK. `npx solana-mobile@latest doctor` checks the
toolchain. **Expo Go does not work**: Mobile Wallet Adapter needs a development build.

```bash
npm install
npm run android                 # dev build on a connected device or emulator
```

Release APK (dApp Store signing; keystore and password file live outside the repo):

```bash
npx expo prebuild -p android --clean
(cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a \
  -PdappKeystorePath=$HOME/.keystores/geodrop-release.keystore \
  -PdappKeystorePassFile=$HOME/.keystores/geodrop-release.pass)
```

The signing config is applied by [`plugins/with-dapp-store-signing.js`](plugins/with-dapp-store-signing.js)
on every prebuild. Without the keystore, the release variant is left unsigned rather than
silently debug-signed.

Program:

```bash
cd anchor && anchor build && anchor deploy --provider.cluster devnet
node scripts/codama.mjs           # regenerate src/generated/geodrop
npx tsx scripts/devnet-smoke.mts  # end-to-end test on devnet
```

`scripts/devnet-smoke.mts` creates a drop, checks that a claim from about 200 m away is
rejected, makes a valid claim from about 30 m, checks that a second claim by the same wallet is
rejected, and closes the drop.

## Project layout

```
anchor/                    Anchor program (Rust)
src/app/                   Expo Router screens: radar, my-drops, profile
src/features/drops/        Radar, drop page, create flow, celebration, data access
src/features/profile/      Profile and privacy screens
src/generated/geodrop/     Codama-generated program client
plugins/                   Expo config plugins (release signing)
scripts/                   Codama codegen, devnet smoke test, icon generator
```

## License

Apache-2.0 (see [LICENSE](LICENSE)).
