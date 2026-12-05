import { Document } from "mongoose";
export type PushSubscriptionDocument = PushSubscription & Document;
declare class PushKeys {
    p256dh: string;
    auth: string;
}
export declare class PushSubscription {
    userId: string;
    userEmail?: string;
    endpoint: string;
    keys: PushKeys;
    scope?: string;
    enabled?: boolean;
    lastError?: string | null;
    createdAt?: Date;
    updatedAt?: Date;
}
export declare const PushSubscriptionSchema: import("mongoose").Schema<PushSubscription, import("mongoose").Model<PushSubscription, any, any, any, Document<unknown, any, PushSubscription, any, {}> & PushSubscription & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, PushSubscription, Document<unknown, {}, import("mongoose").FlatRecord<PushSubscription>, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").FlatRecord<PushSubscription> & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}>;
export {};
