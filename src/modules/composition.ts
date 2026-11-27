import "server-only";

import { AirtableStudyAbroadDemoClient } from "@/infrastructure/airtable/study-abroad-demo.client";
import {
  getAirtableDemoReadToken,
  getNotificationOwnerEmail,
  getResendConfig,
} from "@/infrastructure/config/env";
import { createPrismaClient, prisma } from "@/infrastructure/database/prisma";
import { logger } from "@/infrastructure/logging/logger";
import { ResendClient } from "@/infrastructure/resend/client";
import { createPrivateBlobReadUrl } from "@/infrastructure/vercel-blob/read-url";
import { ContactRequestRepository } from "./contact/repository";
import { ContactService } from "./contact/service";
import { NotificationService } from "./notification/service";
import { PrismaPublicPortfolioRepository } from "./portfolio/repositories/public-portfolio.repository";
import { PublicPortfolioService } from "./portfolio/services/public-portfolio.service";
import { PrismaPortfolioSeedRepository } from "./portfolio/repositories/portfolio-seed.repository";
import { PortfolioSeedService } from "./portfolio/seed.service";
import { StudyAbroadDemoService } from "./study-abroad-demo/service";

const notificationService = new NotificationService(
  new ResendClient(getResendConfig),
  () => ({ adminEmail: getNotificationOwnerEmail(), fromEmail: getResendConfig().fromEmail }),
  logger,
);

export const contactService = new ContactService(
  new ContactRequestRepository(prisma),
  notificationService,
);

export const publicPortfolioService = new PublicPortfolioService(
  new PrismaPublicPortfolioRepository(prisma),
);

export const studyAbroadDemoService = new StudyAbroadDemoService(
  new AirtableStudyAbroadDemoClient(getAirtableDemoReadToken),
  createPrivateBlobReadUrl,
  "rechWoaj0SLr16Hv5",
  logger,
);

export function createPortfolioSeedSession(connection: string) {
  const client = createPrismaClient(connection);

  return {
    service: new PortfolioSeedService(new PrismaPortfolioSeedRepository(client)),
    disconnect: () => client.$disconnect(),
  };
}
