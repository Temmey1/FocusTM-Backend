"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_crypto_1 = require("node:crypto");
const crypto = globalThis.crypto ?? node_crypto_1.webcrypto;
function uint8ToB64url(buf) {
    let binary = "";
    for (let i = 0; i < buf.byteLength; i++)
        binary += String.fromCharCode(buf[i]);
    return Buffer.from(binary, "binary")
        .toString("base64")
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");
}
function b64urlToUint8(base64url) {
    const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
    const raw = Buffer.from(base64, "base64").toString("binary");
    const arr = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++)
        arr[i] = raw.charCodeAt(i);
    return arr;
}
async function main() {
    const pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]));
    const rawPublic = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
    const jwkPrivate = await crypto.subtle.exportKey("jwk", pair.privateKey);
    const rawPrivate = b64urlToUint8(jwkPrivate.d);
    console.log("\nAdd these to your backend's .env:\n");
    console.log(`VAPID_PUBLIC_KEY=${uint8ToB64url(rawPublic)}`);
    console.log(`VAPID_PRIVATE_KEY=${uint8ToB64url(rawPrivate)}`);
    console.log(`VAPID_CONTACT_EMAIL=admin@focustm.com\n`);
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
//# sourceMappingURL=generate-vapid-keys.js.map