/**
 * Cifrado en reposo de secretos de terceros (tokens de WhatsApp, etc.).
 * AES-256-GCM con clave derivada (SHA-256) de la variable de entorno KEY_SECRETS.
 * Formato guardado: v1:<iv>:<authTag>:<datos> (base64).
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const VERSION = 'v1';

function getKey(): Buffer {
  const key = process.env.KEY_SECRETS;
  if (!key) throw new Error('KEY_SECRETS no está definida: es necesaria para cifrar secretos de terceros');
  return createHash('sha256').update(key).digest();
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, getKey(), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString('base64'), tag.toString('base64'), data.toString('base64')].join(':');
}

export function decryptSecret(stored: string): string {
  const [version, iv, tag, data] = stored.split(':');
  if (version !== VERSION || !iv || !tag || !data) throw new Error('Formato de secreto cifrado no reconocido');
  const decipher = createDecipheriv(ALGORITHM, getKey(), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
}
