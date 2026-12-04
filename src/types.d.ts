declare module "web-push" {
  export interface PushSubscription { endpoint: string; keys: { p256dh: string; auth: string } }
  export interface VapidKeys { publicKey: string; privateKey: string }
  export function generateVAPIDKeys(): VapidKeys;
  export function sendNotification(
    sub: PushSubscription,
    payload?: string,
    options?: { vapidDetails?: { subject: string; publicKey: string; privateKey: string }; TTL?: number }
  ): Promise<{ statusCode: number }>;
}
