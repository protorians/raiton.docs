---
title: "Vault and envelope encryption"
description: "Manage named and versioned keys, encrypt fields, rotate keys and erase through crypto-shredding."
section: fonctionnalites
order: 47
since: "6.20"
---

The vault adds the cryptographic lifecycle that hashing helpers lack: named
keys, versions, envelope encryption, rotation, revocation and crypto-shredding.
Password hashing remains handled by [`Encryption`](/docs/encryption).

## Configuration

```ts
// raiton.config.ts
export default {
  vault: {
    enabled: true,
    provider: "local",
    masterKeyEnv: "RAITON_VAULT_MASTER_KEY",
    defaultKeyId: "app",
    rotationDays: 90,
  },
}
```

| Option | Default | Role |
|---|---|---|
| `vault.enabled` | `false` | Enable the vault |
| `vault.provider` | `local` | Key provider |
| `vault.masterKeyEnv` | `RAITON_VAULT_MASTER_KEY` | Root key environment variable |
| `vault.defaultKeyId` | — | Default key |
| `vault.rotationDays` | — | Expected rotation window (days) |
| `vault.keyPrefix` | `vault` | Prefix for generated key identifiers |

With the `local` provider, `masterKey` must contain at least 32 characters.
Without a value, an ephemeral key is generated at startup: encrypted data
becomes unreadable after a restart. `local` is therefore reserved for
development and tests.

`rotationDays` documents the expected window but does not schedule rotation:
trigger it with `vault.rotate()` or your scheduler. In production, provide a
KMS/HSM `VaultKeyProvider`:

```ts
import { Vault, VaultRuntime } from "raiton/framework"

const kmsProvider = new AwsKmsKeyProvider()
const vault = new Vault({ provider: kmsProvider, defaultKeyId: "app" })

VaultRuntime.use(vault)
VaultRuntime.registerProvider("aws-kms", vault)
```

`registerProvider(name, vault)` registers a **vault service** (not just a key
provider); `configureFromProject()` selects it when `vault.provider` matches the
name.

## Encryption

```ts
import { VaultRuntime } from "raiton/framework"

const vault = VaultRuntime.get()
const envelope = await vault.encrypt("secret", { aad: "user:42" })
const plaintext = await vault.decryptText(envelope, { aad: "user:42" })
```

The envelope contains `v`, `keyId`, `keyVersion`, `algorithm` (`aes-256-gcm`),
`iv`, `tag`, `ciphertext`, the optional `aad` and `createdAt`. Decryption with a
different AAD fails.

### `VaultService` contract

| Member | Role |
|---|---|
| `provider` | The `VaultKeyProvider` in use |
| `encrypt(value, { keyId?, aad? })` | Creates an envelope |
| `decrypt(envelope, { aad? })` | Returns decrypted bytes |
| `decryptText(envelope, { aad? })` | Returns decrypted text |
| `sign(value, { keyId? })` | HMAC-SHA256 signature |
| `verify(value, signature, { keyId? })` | Constant-time verification |
| `rotate(keyId)` | Creates and activates a new version |
| `shred(keyId)` | Revokes and destroys every version |
| `health()` | Status, provider and key count |

`encrypt()` resolves the key in this order: explicit `keyId`, `defaultKeyId`,
first active key, then lazy creation of a `default` key.

### `VaultKeyProvider` contract

```ts
interface VaultKeyProvider {
  readonly name: string
  createKey(options?: { id?: string; metadata?: Record<string, unknown> }): Promise<VaultKeyRecord>
  getKey(id: string, version?: number): Promise<VaultKeyMaterial | undefined>
  rotateKey(id: string): Promise<VaultKeyRecord>
  revokeKey(id: string, version?: number): Promise<boolean>
  listKeys(): Promise<VaultKeyRecord[]>
  close?(): void | Promise<void>
}
```

A `VaultKeyRecord` carries `id`, `version`, `algorithm`, `status` (`active`,
`retired`, `revoked`), `createdAt`, `rotatedAt`, `revokedAt` and `metadata`.

## Encrypted fields

```ts
import { Encrypted, encryptEntity, decryptEntity } from "raiton/framework"

class Account {
  @Encrypted()
  secret = "…"
}

const stored = await encryptEntity(vault, account)
const clear = await decryptEntity(vault, stored)
```

`encryptFields` and `decryptFields` cover undecorated objects:

```ts
const stored = await encryptFields(vault, account, ["secret", "token"], { aad: "account:42" })
const clear = await decryptFields(vault, stored, ["secret", "token"], { aad: "account:42" })
```

`@Encrypted({ keyId?, aad? })` only records metadata. The value stays readable in
memory; `encryptEntity()` / `decryptEntity()` apply the transformation at the
persistence boundary. `encryptFields()` and `decryptFields()` return a shallow
copy, never the original object.

## Rotation and shredding

```ts
await vault.rotate("app") // new active version
await vault.shred("app")  // revoke and destroy key material
```

Old envelopes remain decryptable until revocation. `shred` makes decryption
impossible: it is the crypto-shredding primitive for GDPR erasure.

## Signing

```ts
const signature = await vault.sign("payload")
const valid = await vault.verify("payload", signature)
```

Signing uses the active key and remains verifiable after rotation until the old
version is revoked.

## Runtime and lifecycle

```ts
import {
  LocalKeyProvider,
  Vault,
  VaultRuntime,
  createLocalVault,
  createVault,
  createVaultHarness,
} from "raiton/framework"

// Global service configured from raiton.config.ts.
const vault = await VaultRuntime.configureFromProject()
VaultRuntime.has()  // has a vault already been resolved?
VaultRuntime.reset()

// Local instance using the local provider.
const local = createVault({ defaultKeyId: "app" })
const same = createLocalVault({ keyPrefix: "app" })

// Instance with an explicit key provider.
const custom = new Vault({
  provider: new LocalKeyProvider({ masterKey: process.env.MY_MASTER_KEY, keyPrefix: "app" }),
  defaultKeyId: "app",
})

// Isolated test harness.
const { vault: testVault } = createVaultHarness("test-master-key-at-least-32-characters")
```

`createVault()` and `createLocalVault()` build a `Vault` with the
`LocalKeyProvider`. `LocalKeyProvider` is the provided in-memory provider;
instantiate `Vault` directly to plug in a KMS/HSM provider.

`VaultRuntime.get()` lazily creates a local vault. `configureFromProject()`
respects `vault.enabled`, selects a service registered with
`registerProvider()`, or builds the local provider.

## Tests

`createVaultHarness(masterKey?)` provides a deterministic in-memory vault without
touching the global runtime. Tests can encrypt, decrypt, sign, rotate and shred
keys like production.

## Stable errors

| Code | Cause |
|---|---|
| `VAULT_INVALID_ENVELOPE` | Missing envelope, wrong version or algorithm |
| `VAULT_KEY_NOT_FOUND` | Key or version not found |
| `VAULT_KEY_REVOKED` | Revoked key or destroyed key material |
| `VAULT_DECRYPT_FAILED` | Invalid authentication tag, AAD or key |
| `VAULT_DISABLED` | Vault used while disabled |

## CLI

```bash
bun raiton vault doctor --json
bun raiton vault keys --json
```

`vault doctor` checks the provider and key inventory; `vault keys` lists ids,
versions, statuses and creation dates. No key material is printed.

## See also

- [Encryption and passwords](/docs/encryption)
- [Application ports](/docs/ports) — protect integration secrets
- [Configuration](/docs/configuration#vault)
- [Security](/docs/security)
- [Manifest and introspection](/docs/manifest)
