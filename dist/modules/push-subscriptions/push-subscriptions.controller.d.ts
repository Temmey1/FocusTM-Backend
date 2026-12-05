import { PushSubscriptionsService } from "./push-subscriptions.service";
export declare class PushSubscriptionsController {
    private readonly service;
    constructor(service: PushSubscriptionsService);
    getPublicKey(): {
        publicKey: string;
    };
    subscribe(req: any, body: {
        endpoint: string;
        keys: {
            p256dh: string;
            auth: string;
        };
        scope?: string;
    }): Promise<import("mongoose").Document<unknown, {}, import("./push-subscription.schema").PushSubscriptionDocument, {}, {}> & import("./push-subscription.schema").PushSubscription & import("mongoose").Document<import("mongoose").Types.ObjectId, any, any, Record<string, any>, {}> & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    }>;
    setEnabled(req: any, body: {
        endpoint: string;
        enabled: boolean;
    }): Promise<import("mongoose").UpdateWriteOpResult>;
    mine(req: any): Promise<(import("mongoose").Document<unknown, {}, import("./push-subscription.schema").PushSubscriptionDocument, {}, {}> & import("./push-subscription.schema").PushSubscription & import("mongoose").Document<import("mongoose").Types.ObjectId, any, any, Record<string, any>, {}> & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    })[]>;
    unsubscribe(req: any, body: {
        endpoint: string;
    }): Promise<any>;
    sendTest(req: any, body?: {
        title?: string;
        body?: string;
    }): Promise<{
        targetCount: number;
        sent: number;
    }>;
}
