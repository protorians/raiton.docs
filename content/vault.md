---
title: "Vault et chiffrement d'enveloppe"
description: "Gérer des clés nommées et versionnées, chiffrer des champs, faire tourner les clés et effacer par crypto-shredding."
section: fonctionnalites
order: 47
since: "6.20"
---

Le vault ajoute le cycle de vie cryptographique qui manque aux helpers de
hachage : clés nommées, versions, chiffrement d'enveloppe, rotation, révocation
et crypto-shredding. Le hachage de mots de passe reste assuré par
[`Encryption`](/docs/encryption).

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

| Option | Défaut | Rôle |
|---|---|---|
| `vault.enabled` | `false` | Active le vault |
| `vault.provider` | `local` | Fournisseur de clés |
| `vault.masterKeyEnv` | `RAITON_VAULT_MASTER_KEY` | Variable de la clé racine |
| `vault.defaultKeyId` | — | Clé utilisée par défaut |
| `vault.rotationDays` | — | Rappel de rotation |

`local` est destiné au développement et aux tests. En production, enregistrez un
provider KMS/HSM :

```ts
import { VaultRuntime } from "raiton/framework"

VaultRuntime.use(myKmsVault)
VaultRuntime.registerProvider("aws-kms", myKmsVault)
```

## Chiffrement

```ts
import { VaultRuntime } from "raiton/framework"

const vault = VaultRuntime.get()
const envelope = await vault.encrypt("secret", { aad: "user:42" })
const plaintext = await vault.decryptText(envelope, { aad: "user:42" })
```

L'enveloppe contient `keyId`, `keyVersion`, `iv`, `tag` et `ciphertext`. Un
déchiffrement avec un AAD différent échoue.

## Champs chiffrés

```ts
import { Encrypted, encryptEntity, decryptEntity } from "raiton/framework"

class Account {
  @Encrypted()
  secret = "…"
}

const stored = await encryptEntity(vault, account)
const clear = await decryptEntity(vault, stored)
```

`encryptFields` et `decryptFields` couvrent les objets non décorés.

## Rotation et effacement

```ts
await vault.rotate("app") // nouvelle version active
await vault.shred("app")  // révoque et détruit la matière de clé
```

Les anciennes enveloppes restent déchiffrables jusqu'à la révocation. `shred`
rend le déchiffrement impossible : c'est la primitive de crypto-shredding pour
l'effacement RGPD.

## Signature

```ts
const signature = await vault.sign("payload")
const valid = await vault.verify("payload", signature)
```

La signature utilise la clé active et reste vérifiable après rotation tant que
l'ancienne version n'est pas révoquée.

## CLI

```bash
bun raiton vault doctor --json
bun raiton vault keys --json
```

`vault doctor` vérifie le fournisseur et l'inventaire des clés ; `vault keys`
liste les identifiants, versions, statuts et dates de création. Aucune matière
de clé n'est imprimée.

## Voir aussi

- [Chiffrement et mots de passe](/docs/encryption)
- [Configuration](/docs/configuration#vault)
- [Sécurité](/docs/security)
- [Manifeste et introspection](/docs/manifest)
