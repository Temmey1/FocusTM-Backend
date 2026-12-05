"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var PushSubscriptionsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PushSubscriptionsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const push_subscription_schema_1 = require("./push-subscription.schema");
const https = require("https");
const http = require("http");
const config_1 = require("@nestjs/config");
const node_crypto_1 = require("node:crypto");
const crypto = globalThis.crypto ?? node_crypto_1.webcrypto;
function b64urlToUint8(base64url) {
    const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
    const raw = Buffer.from(base64, "base64").toString("binary");
    const arr = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++)
        arr[i] = raw.charCodeAt(i);
    return arr;
}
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
function concatUint8(arrays) {
    const totalLen = arrays.reduce((s, a) => s + a.byteLength, 0);
    const out = new Uint8Array(totalLen);
    let offset = 0;
    for (const a of arrays) {
        out.set(a, offset);
        offset += a.byteLength;
    }
    return out;
}
async function hmacSha256(key, data) {
    const cryptoKey = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    return crypto.subtle.sign("HMAC", cryptoKey, data);
}
async function hkdfExtractExpand(salt, ikm, info, length) {
    const prk = new Uint8Array(await hmacSha256(salt, ikm));
    let t = new Uint8Array(0);
    const okmParts = [];
    let counter = 1;
    while (okmParts.reduce((s, p) => s + p.byteLength, 0) < length) {
        const input = concatUint8([t, info, new Uint8Array([counter])]);
        t = new Uint8Array(await hmacSha256(prk, input));
        okmParts.push(t);
        counter++;
    }
    return concatUint8(okmParts).slice(0, length);
}
async function ecdhComputeSecret(publicKeyJwk, privateKeyJwk) {
    const [pub, priv] = await Promise.all([
        crypto.subtle.importKey("jwk", publicKeyJwk, { name: "ECDH", namedCurve: "P-256" }, false, []),
        crypto.subtle.importKey("jwk", privateKeyJwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]),
    ]);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: pub }, priv, 256));
}
let PushSubscriptionsService = PushSubscriptionsService_1 = class PushSubscriptionsService {
    constructor(model, config) {
        this.model = model;
        this.config = config;
        this.logger = new common_1.Logger(PushSubscriptionsService_1.name);
    }
    getVapidKeypair() {
        const privateB64 = this.config.get("VAPID_PRIVATE_KEY");
        const publicB64 = this.config.get("VAPID_PUBLIC_KEY");
        if (!privateB64 || !publicB64)
            return null;
        const privateBytes = b64urlToUint8(privateB64);
        const publicBytes = b64urlToUint8(publicB64);
        if (privateBytes.length !== 32)
            return null;
        return { privateBytes, publicBytes, publicB64 };
    }
    getVapidPublicKey() {
        return this.getVapidKeypair()?.publicB64 ?? null;
    }
    async subscribe(dto) {
        const filter = { userId: dto.userId, endpoint: dto.endpoint };
        const update = {
            userId: dto.userId,
            userEmail: dto.userEmail,
            endpoint: dto.endpoint,
            keys: dto.keys,
            scope: dto.scope || "admin",
            enabled: true,
            lastError: null,
        };
        return this.model.findOneAndUpdate(filter, update, { upsert: true, new: true, setDefaultsOnInsert: true }).exec();
    }
    async setEnabled(userId, endpoint, enabled) {
        return this.model.updateOne({ userId, endpoint }, { enabled, lastError: null }).exec();
    }
    async listForScope(scope) {
        return this.model.find({ scope, enabled: true }).exec();
    }
    async mySubscriptions(userId) {
        return this.model.find({ userId }).exec();
    }
    async unsubscribe(userId, endpoint) {
        return this.model.deleteOne({ userId, endpoint }).exec();
    }
    async encryptPayload(payloadBytes, userPublicKey, userAuth, serverPubBytes, serverPrivJwk) {
        const userPubJwk = this.rawToJwk(userPublicKey, "P-256");
        const ecdhSecret = await ecdhComputeSecret(userPubJwk, serverPrivJwk);
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const info = concatUint8([
            new TextEncoder().encode("WebPush: info\x00"),
            userPublicKey,
            serverPubBytes,
        ]);
        const ikm = await hkdfExtractExpand(userAuth, ecdhSecret, info, 32);
        const cekInfo = concatUint8([
            new TextEncoder().encode("Content-Encoding: aes128gcm\x00"),
            new Uint8Array(0),
        ]);
        const nonceInfo = concatUint8([
            new TextEncoder().encode("Content-Encoding: nonce\x00"),
            new Uint8Array(0),
        ]);
        const cek = await hkdfExtractExpand(salt, ikm, cekInfo, 16);
        const nonce = await hkdfExtractExpand(salt, ikm, nonceInfo, 12);
        const iv = new Uint8Array(nonce.byteLength);
        iv.set(nonce);
        const recordSize = payloadBytes.byteLength + 16 + 1;
        const padded = new Uint8Array(recordSize - 16);
        padded.set(payloadBytes);
        padded[payloadBytes.byteLength] = 0x02;
        const aesKey = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["encrypt"]);
        const encrypted = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, padded));
        const header = new Uint8Array(salt.byteLength + 4 + 1 + serverPubBytes.byteLength);
        header.set(salt, 0);
        const rs = new DataView(header.buffer, salt.byteLength, 4);
        rs.setUint32(0, recordSize, false);
        header[salt.byteLength + 4] = serverPubBytes.byteLength;
        header.set(serverPubBytes, salt.byteLength + 5);
        return concatUint8([header, encrypted]);
    }
    rawToJwk(raw, crv) {
        if (raw.length !== 65)
            throw new Error("raw key must be 65 bytes uncompressed");
        const x = uint8ToB64url(raw.slice(1, 33));
        const y = uint8ToB64url(raw.slice(33, 65));
        return { kty: "EC", crv, x, y, ext: true };
    }
    async genServerKeyPair() {
        const pair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
        const [pubJwk, privJwk] = await Promise.all([
            crypto.subtle.exportKey("jwk", pair.publicKey),
            crypto.subtle.exportKey("jwk", pair.privateKey),
        ]);
        const x = b64urlToUint8(pubJwk.x);
        const y = b64urlToUint8(pubJwk.y);
        const serverPub = concatUint8([new Uint8Array([0x04]), x, y]);
        return { serverPub, privJwk };
    }
    async generateVapidToken(endpointUrl, serverPubB64, serverPrivBytes) {
        const audience = `${endpointUrl.protocol}//${endpointUrl.host}`;
        const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 12;
        const header = { alg: "ES256", typ: "JWT" };
        const payload = { aud: audience, exp, sub: `mailto:${this.config.get("VAPID_CONTACT_EMAIL") || "admin@focustm.com"}` };
        const signingInput = `${uint8ToB64url(new TextEncoder().encode(JSON.stringify(header)))}.${uint8ToB64url(new TextEncoder().encode(JSON.stringify(payload)))}`;
        const dJwk = {
            kty: "EC",
            crv: "P-256",
            d: uint8ToB64url(serverPrivBytes),
            x: "",
            y: "",
            ext: true,
        };
        const publicBytes = b64urlToUint8(serverPubB64);
        if (publicBytes.length === 65) {
            dJwk.x = uint8ToB64url(publicBytes.slice(1, 33));
            dJwk.y = uint8ToB64url(publicBytes.slice(33, 65));
        }
        const privKey = await crypto.subtle.importKey("jwk", dJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
        const signature = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privKey, new TextEncoder().encode(signingInput)));
        const r = signature.slice(0, 32);
        const s = signature.slice(32, 64);
        return `${signingInput}.${uint8ToB64url(concatUint8([r, s]))}`;
    }
    async sendOne(sub, payloadJson) {
        const vapid = this.getVapidKeypair();
        if (!vapid) {
            this.logger.warn("Skipping web push: VAPID keys not configured. Set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and optionally VAPID_CONTACT_EMAIL in .env");
            return { ok: false, reason: "missing-vapid" };
        }
        let endpointUrl;
        try {
            endpointUrl = new URL(sub.endpoint);
        }
        catch {
            return { ok: false, reason: "invalid-endpoint" };
        }
        if (!endpointUrl.hostname || !endpointUrl.protocol) {
            return { ok: false, reason: "invalid-endpoint" };
        }
        const userPublicKey = b64urlToUint8(sub.keys.p256dh);
        const userAuth = b64urlToUint8(sub.keys.auth);
        const { serverPub, privJwk } = await this.genServerKeyPair();
        const serverPubB64Local = uint8ToB64url(serverPub);
        this.rawToJwk(serverPub, "P-256");
        const payloadBytes = new TextEncoder().encode(payloadJson);
        const encrypted = await this.encryptPayload(payloadBytes, userPublicKey, userAuth, serverPub, privJwk);
        const token = await this.generateVapidToken(endpointUrl, vapid.publicB64, vapid.privateBytes);
        const options = {
            hostname: endpointUrl.hostname,
            port: endpointUrl.port ? Number(endpointUrl.port) : (endpointUrl.protocol === "https:" ? 443 : 80),
            path: endpointUrl.pathname + endpointUrl.search,
            method: "POST",
            headers: {
                "Content-Type": "application/octet-stream",
                "Content-Encoding": "aes128gcm",
                TTL: "43200",
                Authorization: `vapid t=${token}, k=${vapid.publicB64}`,
                "Crypto-Key": `dh=${serverPubB64Local}`,
                "Content-Length": encrypted.byteLength,
            },
        };
        return new Promise((resolve) => {
            const transport = endpointUrl.protocol === "https:" ? https : http;
            const req = transport.request(options, (res) => {
                const status = res.statusCode ?? 0;
                resolve({ ok: status >= 200 && status < 300, status });
            });
            req.on("error", (err) => resolve({ ok: false, reason: err.message }));
            req.write(Buffer.from(encrypted.buffer, encrypted.byteOffset, encrypted.byteLength));
            req.end();
        });
    }
    async broadcastToAdmins(payload) {
        const subs = await this.listForScope("admin");
        const payloadJson = JSON.stringify(payload);
        let sent = 0;
        for (const sub of subs) {
            try {
                const r = await this.sendOne(sub, payloadJson);
                if (r.ok) {
                    sent++;
                    if (sub.lastError) {
                        this.model.updateOne({ _id: sub._id }, { lastError: null }).exec().catch(() => undefined);
                    }
                }
                else if (r.status && (r.status === 404 || r.status === 410)) {
                    this.model.deleteOne({ _id: sub._id }).exec().catch(() => undefined);
                }
                else {
                    this.logger.warn(`Web push failed for endpoint ${sub.endpoint.slice(0, 40)}...: ${r.status} ${r.reason || ""}`);
                    this.model.updateOne({ _id: sub._id }, { lastError: r.reason || `HTTP ${r.status}` }).exec().catch(() => undefined);
                }
            }
            catch (err) {
                this.logger.error("Web push send error", err);
            }
        }
        return { targetCount: subs.length, sent };
    }
};
exports.PushSubscriptionsService = PushSubscriptionsService;
exports.PushSubscriptionsService = PushSubscriptionsService = PushSubscriptionsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(push_subscription_schema_1.PushSubscription.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        config_1.ConfigService])
], PushSubscriptionsService);
//# sourceMappingURL=push-subscriptions.service.js.map