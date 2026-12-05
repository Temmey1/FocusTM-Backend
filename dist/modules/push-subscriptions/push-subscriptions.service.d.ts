import { Model } from "mongoose";
import { PushSubscription, PushSubscriptionDocument } from "./push-subscription.schema";
import { ConfigService } from "@nestjs/config";
export interface WebPushPayload {
    title: string;
    body: string;
    icon?: string;
    badge?: string;
    image?: string;
    data?: any;
    tag?: string;
    requireInteraction?: boolean;
    timestamp?: number;
}
export declare class PushSubscriptionsService {
    private model;
    private config;
    private readonly logger;
    constructor(model: Model<PushSubscriptionDocument>, config: ConfigService);
    private getVapidKeypair;
    getVapidPublicKey(): string | null;
    subscribe(dto: {
        userId: string;
        userEmail?: string;
        endpoint: string;
        keys: {
            p256dh: string;
            auth: string;
        };
        scope?: string;
    }): Promise<import("mongoose").Document<unknown, {}, PushSubscriptionDocument, {}, {}> & PushSubscription & import("mongoose").Document<import("mongoose").Types.ObjectId, any, any, Record<string, any>, {}> & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    }>;
    setEnabled(userId: string, endpoint: string, enabled: boolean): Promise<import("mongoose").UpdateWriteOpResult>;
    listForScope(scope: string): Promise<(import("mongoose").Document<unknown, {}, PushSubscriptionDocument, {}, {}> & PushSubscription & import("mongoose").Document<import("mongoose").Types.ObjectId, any, any, Record<string, any>, {}> & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    })[]>;
    mySubscriptions(userId: string): Promise<(import("mongoose").Document<unknown, {}, PushSubscriptionDocument, {}, {}> & PushSubscription & import("mongoose").Document<import("mongoose").Types.ObjectId, any, any, Record<string, any>, {}> & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    })[]>;
    unsubscribe(userId: string, endpoint: string): Promise<any>;
    private encryptPayload;
    private rawToJwk;
    private genServerKeyPair;
    private generateVapidToken;
    private sendOne;
    broadcastToAdmins(payload: WebPushPayload): Promise<{
        targetCount: number;
        sent: number;
    }>;
}
