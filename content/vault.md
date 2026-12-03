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
| `vault.rotationDays` | — | Fenêtre de rotation attendue (jours) |
| `vault.keyPrefix` | `vault` | Préfixe des identifiants de clés générées |

Avec le provider `local`, `masterKey` doit contenir au moins 32 caractères. Sans
valeur, une clé éphémère est générée au démarrage : les données chiffrées
deviennent illisibles après redémarrage. `local` est donc réservé au
développement et aux tests.

`rotationDays` documente la fenêtre attendue mais ne planifie pas la rotation :
déclenchez-la avec `vault.rotate()` ou votre scheduler. En production, fournissez
un `VaultKeyProvider` KMS/HSM :

```ts
import { Vault, VaultRuntime } from "raiton/framework"

const kmsProvider = new AwsKmsKeyProvider()
const vault = new Vault({ provider: kmsProvider, defaultKeyId: "app" })

VaultRuntime.use(vault)
VaultRuntime.registerProvider("aws-kms", vault)
```

`registerProvider(name, vault)` enregistre un **service vault** (pas seulement
un provider de clés) ; `configureFromProject()` le sélectionne lorsque
`vault.provider` vaut ce nom.

## Chiffrement

```ts
import { VaultRuntime } from "raiton/framework"

const vault = VaultRuntime.get()
const envelope = await vault.encrypt("secret", { aad: "user:42" })
const plaintext = await vault.decryptText(envelope, { aad: "user:42" })
```

L'enveloppe contient `v`, `keyId`, `keyVersion`, `algorithm` (`aes-256-gcm`),
`iv`, `tag`, `ciphertext`, l'`aad` éventuel et `createdAt`. Un déchiffrement avec
un AAD différent échoue.

### Contrat `VaultService`

| Membre | Rôle |
|---|---|
| `provider` | `VaultKeyProvider` utilisé |
| `encrypt(value, { keyId?, aad? })` | Crée une enveloppe |
| `decrypt(envelope, { aad? })` | Renvoie les octets déchiffrés |
| `decryptText(envelope, { aad? })` | Renvoie le texte déchiffré |
| `sign(value, { keyId? })` | Signature HMAC-SHA256 |
| `verify(value, signature, { keyId? })` | Vérification à temps constant |
| `rotate(keyId)` | Crée et active une nouvelle version |
| `shred(keyId)` | Révoque et détruit toutes les versions |
| `health()` | État, provider et nombre de clés |

`encrypt()` résout la clé dans cet ordre : `keyId` explicite, `defaultKeyId`,
première clé active, puis création paresseuse d'une clé `default`.

### Contrat `VaultKeyProvider`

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

Un `VaultKeyRecord` porte `id`, `version`, `algorithm`, `status`
(`active`, `retired`, `revoked`), `createdAt`, `rotatedAt`, `revokedAt` et
`metadata`.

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

`encryptFields` et `decryptFields` couvrent les objets non décorés :

```ts
const stored = await encryptFields(vault, account, ["secret", "token"], { aad: "account:42" })
const clear = await decryptFields(vault, stored, ["secret", "token"], { aad: "account:42" })
```

`@Encrypted({ keyId?, aad? })` ne fait qu'enregistrer la métadonnée. La valeur
reste lisible en mémoire ; `encryptEntity()` / `decryptEntity()` appliquent la
transformation à la frontière de persistance. `encryptFields()` et
`decryptFields()` renvoient une copie superficielle, jamais l'objet d'origine.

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

## Runtime et cycle de vie

```ts
import {
  LocalKeyProvider,
  Vault,
  VaultRuntime,
  createLocalVault,
  createVault,
  createVaultHarness,
} from "raiton/framework"

// Service global, configuré depuis raiton.config.ts.
const vault = await VaultRuntime.configureFromProject()
VaultRuntime.has()  // un vault a-t-il déjà été résolu ?
VaultRuntime.reset()

// Instance locale avec le provider local.
const local = createVault({ defaultKeyId: "app" })
const same = createLocalVault({ keyPrefix: "app" })

// Instance avec un provider de clés explicite.
const custom = new Vault({
  provider: new LocalKeyProvider({ masterKey: process.env.MY_MASTER_KEY, keyPrefix: "app" }),
  defaultKeyId: "app",
})

// Harnais isolé pour les tests.
const { vault: testVault } = createVaultHarness("test-master-key-at-least-32-characters")
```

`createVault()` et `createLocalVault()` construisent un `Vault` avec le
`LocalKeyProvider`. `LocalKeyProvider` est le provider en mémoire fourni ;
instanciez `Vault` directement pour brancher un provider KMS/HSM.

`VaultRuntime.get()` crée un vault local à la demande. `configureFromProject()`
respecte `vault.enabled`, sélectionne un service enregistré via
`registerProvider()` ou construit le provider local.

## Tests

`createVaultHarness(masterKey?)` fournit un vault déterministe en mémoire, sans
toucher au runtime global. Les tests peuvent chiffrer, déchiffrer, signer,
tourner et effacer des clés comme en production.

## Erreurs stables

| Code | Cause |
|---|---|
| `VAULT_INVALID_ENVELOPE` | Enveloppe absente, mauvaise version ou mauvais algorithme |
| `VAULT_KEY_NOT_FOUND` | Clé ou version introuvable |
| `VAULT_KEY_REVOKED` | Clé révoquée ou matière détruite |
| `VAULT_DECRYPT_FAILED` | Tag d'authentification, AAD ou clé invalide |
| `VAULT_DISABLED` | Vault utilisé alors qu'il est désactivé |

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
- [Ports applicatifs](/docs/ports) — protéger les secrets des intégrations
- [Configuration](/docs/configuration#vault)
- [Sécurité](/docs/security)
- [Manifeste et introspection](/docs/manifest)
