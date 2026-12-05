"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PushSubscriptionsModule = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const push_subscription_schema_1 = require("./push-subscription.schema");
const push_subscriptions_service_1 = require("./push-subscriptions.service");
const push_subscriptions_controller_1 = require("./push-subscriptions.controller");
let PushSubscriptionsModule = class PushSubscriptionsModule {
};
exports.PushSubscriptionsModule = PushSubscriptionsModule;
exports.PushSubscriptionsModule = PushSubscriptionsModule = __decorate([
    (0, common_1.Module)({
        imports: [mongoose_1.MongooseModule.forFeature([{ name: push_subscription_schema_1.PushSubscription.name, schema: push_subscription_schema_1.PushSubscriptionSchema }])],
        providers: [push_subscriptions_service_1.PushSubscriptionsService],
        controllers: [push_subscriptions_controller_1.PushSubscriptionsController],
        exports: [push_subscriptions_service_1.PushSubscriptionsService],
    })
], PushSubscriptionsModule);
//# sourceMappingURL=push-subscriptions.module.js.map