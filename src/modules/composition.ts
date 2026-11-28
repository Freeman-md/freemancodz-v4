import "server-only";

import { AirtableClient } from "@/infrastructure/airtable/client";
import {
  getAirtableReadToken,
  getBlobReadWriteToken,
  getNotificationOwnerEmail,
  getResendConfig,
} from "@/infrastructure/config/env";
import { createPrismaClient, prisma } from "@/infrastructure/database/prisma";
import { logger } from "@/infrastructure/logging/logger";
import { ResendClient } from "@/infrastructure/resend/client";
import { VercelBlobClient } from "@/infrastructure/vercel/blob-client";
import { ContactRequestRepository } from "./contact/repository";
import { ContactService } from "./contact/service";
import { NotificationService } from "./notification/service";
import { PrismaPublicPortfolioRepository } from "./portfolio/repositories/public-portfolio.repository";
import { PublicPortfolioService } from "./portfolio/services/public-portfolio.service";
import { PrismaPortfolioSeedRepository } from "./portfolio/repositories/portfolio-seed.repository";
import { PortfolioSeedService } from "./portfolio/seed.service";
import { StudyAbroadService } from "./study-abroad/service";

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

export const studyAbroadService = new StudyAbroadService(
  new AirtableClient("appQz7S65KE7SkkM7", getAirtableReadToken),
  new VercelBlobClient(getBlobReadWriteToken),
);

export function createPortfolioSeedSession(connection: string) {
  const client = createPrismaClient(connection);

  return {
    service: new PortfolioSeedService(new PrismaPortfolioSeedRepository(client)),
    disconnect: () => client.$disconnect(),
  };
}
