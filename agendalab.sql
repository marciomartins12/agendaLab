-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Tempo de geração: 14/11/2025 às 01:07
-- Versão do servidor: 10.4.32-MariaDB
-- Versão do PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Banco de dados: `agendalab`
--

-- --------------------------------------------------------

--
-- Estrutura para tabela `bookings`
--

CREATE TABLE `bookings` (
  `id` int(11) NOT NULL,
  `labId` int(11) NOT NULL,
  `userId` int(11) NOT NULL,
  `dataInicio` datetime NOT NULL,
  `dataFim` datetime NOT NULL,
  `status` enum('pendente','confirmado','cancelado') DEFAULT 'pendente',
  `purpose` varchar(255) DEFAULT NULL,
  `requestedSoftwares` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`requestedSoftwares`)),
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `bookings`
--

INSERT INTO `bookings` (`id`, `labId`, `userId`, `dataInicio`, `dataFim`, `status`, `purpose`, `requestedSoftwares`, `createdAt`, `updatedAt`) VALUES
(19, 12, 3, '2025-11-07 08:00:00', '2025-11-07 10:00:00', 'pendente', NULL, '[]', '2025-11-04 23:42:34', '2025-11-04 23:42:34'),
(20, 12, 3, '2025-11-04 10:00:00', '2025-11-10 12:00:00', 'pendente', NULL, '[\"nodejs\"]', '2025-11-04 23:43:14', '2025-11-04 23:43:14'),
(21, 13, 3, '2025-11-28 16:00:00', '2025-11-28 18:00:00', 'pendente', NULL, '[\"xampp\"]', '2025-11-05 12:23:29', '2025-11-05 12:23:29'),
(22, 12, 3, '2025-11-10 14:00:00', '2025-11-10 16:00:00', 'pendente', NULL, '[\"fre fire\"]', '2025-11-05 13:34:36', '2025-11-05 13:34:36'),
(23, 13, 3, '2025-11-10 14:00:00', '2025-11-10 16:00:00', 'pendente', NULL, '[\"xampp\"]', '2025-11-05 13:43:45', '2025-11-05 13:43:45');

-- --------------------------------------------------------

--
-- Estrutura para tabela `faculties`
--

CREATE TABLE `faculties` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `faculties`
--

INSERT INTO `faculties` (`id`, `name`, `createdAt`, `updatedAt`) VALUES
(1, 'Anhanguera Turu II', '2025-10-29 14:26:26', '2025-10-29 14:26:26'),
(2, 'teste123tesssst', '2025-11-04 16:29:56', '2025-11-04 16:29:56');

-- --------------------------------------------------------

--
-- Estrutura para tabela `labs`
--

CREATE TABLE `labs` (
  `id` int(11) NOT NULL,
  `facultyId` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `type` enum('informatica','geral') NOT NULL,
  `location` varchar(255) DEFAULT NULL,
  `capacity` int(11) DEFAULT 0,
  `state` enum('ativo','manutencao','inativo') DEFAULT 'ativo',
  `description` text DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `disabledReason` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `labs`
--

INSERT INTO `labs` (`id`, `facultyId`, `name`, `type`, `location`, `capacity`, `state`, `description`, `metadata`, `createdAt`, `updatedAt`, `disabledReason`) VALUES
(11, 1, 'Lab Geral 1', 'geral', 'Bloco B - Sala 202', 25, 'ativo', 'Espaço multiuso para atividades gerais', '{\"softwares\":[],\"equipamentos\":[\"Projetor\",\"Quadro branco\"]}', '2025-11-04 13:41:20', '2025-11-04 22:11:12', NULL),
(12, 1, 'lab marcio', 'informatica', 'bloco A andar 3', 12, 'ativo', 'slaa de marcio', '{\"equipamento\":[\"app\"],\"software\":[\"appo\",\"nodejs\",\"fre fire\"]}', '2025-11-04 14:47:01', '2025-11-05 13:35:06', NULL),
(13, 1, 'Lab de Informática 1', 'informatica', 'Bloco A - Sala 101', 30, 'ativo', '30 PCs, projetor, softwares básicos', '{\"softwares\":[\"Office\",\"VS Code\",\"Python\"],\"equipamentos\":[\"Projetor\",\"Rede Gigabit\"]}', '2025-11-04 22:11:12', '2025-11-04 22:11:12', NULL),
(14, 1, 'Lab de Informática 2', 'informatica', 'Bloco A - Sala 102', 25, 'manutencao', 'Atualização de hardware em andamento', '{\"softwares\":[\"Office\"],\"equipamentos\":[\"Projetor\",\"Quadro branco\"]}', '2025-11-04 22:11:12', '2025-11-04 22:11:12', 'Em manutenção até próximo mês'),
(15, 1, 'Lab de Informática 3', 'informatica', 'Bloco A - Sala 103', 20, 'inativo', 'Foco em programação e redes', '{\"softwares\":[\"Python\",\"Node.js\",\"Wireshark\"],\"equipamentos\":[\"Switch gerenciável\",\"Projetor\"]}', '2025-11-04 22:11:12', '2025-11-04 23:30:06', 'asdasda'),
(16, 1, 'Lab Geral 2', 'geral', 'Bloco B - Sala 203', 40, 'ativo', 'Capacidade ampliada para turmas grandes', '{\"softwares\":[],\"equipamentos\":[\"Som\",\"Projetor\"]}', '2025-11-04 22:11:12', '2025-11-04 22:11:12', NULL),
(17, 1, 'Lab Geral 3', 'geral', 'Bloco C - Sala 301', 15, 'ativo', 'Espaço em readequação', '{\"softwares\":[],\"equipamentos\":[]}', '2025-11-04 22:11:12', '2025-11-04 23:29:59', NULL);

-- --------------------------------------------------------

--
-- Estrutura para tabela `lab_equipments`
--

CREATE TABLE `lab_equipments` (
  `id` int(11) NOT NULL,
  `labId` int(11) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `lab_equipments`
--

INSERT INTO `lab_equipments` (`id`, `labId`, `name`) VALUES
(2, 12, 'app'),
(3, 13, 'Projetor'),
(4, 13, 'Rede Gigabit'),
(5, 14, 'Projetor'),
(6, 14, 'Quadro branco'),
(7, 15, 'Switch gerenciável'),
(8, 15, 'Projetor'),
(9, 11, 'Projetor'),
(10, 11, 'Quadro branco'),
(11, 16, 'Som'),
(12, 16, 'Projetor');

-- --------------------------------------------------------

--
-- Estrutura para tabela `lab_softwares`
--

CREATE TABLE `lab_softwares` (
  `id` int(11) NOT NULL,
  `labId` int(11) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `lab_softwares`
--

INSERT INTO `lab_softwares` (`id`, `labId`, `name`) VALUES
(3, 12, 'appo'),
(4, 13, 'Office'),
(5, 13, 'VS Code'),
(6, 13, 'Python'),
(7, 14, 'Office'),
(8, 15, 'Python'),
(9, 15, 'Node.js'),
(10, 15, 'Wireshark'),
(11, 12, 'nodejs'),
(12, 12, 'fre fire');

-- --------------------------------------------------------

--
-- Estrutura para tabela `notification_logs`
--

CREATE TABLE `notification_logs` (
  `id` int(11) NOT NULL,
  `userId` int(11) NOT NULL,
  `type` varchar(255) NOT NULL,
  `message` text DEFAULT NULL,
  `sentAt` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `settings`
--

CREATE TABLE `settings` (
  `id` int(11) NOT NULL,
  `facultyId` int(11) NOT NULL,
  `key` varchar(255) NOT NULL,
  `value` varchar(255) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `settings`
--

INSERT INTO `settings` (`id`, `facultyId`, `key`, `value`, `createdAt`, `updatedAt`) VALUES
(1, 1, 'lead_time_days', '2', '2025-11-04 15:38:22', '2025-11-04 15:38:22'),
(2, 1, 'extra_wait_install_days', '3', '2025-11-04 15:38:24', '2025-11-04 15:38:24'),
(3, 1, 'class_time_slots', '[{\"start\":\"08:00\",\"end\":\"10:00\"},{\"start\":\"10:00\",\"end\":\"12:00\"},{\"start\":\"14:00\",\"end\":\"16:00\"},{\"start\":\"16:00\",\"end\":\"18:00\"},{\"start\":\"19:00\",\"end\":\"21:00\"}]', '2025-11-04 16:54:26', '2025-11-05 13:31:57'),
(4, 1, 'monthly_booking_limit_per_professor', '10', '2025-11-05 12:21:34', '2025-11-05 12:21:44');

-- --------------------------------------------------------

--
-- Estrutura para tabela `time_slots`
--

CREATE TABLE `time_slots` (
  `id` int(11) NOT NULL,
  `facultyId` int(11) NOT NULL,
  `label` varchar(255) DEFAULT NULL,
  `startMinutes` int(11) NOT NULL,
  `endMinutes` int(11) NOT NULL,
  `active` tinyint(1) DEFAULT 1,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura para tabela `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `passwordHash` varchar(255) NOT NULL,
  `role` enum('professor','admin','super_admin') NOT NULL DEFAULT 'professor',
  `facultyId` int(11) DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `whatsapp` varchar(255) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Despejando dados para a tabela `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `passwordHash`, `role`, `facultyId`, `phone`, `whatsapp`, `createdAt`, `updatedAt`) VALUES
(1, 'Super Admin', 'marciosuper@gmail.com', '$2a$12$mYo4wsw0Jtyx4aGKruDXuuW0bMxuZ6hPWZaPKPkf77I8VYuODkFE2', 'super_admin', NULL, NULL, NULL, '2025-10-29 14:26:26', '2025-10-29 14:26:26'),
(2, 'marcio Martins', 'marcio@gmail.com', '$2b$10$VaubyedQ3.2pg1zaiOsO8.7yMuMuX2h6kt.qP5Yh6tCc6Ggof0Bki', 'admin', 1, NULL, NULL, '2025-10-29 14:50:15', '2025-10-29 14:50:15'),
(3, 'Marcio Martins', 'marcioprofessor@gmail.com', '$2b$10$A/ra/eY00Tw/kP3a40A/9Og2bsjpkdenRdrl4H9lPuui5IJelQQni', 'professor', 1, '98981272132', '98981272132', '2025-11-04 16:22:49', '2025-11-04 16:22:49'),
(4, 'M?rcio', 'admin@clinica.com', '$2b$10$B4EIeJoFj02GOgCMfQjKk.3zU3g2EkjCtbymqE07Yi7SrR6iV6lS.', 'admin', 2, NULL, NULL, '2025-11-04 16:30:08', '2025-11-04 16:30:08'),
(5, 'Professor Demo', 'prof.demo@demo.edu', '$2b$10$JNtCAgcy.z1G6uAc17nnxufU6ZP2.zDodTqCiUnUSAj5zjZy/z9Ce', 'professor', 1, NULL, NULL, '2025-11-04 22:11:12', '2025-11-04 22:11:12'),
(6, 'Admin Demo', 'admin.demo@demo.edu', '$2b$10$dim2Utrx/NKUirPCl.DtteiE2MnOeH4lmbFxTtqE00PQuC0mqOeQm', 'admin', 1, NULL, NULL, '2025-11-04 22:11:12', '2025-11-04 22:11:12'),
(7, 'Super Admin', 'super@agendalab.local', '$2b$10$WSqteiC1AR0l8pdSopI6/.R44ltpnUaAYvn0rK0ahuh6NUfz/SDjK', 'super_admin', NULL, NULL, NULL, '2025-11-05 12:20:44', '2025-11-05 12:20:44');

-- --------------------------------------------------------

--
-- Estrutura para tabela `waitlists`
--

CREATE TABLE `waitlists` (
  `id` int(11) NOT NULL,
  `labId` int(11) NOT NULL,
  `userId` int(11) NOT NULL,
  `desiredStart` datetime NOT NULL,
  `desiredEnd` datetime NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Índices para tabelas despejadas
--

--
-- Índices de tabela `bookings`
--
ALTER TABLE `bookings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `bookings_lab_id_data_inicio_data_fim` (`labId`,`dataInicio`,`dataFim`),
  ADD KEY `userId` (`userId`);

--
-- Índices de tabela `faculties`
--
ALTER TABLE `faculties`
  ADD PRIMARY KEY (`id`);

--
-- Índices de tabela `labs`
--
ALTER TABLE `labs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `facultyId` (`facultyId`);

--
-- Índices de tabela `lab_equipments`
--
ALTER TABLE `lab_equipments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `lab_equipments_lab_id` (`labId`);

--
-- Índices de tabela `lab_softwares`
--
ALTER TABLE `lab_softwares`
  ADD PRIMARY KEY (`id`),
  ADD KEY `lab_softwares_lab_id` (`labId`);

--
-- Índices de tabela `notification_logs`
--
ALTER TABLE `notification_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `userId` (`userId`);

--
-- Índices de tabela `settings`
--
ALTER TABLE `settings`
  ADD PRIMARY KEY (`id`),
  ADD KEY `facultyId` (`facultyId`);

--
-- Índices de tabela `time_slots`
--
ALTER TABLE `time_slots`
  ADD PRIMARY KEY (`id`),
  ADD KEY `time_slots_faculty_id` (`facultyId`);

--
-- Índices de tabela `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `email_2` (`email`),
  ADD UNIQUE KEY `email_3` (`email`),
  ADD UNIQUE KEY `email_4` (`email`),
  ADD UNIQUE KEY `email_5` (`email`),
  ADD UNIQUE KEY `email_6` (`email`),
  ADD UNIQUE KEY `email_7` (`email`),
  ADD UNIQUE KEY `email_8` (`email`),
  ADD UNIQUE KEY `email_9` (`email`),
  ADD UNIQUE KEY `email_10` (`email`),
  ADD UNIQUE KEY `email_11` (`email`),
  ADD UNIQUE KEY `email_12` (`email`),
  ADD UNIQUE KEY `email_13` (`email`),
  ADD UNIQUE KEY `email_14` (`email`),
  ADD UNIQUE KEY `email_15` (`email`),
  ADD UNIQUE KEY `email_16` (`email`),
  ADD UNIQUE KEY `email_17` (`email`),
  ADD UNIQUE KEY `email_18` (`email`),
  ADD UNIQUE KEY `email_19` (`email`),
  ADD UNIQUE KEY `email_20` (`email`),
  ADD UNIQUE KEY `email_21` (`email`),
  ADD UNIQUE KEY `email_22` (`email`),
  ADD UNIQUE KEY `email_23` (`email`),
  ADD UNIQUE KEY `email_24` (`email`),
  ADD UNIQUE KEY `email_25` (`email`),
  ADD UNIQUE KEY `email_26` (`email`),
  ADD UNIQUE KEY `email_27` (`email`),
  ADD UNIQUE KEY `email_28` (`email`),
  ADD UNIQUE KEY `email_29` (`email`),
  ADD UNIQUE KEY `email_30` (`email`),
  ADD UNIQUE KEY `email_31` (`email`),
  ADD UNIQUE KEY `email_32` (`email`),
  ADD UNIQUE KEY `email_33` (`email`),
  ADD UNIQUE KEY `email_34` (`email`),
  ADD UNIQUE KEY `email_35` (`email`),
  ADD UNIQUE KEY `email_36` (`email`),
  ADD UNIQUE KEY `email_37` (`email`),
  ADD UNIQUE KEY `email_38` (`email`),
  ADD UNIQUE KEY `email_39` (`email`),
  ADD UNIQUE KEY `email_40` (`email`),
  ADD UNIQUE KEY `email_41` (`email`),
  ADD UNIQUE KEY `email_42` (`email`),
  ADD UNIQUE KEY `email_43` (`email`),
  ADD UNIQUE KEY `email_44` (`email`),
  ADD UNIQUE KEY `email_45` (`email`),
  ADD UNIQUE KEY `email_46` (`email`),
  ADD UNIQUE KEY `email_47` (`email`),
  ADD UNIQUE KEY `email_48` (`email`),
  ADD UNIQUE KEY `email_49` (`email`),
  ADD UNIQUE KEY `email_50` (`email`),
  ADD UNIQUE KEY `email_51` (`email`),
  ADD UNIQUE KEY `email_52` (`email`),
  ADD UNIQUE KEY `email_53` (`email`),
  ADD UNIQUE KEY `email_54` (`email`),
  ADD UNIQUE KEY `email_55` (`email`),
  ADD UNIQUE KEY `email_56` (`email`),
  ADD UNIQUE KEY `email_57` (`email`),
  ADD UNIQUE KEY `email_58` (`email`),
  ADD UNIQUE KEY `email_59` (`email`),
  ADD UNIQUE KEY `email_60` (`email`),
  ADD UNIQUE KEY `email_61` (`email`),
  ADD UNIQUE KEY `email_62` (`email`),
  ADD KEY `facultyId` (`facultyId`);

--
-- Índices de tabela `waitlists`
--
ALTER TABLE `waitlists`
  ADD PRIMARY KEY (`id`),
  ADD KEY `labId` (`labId`),
  ADD KEY `userId` (`userId`);

--
-- AUTO_INCREMENT para tabelas despejadas
--

--
-- AUTO_INCREMENT de tabela `bookings`
--
ALTER TABLE `bookings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;

--
-- AUTO_INCREMENT de tabela `faculties`
--
ALTER TABLE `faculties`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de tabela `labs`
--
ALTER TABLE `labs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT de tabela `lab_equipments`
--
ALTER TABLE `lab_equipments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT de tabela `lab_softwares`
--
ALTER TABLE `lab_softwares`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT de tabela `notification_logs`
--
ALTER TABLE `notification_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de tabela `settings`
--
ALTER TABLE `settings`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de tabela `time_slots`
--
ALTER TABLE `time_slots`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de tabela `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT de tabela `waitlists`
--
ALTER TABLE `waitlists`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- Restrições para tabelas despejadas
--

--
-- Restrições para tabelas `bookings`
--
ALTER TABLE `bookings`
  ADD CONSTRAINT `bookings_ibfk_117` FOREIGN KEY (`labId`) REFERENCES `labs` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `bookings_ibfk_118` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `labs`
--
ALTER TABLE `labs`
  ADD CONSTRAINT `labs_ibfk_1` FOREIGN KEY (`facultyId`) REFERENCES `faculties` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `lab_equipments`
--
ALTER TABLE `lab_equipments`
  ADD CONSTRAINT `lab_equipments_ibfk_1` FOREIGN KEY (`labId`) REFERENCES `labs` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `lab_softwares`
--
ALTER TABLE `lab_softwares`
  ADD CONSTRAINT `lab_softwares_ibfk_1` FOREIGN KEY (`labId`) REFERENCES `labs` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `notification_logs`
--
ALTER TABLE `notification_logs`
  ADD CONSTRAINT `notification_logs_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `settings`
--
ALTER TABLE `settings`
  ADD CONSTRAINT `settings_ibfk_1` FOREIGN KEY (`facultyId`) REFERENCES `faculties` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `time_slots`
--
ALTER TABLE `time_slots`
  ADD CONSTRAINT `time_slots_ibfk_1` FOREIGN KEY (`facultyId`) REFERENCES `faculties` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Restrições para tabelas `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `users_ibfk_1` FOREIGN KEY (`facultyId`) REFERENCES `faculties` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Restrições para tabelas `waitlists`
--
ALTER TABLE `waitlists`
  ADD CONSTRAINT `waitlists_ibfk_117` FOREIGN KEY (`labId`) REFERENCES `labs` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `waitlists_ibfk_118` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
