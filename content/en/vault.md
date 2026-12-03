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
| `vault.rotationDays` | — | Rotation reminder |

`local` is meant for development and tests. In production, register a KMS/HSM
provider:

```ts
import { VaultRuntime } from "raiton/framework"

VaultRuntime.use(myKmsVault)
VaultRuntime.registerProvider("aws-kms", myKmsVault)
```

## Encryption

```ts
import { VaultRuntime } from "raiton/framework"

const vault = VaultRuntime.get()
const envelope = await vault.encrypt("secret", { aad: "user:42" })
const plaintext = await vault.decryptText(envelope, { aad: "user:42" })
```

The envelope contains `keyId`, `keyVersion`, `iv`, `tag` and `ciphertext`.
Decryption with a different AAD fails.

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

`encryptFields` and `decryptFields` cover undecorated objects.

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

## CLI

```bash
bun raiton vault doctor --json
bun raiton vault keys --json
```

`vault doctor` checks the provider and key inventory; `vault keys` lists ids,
versions, statuses and creation dates. No key material is printed.

## See also

- [Encryption and passwords](/docs/encryption)
- [Configuration](/docs/configuration#vault)
- [Security](/docs/security)
- [Manifest and introspection](/docs/manifest)
