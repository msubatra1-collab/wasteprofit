CREATE TABLE `waste_predictions` (
  `id` varchar(32) NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `category` enum('Plastic','Paper','Metal','Glass','Organic') NOT NULL,
  `quantityKg` double NOT NULL,
  `purity` int NOT NULL,
  `zone` enum('Local','Regional','Extended') NOT NULL,
  `frequency` enum('One-time','Weekly','Daily') NOT NULL,
  `marketValue` double NOT NULL,
  `processingCost` double NOT NULL,
  `transportCost` double NOT NULL,
  `revenue` double NOT NULL,
  `profit` double NOT NULL,
  `pathway` enum('Recycling','Composting','Reusable Raw Materials') NOT NULL,
  PRIMARY KEY (`id`)
);
--> statement-breakpoint
CREATE TABLE `waste_contacts` (
  `id` varchar(32) NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `name` varchar(100) NOT NULL,
  `email` varchar(320) NOT NULL,
  `subject` varchar(160) NOT NULL,
  `message` text NOT NULL,
  PRIMARY KEY (`id`)
);
