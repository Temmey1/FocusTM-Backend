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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PushSubscriptionsController = void 0;
const common_1 = require("@nestjs/common");
const push_subscriptions_service_1 = require("./push-subscriptions.service");
const firebase_auth_guard_1 = require("../../common/guards/firebase-auth.guard");
const admin_guard_1 = require("../../common/guards/admin.guard");
let PushSubscriptionsController = class PushSubscriptionsController {
    constructor(service) {
        this.service = service;
    }
    getPublicKey() {
        const key = this.service.getVapidPublicKey();
        return { publicKey: key };
    }
    async subscribe(req, body) {
        if (!body?.endpoint || !body?.keys?.p256dh || !body?.keys?.auth) {
            throw new common_1.BadRequestException("subscription endpoint and keys are required");
        }
        const created = await this.service.subscribe({
            userId: req.user.uid,
            userEmail: req.user.email || undefined,
            endpoint: body.endpoint,
            keys: body.keys,
            scope: body.scope || "admin",
        });
        return created;
    }
    async setEnabled(req, body) {
        if (!body?.endpoint)
            throw new common_1.BadRequestException("endpoint is required");
        return this.service.setEnabled(req.user.uid, body.endpoint, !!body.enabled);
    }
    mine(req) {
        return this.service.mySubscriptions(req.user.uid);
    }
    async unsubscribe(req, body) {
        if (!body?.endpoint)
            throw new common_1.BadRequestException("endpoint is required");
        return this.service.unsubscribe(req.user.uid, body.endpoint);
    }
    async sendTest(req, body) {
        return this.service.broadcastToAdmins({
            title: body?.title || "FocusTM — Test notification",
            body: body?.body || "Web notifications are working. You'll receive these when new orders arrive.",
            requireInteraction: true,
            timestamp: Date.now(),
            data: { type: "test", from: req.user.uid },
        });
    }
};
exports.PushSubscriptionsController = PushSubscriptionsController;
__decorate([
    (0, common_1.Get)("public-key"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PushSubscriptionsController.prototype, "getPublicKey", null);
__decorate([
    (0, common_1.Post)(),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], PushSubscriptionsController.prototype, "subscribe", null);
__decorate([
    (0, common_1.Put)("enabled"),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], PushSubscriptionsController.prototype, "setEnabled", null);
__decorate([
    (0, common_1.Get)("mine"),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], PushSubscriptionsController.prototype, "mine", null);
__decorate([
    (0, common_1.Delete)(),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], PushSubscriptionsController.prototype, "unsubscribe", null);
__decorate([
    (0, common_1.UseGuards)(admin_guard_1.AdminGuard),
    (0, common_1.Post)("test"),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], PushSubscriptionsController.prototype, "sendTest", null);
exports.PushSubscriptionsController = PushSubscriptionsController = __decorate([
    (0, common_1.UseGuards)(firebase_auth_guard_1.FirebaseAuthGuard),
    (0, common_1.Controller)("push-subscriptions"),
    __metadata("design:paramtypes", [push_subscriptions_service_1.PushSubscriptionsService])
], PushSubscriptionsController);
//# sourceMappingURL=push-subscriptions.controller.js.map