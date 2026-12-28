import { env } from "./env";
import { prisma } from "./prisma";

export async function sendPushNotification(params: {
  userId: string;
  title: string;
  body: string;
  type?: string;
  data?: Record<string, string>;
}): Promise<void> {
  await prisma.notification.create({
    data: {
      userId: params.userId,
      title: params.title,
      body: params.body,
      type: params.type || "ORDER",
      dataJson: params.data || {},
    },
  });

  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_CLIENT_EMAIL) {
    if (env.NODE_ENV !== "test") {
      console.log(`[FCM SANDBOX] -> user=${params.userId} | ${params.title}: ${params.body}`);
    }
    return;
  }

  // Production hook: plug firebase-admin messaging().sendEachForMulticast here once
  // service account credentials are added to backend/.env.
}
